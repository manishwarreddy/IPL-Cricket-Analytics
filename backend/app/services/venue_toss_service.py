from functools import lru_cache
import pandas as pd

from app.schemas.venues_toss import (
    TossAnalyticsResponse,
    TossKPIs,
    TossSeasonTrendItem,
    TossTeamStatsItem,
    TossVenueStatsItem,
    VenueAnalyticsResponse,
    VenueKPIs,
    VenueLeaderboardItem,
    VenueMetaItem,
    VenueNormalizationMapping,
    VenueScoreBucketItem,
    VenueSeasonTrendItem,
    VenuesMetaResponse,
)
from app.services.data_service import data_service

# Only clearly identical renamed/spelling-variant stadiums are mapped.
# Original venue strings remain untouched in the source CSV and DataFrame.
VENUE_NORMALIZATION_RULES: dict[str, tuple[str, str]] = {
    "Arun Jaitley Stadium": (
        "Arun Jaitley Stadium, Delhi",
        "Standardized city suffix to match Delhi ground name",
    ),
    "Feroz Shah Kotla, Delhi": (
        "Arun Jaitley Stadium, Delhi",
        "Renamed to Arun Jaitley Stadium in 2019 (same ground)",
    ),
    "M Chinnaswamy Stadium, Bangalore": (
        "M Chinnaswamy Stadium, Bengaluru",
        "City spelling update from Bangalore to Bengaluru",
    ),
    "Punjab Cricket Association Stadium, Mohali, Chandigarh": (
        "Punjab Cricket Association IS Bindra Stadium, Mohali, Chandigarh",
        "Renamed to IS Bindra Stadium in 2015 (same ground)",
    ),
    "Sardar Patel Stadium, Motera, Ahmedabad": (
        "Narendra Modi Stadium, Ahmedabad",
        "Renamed to Narendra Modi Stadium in 2021 (same ground)",
    ),
    "Subrata Roy Sahara Stadium, Pune": (
        "Maharashtra Cricket Association Stadium, Pune",
        "Renamed to Maharashtra Cricket Association Stadium in 2013 (same ground)",
    ),
}

SCORE_BUCKETS: list[tuple[str, int, int]] = [
    ("<120", 0, 119),
    ("120–139", 120, 139),
    ("140–159", 140, 159),
    ("160–179", 160, 179),
    ("180–199", 180, 199),
    ("200–219", 200, 219),
    ("220+", 220, 999),
]


def normalize_venue(name: object) -> str:
    if pd.isna(name):
        return "Unknown"
    s = str(name).strip()
    if s in VENUE_NORMALIZATION_RULES:
        return VENUE_NORMALIZATION_RULES[s][0]
    return s


class VenueTossService:
    """Computes cached venue scoring and toss-outcome analytics from cleaned CSVs."""

    def __init__(self) -> None:
        self._matches_enriched: pd.DataFrame | None = None
        self._innings_totals: pd.DataFrame | None = None
        self._raw_venue_count: int = 0
        self._normalized_venues: list[str] = []
        self._mappings: list[VenueNormalizationMapping] = [
            VenueNormalizationMapping(
                original_name=orig,
                normalized_name=norm,
                reason=reason,
            )
            for orig, (norm, reason) in sorted(VENUE_NORMALIZATION_RULES.items())
        ]

    def _ensure_prepared(self) -> tuple[pd.DataFrame, pd.DataFrame]:
        data_service._ensure_loaded()
        if self._matches_enriched is not None and self._innings_totals is not None:
            return self._matches_enriched, self._innings_totals

        m = data_service.matches.copy()
        self._raw_venue_count = int(m["venue"].nunique(dropna=True))
        m["normalized_venue"] = m["venue"].apply(normalize_venue)

        # Innings totals from regular_innings_deliveries.csv (excludes Super Overs)
        r = data_service.regular_deliveries
        inn = (
            r.groupby(["match_id", "innings"], as_index=False, observed=True)
            .agg(
                total_runs=("total_runs", "sum"),
                batting_team=("batting_team", "first"),
            )
        )

        # Attach match winner/venue info to innings totals for fast filtering
        match_meta = m[
            ["match_id", "season", "normalized_venue", "team1", "team2", "winner", "outcome"]
        ]
        inn = inn.merge(match_meta, on="match_id", how="inner")

        self._matches_enriched = m
        self._innings_totals = inn
        self._normalized_venues = sorted(m["normalized_venue"].dropna().unique().tolist())
        return m, inn

    def get_normalized_venues(self) -> list[str]:
        self._ensure_prepared()
        return self._normalized_venues

    @lru_cache(maxsize=8)
    def get_venues_meta(self) -> VenuesMetaResponse:
        m, _ = self._ensure_prepared()
        items: list[VenueMetaItem] = []
        for venue_name, grp in m.groupby("normalized_venue"):
            city_vals = grp["city"].replace("Unknown", pd.NA).dropna()
            city = str(city_vals.mode().iloc[0]) if len(city_vals) > 0 else "Unknown"
            orig_names = sorted(grp["venue"].dropna().unique().tolist())
            items.append(
                VenueMetaItem(
                    name=str(venue_name),
                    city=city,
                    matches=int(len(grp)),
                    original_names=orig_names,
                )
            )
        items.sort(key=lambda x: (-x.matches, x.name))

        return VenuesMetaResponse(
            seasons=data_service.season_order,
            teams=data_service.teams_list,
            venues=items,
            raw_venue_count=self._raw_venue_count,
            normalized_venue_count=len(items),
            normalization_mappings=self._mappings,
        )

    def _filter(
        self,
        season: str | None,
        venue: str | None,
        team: str | None,
    ) -> tuple[pd.DataFrame, pd.DataFrame]:
        m, inn = self._ensure_prepared()
        if season:
            m = m[m["season"] == season]
            inn = inn[inn["season"] == season]
        if venue:
            m = m[m["normalized_venue"] == venue]
            inn = inn[inn["normalized_venue"] == venue]
        if team:
            m = m[(m["team1"] == team) | (m["team2"] == team)]
            inn = inn[(inn["team1"] == team) | (inn["team2"] == team)]
        return m, inn

    @staticmethod
    def _decided_stats(df: pd.DataFrame) -> tuple[int, int, int, int, int, int, int]:
        total = int(len(df))
        ties = int((df["outcome"] == "tie").sum())
        no_results = int((df["outcome"] == "no result").sum())
        decided_mask = df["winner"].notna() & (~df["outcome"].isin(["tie", "no result"]))
        decided_df = df[decided_mask]
        decided = int(len(decided_df))
        wins_by_runs = int(decided_df["winner_runs"].notna().sum())
        wins_by_wickets = int(decided_df["winner_wickets"].notna().sum())
        # Batting-first wins = defended total (won by runs); chasing wins = won by wickets
        return total, decided, ties, no_results, wins_by_runs, wins_by_wickets, decided

    @lru_cache(maxsize=256)
    def get_venue_analytics(
        self,
        season: str | None = None,
        venue: str | None = None,
        team: str | None = None,
        min_matches: int = 10,
    ) -> VenueAnalyticsResponse:
        norm_season = season.strip() if season and season.strip() else None
        norm_venue = venue.strip() if venue and venue.strip() else None
        norm_team = team.strip() if team and team.strip() else None

        m, inn = self._filter(norm_season, norm_venue, norm_team)
        eff_min = 1 if (norm_season or norm_venue) else max(1, min_matches)

        total, decided, ties, no_results, w_runs, w_wkts, _ = self._decided_stats(m)
        inn1 = inn[inn["innings"] == 1]
        inn2 = inn[inn["innings"] == 2]

        avg_1st = round(float(inn1["total_runs"].mean()), 2) if len(inn1) > 0 else None
        avg_2nd = round(float(inn2["total_runs"].mean()), 2) if len(inn2) > 0 else None

        highest_total: int | None = None
        highest_detail: str | None = None
        if len(inn) > 0:
            top_row = inn.sort_values("total_runs", ascending=False).iloc[0]
            highest_total = int(top_row["total_runs"])
            highest_detail = (
                f"{top_row['batting_team']} ({top_row['season']}, Inn {int(top_row['innings'])})"
            )

        bat_first_pct = round((w_runs / decided) * 100, 2) if decided > 0 else None
        chasing_pct = round((w_wkts / decided) * 100, 2) if decided > 0 else None

        kpis = VenueKPIs(
            venue_label=norm_venue or "All Normalized Venues",
            total_matches=total,
            decided_matches=decided,
            ties=ties,
            no_results=no_results,
            avg_first_innings_score=avg_1st,
            avg_second_innings_score=avg_2nd,
            highest_innings_total=highest_total,
            highest_total_detail=highest_detail,
            batting_first_wins=w_runs,
            batting_first_win_pct=bat_first_pct,
            chasing_wins=w_wkts,
            chasing_win_pct=chasing_pct,
            wins_by_runs=w_runs,
            wins_by_wickets=w_wkts,
        )

        # Season-wise trends for filtered scope
        season_trends: list[VenueSeasonTrendItem] = []
        for s in data_service.season_order:
            ms = m[m["season"] == s]
            if len(ms) == 0:
                continue
            inns_s = inn[inn["season"] == s]
            i1 = inns_s[inns_s["innings"] == 1]["total_runs"]
            i2 = inns_s[inns_s["innings"] == 2]["total_runs"]
            season_trends.append(
                VenueSeasonTrendItem(
                    season=s,
                    matches=int(len(ms)),
                    avg_first_innings=round(float(i1.mean()), 1) if len(i1) > 0 else None,
                    avg_second_innings=round(float(i2.mean()), 1) if len(i2) > 0 else None,
                    highest_total=int(inns_s["total_runs"].max()) if len(inns_s) > 0 else None,
                )
            )

        # Score distribution across regular innings
        score_distribution: list[VenueScoreBucketItem] = []
        if len(inn) > 0:
            for label, lo, hi in SCORE_BUCKETS:
                c1 = int(((inn1["total_runs"] >= lo) & (inn1["total_runs"] <= hi)).sum())
                c2 = int(((inn2["total_runs"] >= lo) & (inn2["total_runs"] <= hi)).sum())
                score_distribution.append(
                    VenueScoreBucketItem(
                        bucket=label,
                        first_innings=c1,
                        second_innings=c2,
                    )
                )

        # Per-venue leaderboard table (respects season & team filter, always shows all matching venues)
        m_for_table, inn_for_table = self._filter(norm_season, None, norm_team)
        venue_table: list[VenueLeaderboardItem] = []
        for v_name, grp in m_for_table.groupby("normalized_venue"):
            v_tot, v_dec, v_tie, v_nr, v_wr, v_ww, _ = self._decided_stats(grp)
            v_inn = inn_for_table[inn_for_table["normalized_venue"] == v_name]
            vi1 = v_inn[v_inn["innings"] == 1]["total_runs"]
            vi2 = v_inn[v_inn["innings"] == 2]["total_runs"]
            city_vals = grp["city"].replace("Unknown", pd.NA).dropna()
            city = str(city_vals.mode().iloc[0]) if len(city_vals) > 0 else "Unknown"
            orig_names = sorted(grp["venue"].dropna().unique().tolist())

            venue_table.append(
                VenueLeaderboardItem(
                    venue=str(v_name),
                    city=city,
                    matches=v_tot,
                    decided_matches=v_dec,
                    ties=v_tie,
                    no_results=v_nr,
                    avg_first_innings=round(float(vi1.mean()), 1) if len(vi1) > 0 else None,
                    avg_second_innings=round(float(vi2.mean()), 1) if len(vi2) > 0 else None,
                    highest_total=int(v_inn["total_runs"].max()) if len(v_inn) > 0 else None,
                    batting_first_wins=v_wr,
                    batting_first_win_pct=round((v_wr / v_dec) * 100, 1) if v_dec > 0 else None,
                    chasing_wins=v_ww,
                    chasing_win_pct=round((v_ww / v_dec) * 100, 1) if v_dec > 0 else None,
                    wins_by_runs=v_wr,
                    wins_by_wickets=v_ww,
                    original_names=orig_names,
                )
            )

        venue_table.sort(key=lambda x: (-x.matches, x.venue))

        eligible = [v for v in venue_table if v.matches >= eff_min]
        top_scoring = sorted(
            [v for v in eligible if v.avg_first_innings is not None],
            key=lambda x: (x.avg_first_innings or 0.0, x.matches),
            reverse=True,
        )[:12]
        highest_chasing = sorted(
            [v for v in eligible if v.chasing_win_pct is not None and v.decided_matches >= (1 if norm_season or norm_venue else min(eff_min, 10))],
            key=lambda x: (x.chasing_win_pct or 0.0, x.decided_matches),
            reverse=True,
        )[:12]

        return VenueAnalyticsResponse(
            season_filter=norm_season,
            venue_filter=norm_venue,
            team_filter=norm_team,
            min_matches_applied=eff_min,
            kpis=kpis,
            season_trends=season_trends,
            score_distribution=score_distribution,
            top_scoring_venues=top_scoring,
            highest_chasing_venues=highest_chasing,
            venue_table=venue_table,
            normalization_mappings=self._mappings,
        )

    @lru_cache(maxsize=256)
    def get_toss_analytics(
        self,
        season: str | None = None,
        venue: str | None = None,
        team: str | None = None,
        min_matches: int = 10,
    ) -> TossAnalyticsResponse:
        norm_season = season.strip() if season and season.strip() else None
        norm_venue = venue.strip() if venue and venue.strip() else None
        norm_team = team.strip() if team and team.strip() else None

        m, _ = self._filter(norm_season, norm_venue, norm_team)
        eff_min = 1 if (norm_season or norm_venue) else max(1, min_matches)

        total_matches = int(len(m))
        t_df = m[m["toss_winner"].notna() & m["toss_decision"].isin(["bat", "field"])]
        total_tosses = int(len(t_df))

        ties = int((t_df["outcome"] == "tie").sum())
        no_results = int((t_df["outcome"] == "no result").sum())
        decided_mask = t_df["winner"].notna() & (~t_df["outcome"].isin(["tie", "no result"]))
        dec_df = t_df[decided_mask]
        decided = int(len(dec_df))

        field_cnt = int((t_df["toss_decision"] == "field").sum())
        bat_cnt = int((t_df["toss_decision"] == "bat").sum())
        field_pct = round((field_cnt / total_tosses) * 100, 2) if total_tosses > 0 else 0.0
        bat_pct = round((bat_cnt / total_tosses) * 100, 2) if total_tosses > 0 else 0.0

        tw_won = int((dec_df["toss_winner"] == dec_df["winner"]).sum())
        tw_win_pct = round((tw_won / decided) * 100, 2) if decided > 0 else None

        bat_dec_df = dec_df[dec_df["toss_decision"] == "bat"]
        bat_dec_wins = int((bat_dec_df["toss_winner"] == bat_dec_df["winner"]).sum())
        bat_dec_cnt = int(len(bat_dec_df))
        bat_dec_pct = round((bat_dec_wins / bat_dec_cnt) * 100, 2) if bat_dec_cnt > 0 else None

        field_dec_df = dec_df[dec_df["toss_decision"] == "field"]
        field_dec_wins = int((field_dec_df["toss_winner"] == field_dec_df["winner"]).sum())
        field_dec_cnt = int(len(field_dec_df))
        field_dec_pct = (
            round((field_dec_wins / field_dec_cnt) * 100, 2) if field_dec_cnt > 0 else None
        )

        # Overall match batting-first vs chasing (independent of toss winner)
        overall_bf_wins = int(dec_df["winner_runs"].notna().sum())
        overall_chase_wins = int(dec_df["winner_wickets"].notna().sum())
        overall_bf_pct = round((overall_bf_wins / decided) * 100, 2) if decided > 0 else None
        overall_chase_pct = round((overall_chase_wins / decided) * 100, 2) if decided > 0 else None

        kpis = TossKPIs(
            total_matches=total_matches,
            total_tosses_recorded=total_tosses,
            decided_matches=decided,
            ties=ties,
            no_results=no_results,
            field_decisions=field_cnt,
            field_decision_pct=field_pct,
            bat_decisions=bat_cnt,
            bat_decision_pct=bat_pct,
            toss_winner_won_matches=tw_won,
            toss_winner_decided_matches=decided,
            toss_winner_win_pct=tw_win_pct,
            bat_first_decision_wins=bat_dec_wins,
            bat_first_decision_decided=bat_dec_cnt,
            bat_first_decision_win_pct=bat_dec_pct,
            field_first_decision_wins=field_dec_wins,
            field_first_decision_decided=field_dec_cnt,
            field_first_decision_win_pct=field_dec_pct,
            overall_batting_first_wins=overall_bf_wins,
            overall_batting_first_win_pct=overall_bf_pct,
            overall_chasing_wins=overall_chase_wins,
            overall_chasing_win_pct=overall_chase_pct,
        )

        # Season trends
        season_trends: list[TossSeasonTrendItem] = []
        for s in data_service.season_order:
            ts = t_df[t_df["season"] == s]
            if len(ts) == 0:
                continue
            ds = ts[ts["winner"].notna() & (~ts["outcome"].isin(["tie", "no result"]))]
            sf = int((ts["toss_decision"] == "field").sum())
            sb = int((ts["toss_decision"] == "bat").sum())
            stot = len(ts)
            swon = int((ds["toss_winner"] == ds["winner"]).sum())
            season_trends.append(
                TossSeasonTrendItem(
                    season=s,
                    total_tosses=stot,
                    field_decisions=sf,
                    bat_decisions=sb,
                    field_pct=round((sf / stot) * 100, 1) if stot > 0 else 0.0,
                    bat_pct=round((sb / stot) * 100, 1) if stot > 0 else 0.0,
                    toss_winner_won=swon,
                    toss_winner_win_pct=round((swon / len(ds)) * 100, 1) if len(ds) > 0 else None,
                )
            )

        # Team-wise toss decisions and outcomes (when the team WON the toss)
        m_team_base, _ = self._filter(norm_season, norm_venue, None)
        t_team_base = m_team_base[
            m_team_base["toss_winner"].notna() & m_team_base["toss_decision"].isin(["bat", "field"])
        ]
        team_stats: list[TossTeamStatsItem] = []
        for team_name, grp in t_team_base.groupby("toss_winner"):
            if norm_team and str(team_name) != norm_team:
                continue
            dgrp = grp[grp["winner"].notna() & (~grp["outcome"].isin(["tie", "no result"]))]
            tf = int((grp["toss_decision"] == "field").sum())
            tb = int((grp["toss_decision"] == "bat").sum())
            tt = len(grp)
            twon = int((dgrp["toss_winner"] == dgrp["winner"]).sum())

            bgrp = dgrp[dgrp["toss_decision"] == "bat"]
            bw = int((bgrp["toss_winner"] == bgrp["winner"]).sum())
            fgrp = dgrp[dgrp["toss_decision"] == "field"]
            fw = int((fgrp["toss_winner"] == fgrp["winner"]).sum())

            team_stats.append(
                TossTeamStatsItem(
                    team=str(team_name),
                    tosses_won=tt,
                    decided_matches=int(len(dgrp)),
                    field_decisions=tf,
                    bat_decisions=tb,
                    field_pct=round((tf / tt) * 100, 1) if tt > 0 else 0.0,
                    bat_pct=round((tb / tt) * 100, 1) if tt > 0 else 0.0,
                    toss_winner_won=twon,
                    toss_winner_win_pct=round((twon / len(dgrp)) * 100, 1) if len(dgrp) > 0 else None,
                    bat_decision_wins=bw,
                    bat_decision_decided=int(len(bgrp)),
                    bat_decision_win_pct=round((bw / len(bgrp)) * 100, 1) if len(bgrp) > 0 else None,
                    field_decision_wins=fw,
                    field_decision_decided=int(len(fgrp)),
                    field_decision_win_pct=round((fw / len(fgrp)) * 100, 1) if len(fgrp) > 0 else None,
                )
            )
        team_stats.sort(key=lambda x: (-x.tosses_won, x.team))

        # Venue-wise toss decisions
        venue_stats: list[TossVenueStatsItem] = []
        for v_name, grp in t_df.groupby("normalized_venue"):
            if len(grp) < eff_min:
                continue
            dgrp = grp[grp["winner"].notna() & (~grp["outcome"].isin(["tie", "no result"]))]
            vf = int((grp["toss_decision"] == "field").sum())
            vb = int((grp["toss_decision"] == "bat").sum())
            vt = len(grp)
            vwon = int((dgrp["toss_winner"] == dgrp["winner"]).sum())
            city_vals = grp["city"].replace("Unknown", pd.NA).dropna()
            city = str(city_vals.mode().iloc[0]) if len(city_vals) > 0 else "Unknown"
            venue_stats.append(
                TossVenueStatsItem(
                    venue=str(v_name),
                    city=city,
                    matches=vt,
                    field_decisions=vf,
                    bat_decisions=vb,
                    field_pct=round((vf / vt) * 100, 1) if vt > 0 else 0.0,
                    bat_pct=round((vb / vt) * 100, 1) if vt > 0 else 0.0,
                    toss_winner_won=vwon,
                    decided_matches=int(len(dgrp)),
                    toss_winner_win_pct=round((vwon / len(dgrp)) * 100, 1) if len(dgrp) > 0 else None,
                )
            )
        venue_stats.sort(key=lambda x: (-x.matches, x.venue))

        return TossAnalyticsResponse(
            season_filter=norm_season,
            venue_filter=norm_venue,
            team_filter=norm_team,
            min_matches_applied=eff_min,
            kpis=kpis,
            season_trends=season_trends,
            team_stats=team_stats,
            venue_stats=venue_stats,
        )


venue_toss_service = VenueTossService()
