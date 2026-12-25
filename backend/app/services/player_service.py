from functools import lru_cache
import math
import numpy as np
import pandas as pd

from app.schemas.players import (
    BattingLeaderboardItem,
    BoundaryBatterItem,
    BowlingLeaderboardItem,
    ConsistentBatterItem,
    HighImpactPlayerItem,
    InningsDistributionBucket,
    PlayerBattingKPIs,
    PlayerBowlingKPIs,
    PlayerComparisonItem,
    PlayerComparisonResponse,
    PlayerConsistencyMetrics,
    PlayerDirectoryItem,
    PlayerDirectoryResponse,
    PlayerLeaderboardsResponse,
    PlayerPhaseBattingItem,
    PlayerPhaseBowlingItem,
    PlayerProfileResponse,
    PlayerSeasonBattingItem,
    PlayerSeasonBowlingItem,
    PotmLeaderItem,
    SeasonTopPerformerItem,
)
from app.services.data_service import PHASE_DEFINITIONS, data_service
from app.services.team_service import BOWLER_WICKET_TYPES


class PlayerAnalyticsService:
    """Computes cricket-accurate batting, bowling, comparison, and leaderboard stats."""

    def __init__(self) -> None:
        self._career_roles: dict[str, str] = {}
        self._all_players: list[str] = []

    def _ensure_roles_cached(self) -> None:
        data_service._ensure_loaded()
        if self._career_roles:
            return

        mp_players = data_service.match_players[
            data_service.match_players["role"] == "player"
        ]
        all_names = sorted(mp_players["person_name"].dropna().unique().tolist())

        r = data_service.regular_deliveries
        bf_map = r.groupby("striker", observed=True)["is_ball_faced"].sum().to_dict()
        lb_map = r.groupby("bowler", observed=True)["is_legal_ball"].sum().to_dict()

        roles: dict[str, str] = {}
        for name in all_names:
            bf = int(bf_map.get(name, 0))
            lb = int(lb_map.get(name, 0))
            if bf >= 200 and lb >= 300:
                roles[name] = "All-Rounder"
            elif bf == 0 and lb == 0:
                roles[name] = "Squad Only"
            elif bf >= lb:
                roles[name] = "Batter"
            else:
                roles[name] = "Bowler"

        self._career_roles = roles
        self._all_players = all_names

    def get_all_player_names(self) -> list[str]:
        self._ensure_roles_cached()
        return self._all_players

    def _filtered_frames(
        self, season: str | None, team: str | None
    ) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
        data_service._ensure_loaded()
        m = data_service.matches
        r = data_service.regular_deliveries
        mp = data_service.match_players[
            data_service.match_players["role"] == "player"
        ]

        if season:
            m = m[m["season"] == season]
            r = r[r["season"] == season]
            match_ids = set(m["match_id"].tolist())
            mp = mp[mp["match_id"].isin(match_ids)]

        if team:
            m = m[(m["team1"] == team) | (m["team2"] == team)]
            mp = mp[mp["team"] == team]
            # Deliveries where the player represented the filtered team
            # (batting for `team` or bowling for `team` handled per side in callers)

        return m, r, mp

    @staticmethod
    def _potm_counts(m: pd.DataFrame) -> dict[str, int]:
        potm1 = m["player_of_match1"].dropna()
        potm2 = m["player_of_match2"].dropna() if "player_of_match2" in m.columns else pd.Series([], dtype=str)
        combined = pd.concat([potm1, potm2])
        if len(combined) == 0:
            return {}
        return {str(k): int(v) for k, v in combined.value_counts().items()}

    @lru_cache(maxsize=64)
    def _compute_directory_index(
        self, season: str | None, team: str | None
    ) -> list[PlayerDirectoryItem]:
        self._ensure_roles_cached()
        m, r, mp = self._filtered_frames(season, team)
        if len(mp) == 0:
            return []

        match_season_map = m.set_index("match_id")["season"].to_dict()
        mp_with_season = mp.copy()
        mp_with_season["season"] = mp_with_season["match_id"].map(match_season_map)

        mp_grouped = mp_with_season.groupby("person_name").agg(
            matches=("match_id", "nunique"),
            teams=("team", lambda s: sorted(s.dropna().unique().tolist())),
            seasons_count=("season", "nunique"),
        )

        r_bat = r[r["batting_team"] == team] if team else r
        r_bowl = r[r["bowling_team"] == team] if team else r

        runs_map = r_bat.groupby("striker", observed=True)["runs_off_bat"].sum().to_dict() if len(r_bat) > 0 else {}
        wkts_map = (
            r_bowl[r_bowl["wicket_type"].isin(BOWLER_WICKET_TYPES)]
            .groupby("bowler", observed=True)["wicket_type"]
            .count()
            .to_dict()
            if len(r_bowl) > 0
            else {}
        )
        potm_map = self._potm_counts(m)

        items: list[PlayerDirectoryItem] = []
        for name, row in mp_grouped.iterrows():
            p_name = str(name)
            items.append(
                PlayerDirectoryItem(
                    name=p_name,
                    role=self._career_roles.get(p_name, "Squad Only"),
                    matches_played=int(row["matches"]),
                    total_runs=int(runs_map.get(p_name, 0)),
                    wickets=int(wkts_map.get(p_name, 0)),
                    potm_awards=int(potm_map.get(p_name, 0)),
                    teams=list(row["teams"]),
                    seasons_count=int(row["seasons_count"]),
                )
            )

        items.sort(key=lambda x: (x.total_runs, x.wickets, x.matches_played), reverse=True)
        return items

    def get_directory(
        self,
        search: str | None = None,
        season: str | None = None,
        team: str | None = None,
        role: str | None = None,
        page: int = 1,
        page_size: int = 25,
    ) -> PlayerDirectoryResponse:
        norm_season = season.strip() if season and season.strip() else None
        norm_team = team.strip() if team and team.strip() else None
        norm_search = search.strip().lower() if search and search.strip() else None
        norm_role = role.strip() if role and role.strip() and role != "All" else None

        all_items = self._compute_directory_index(norm_season, norm_team)

        role_counts: dict[str, int] = {}
        for item in all_items:
            role_counts[item.role] = role_counts.get(item.role, 0) + 1

        filtered = all_items
        if norm_search:
            filtered = [i for i in filtered if norm_search in i.name.lower()]
        if norm_role:
            filtered = [i for i in filtered if i.role == norm_role]

        total_count = len(filtered)
        total_pages = max(1, math.ceil(total_count / page_size))
        safe_page = min(max(1, page), total_pages)
        start = (safe_page - 1) * page_size
        end = start + page_size

        return PlayerDirectoryResponse(
            total_count=total_count,
            page=safe_page,
            page_size=page_size,
            total_pages=total_pages,
            role_counts=role_counts,
            items=filtered[start:end],
        )

    @staticmethod
    def _compute_batting_innings_df(
        r_bat_scope: pd.DataFrame, player: str
    ) -> pd.DataFrame:
        in_innings = r_bat_scope[
            (r_bat_scope["striker"] == player)
            | (r_bat_scope["non_striker"] == player)
            | (r_bat_scope["player_dismissed"] == player)
        ]
        if len(in_innings) == 0:
            return pd.DataFrame(
                columns=[
                    "match_id",
                    "innings",
                    "season",
                    "runs",
                    "balls_faced",
                    "fours",
                    "sixes",
                    "dismissed",
                ]
            )

        innings_keys = in_innings[["match_id", "innings", "season"]].drop_duplicates()

        striker_rows = in_innings[in_innings["striker"] == player]
        if len(striker_rows) > 0:
            bat_agg = (
                striker_rows.groupby(["match_id", "innings"], observed=True)
                .agg(
                    runs=("runs_off_bat", "sum"),
                    balls_faced=("is_ball_faced", "sum"),
                    fours=("is_four", "sum"),
                    sixes=("is_six", "sum"),
                )
                .reset_index()
            )
        else:
            bat_agg = pd.DataFrame(
                columns=["match_id", "innings", "runs", "balls_faced", "fours", "sixes"]
            )

        out_rows = in_innings[
            (in_innings["player_dismissed"] == player)
            & (in_innings["wicket_type"] != "retired hurt")
        ]
        out_keys = (
            out_rows[["match_id", "innings"]]
            .drop_duplicates()
            .assign(dismissed=True)
        )

        merged = innings_keys.merge(bat_agg, on=["match_id", "innings"], how="left")
        merged = merged.merge(out_keys, on=["match_id", "innings"], how="left")
        merged["runs"] = merged["runs"].fillna(0).astype(int)
        merged["balls_faced"] = merged["balls_faced"].fillna(0).astype(int)
        merged["fours"] = merged["fours"].fillna(0).astype(int)
        merged["sixes"] = merged["sixes"].fillna(0).astype(int)
        merged["dismissed"] = merged["dismissed"].fillna(False).astype(bool)
        return merged

    @staticmethod
    def _compute_bowling_innings_df(
        r_bowl_scope: pd.DataFrame, player: str
    ) -> pd.DataFrame:
        bw = r_bowl_scope[r_bowl_scope["bowler"] == player]
        if len(bw) == 0:
            return pd.DataFrame(
                columns=[
                    "match_id",
                    "innings",
                    "season",
                    "legal_balls",
                    "runs_conceded",
                    "wickets",
                    "total_dismissals",
                ]
            )

        bw = bw.copy()
        bw["is_bowler_wkt"] = bw["wicket_type"].isin(BOWLER_WICKET_TYPES).astype(int)
        bw["is_any_wkt"] = (
            bw["wicket_type"].notna() & (bw["wicket_type"] != "retired hurt")
        ).astype(int)

        agg = (
            bw.groupby(["match_id", "innings", "season"], observed=True)
            .agg(
                legal_balls=("is_legal_ball", "sum"),
                runs_conceded=("bowler_runs_conceded", "sum"),
                wickets=("is_bowler_wkt", "sum"),
                total_dismissals=("is_any_wkt", "sum"),
            )
            .reset_index()
        )
        agg["legal_balls"] = agg["legal_balls"].astype(int)
        agg["runs_conceded"] = agg["runs_conceded"].astype(int)
        agg["wickets"] = agg["wickets"].astype(int)
        agg["total_dismissals"] = agg["total_dismissals"].astype(int)
        return agg

    def _build_batting_kpis(
        self, matches_played: int, inn_df: pd.DataFrame
    ) -> PlayerBattingKPIs:
        innings_played = int(len(inn_df))
        if innings_played == 0:
            return PlayerBattingKPIs(
                has_batting_records=False,
                matches_played=matches_played,
                innings_played=0,
                not_outs=0,
                dismissals=0,
                total_runs=0,
                highest_score=0,
                highest_score_not_out=False,
                batting_average=None,
                strike_rate=0.0,
                fours=0,
                sixes=0,
                boundary_percentage=0.0,
                half_centuries=0,
                centuries=0,
                ducks=0,
                balls_faced=0,
            )

        dismissals = int(inn_df["dismissed"].sum())
        not_outs = innings_played - dismissals
        total_runs = int(inn_df["runs"].sum())
        balls_faced = int(inn_df["balls_faced"].sum())
        fours = int(inn_df["fours"].sum())
        sixes = int(inn_df["sixes"].sum())

        # Highest score: prefer not-out on ties (e.g. 97* > 97)
        best_row = inn_df.sort_values(
            by=["runs", "dismissed"], ascending=[False, True]
        ).iloc[0]
        hs = int(best_row["runs"])
        hs_no = not bool(best_row["dismissed"])

        bat_avg = round(total_runs / dismissals, 2) if dismissals > 0 else None
        sr = round((total_runs / balls_faced) * 100, 2) if balls_faced > 0 else 0.0
        boundary_runs = 4 * fours + 6 * sixes
        boundary_pct = (
            round((boundary_runs / total_runs) * 100, 2) if total_runs > 0 else 0.0
        )

        fifties = int(((inn_df["runs"] >= 50) & (inn_df["runs"] < 100)).sum())
        hundreds = int((inn_df["runs"] >= 100).sum())
        ducks = int(((inn_df["runs"] == 0) & inn_df["dismissed"]).sum())

        return PlayerBattingKPIs(
            has_batting_records=True,
            matches_played=matches_played,
            innings_played=innings_played,
            not_outs=not_outs,
            dismissals=dismissals,
            total_runs=total_runs,
            highest_score=hs,
            highest_score_not_out=hs_no,
            batting_average=bat_avg,
            strike_rate=sr,
            fours=fours,
            sixes=sixes,
            boundary_percentage=boundary_pct,
            half_centuries=fifties,
            centuries=hundreds,
            ducks=ducks,
            balls_faced=balls_faced,
        )

    @staticmethod
    def _build_bowling_kpis(bw_inn_df: pd.DataFrame) -> PlayerBowlingKPIs:
        innings_bowled = int(len(bw_inn_df))
        if innings_bowled == 0:
            return PlayerBowlingKPIs(
                has_bowling_records=False,
                innings_bowled=0,
                wickets=0,
                total_dismissals_in_overs=0,
                runs_conceded=0,
                legal_balls_bowled=0,
                overs_bowled=0.0,
                economy_rate=None,
                bowling_average=None,
                bowling_strike_rate=None,
                best_bowling_figures=None,
                best_bowling_wickets=0,
                best_bowling_runs=0,
                four_wicket_hauls=0,
                five_wicket_hauls=0,
            )

        wickets = int(bw_inn_df["wickets"].sum())
        total_dismissals = int(bw_inn_df["total_dismissals"].sum())
        runs_conceded = int(bw_inn_df["runs_conceded"].sum())
        legal_balls = int(bw_inn_df["legal_balls"].sum())
        overs = round(legal_balls / 6.0, 1) if legal_balls > 0 else 0.0

        econ = round(runs_conceded / (legal_balls / 6.0), 2) if legal_balls > 0 else None
        bowl_avg = round(runs_conceded / wickets, 2) if wickets > 0 else None
        bowl_sr = round(legal_balls / wickets, 2) if wickets > 0 else None

        best_row = bw_inn_df.sort_values(
            by=["wickets", "runs_conceded"], ascending=[False, True]
        ).iloc[0]
        bw_w = int(best_row["wickets"])
        bw_r = int(best_row["runs_conceded"])

        four_w = int((bw_inn_df["wickets"] == 4).sum())
        five_w = int((bw_inn_df["wickets"] >= 5).sum())

        return PlayerBowlingKPIs(
            has_bowling_records=True,
            innings_bowled=innings_bowled,
            wickets=wickets,
            total_dismissals_in_overs=total_dismissals,
            runs_conceded=runs_conceded,
            legal_balls_bowled=legal_balls,
            overs_bowled=overs,
            economy_rate=econ,
            bowling_average=bowl_avg,
            bowling_strike_rate=bowl_sr,
            best_bowling_figures=f"{bw_w}/{bw_r}",
            best_bowling_wickets=bw_w,
            best_bowling_runs=bw_r,
            four_wicket_hauls=four_w,
            five_wicket_hauls=five_w,
        )

    @lru_cache(maxsize=256)
    def get_player_profile(
        self,
        player: str,
        season: str | None = None,
        team: str | None = None,
    ) -> PlayerProfileResponse:
        self._ensure_roles_cached()
        norm_season = season.strip() if season and season.strip() else None
        norm_team = team.strip() if team and team.strip() else None

        m, r, mp = self._filtered_frames(norm_season, norm_team)
        mp_player = mp[mp["person_name"] == player]
        player_match_ids = set(mp_player["match_id"].tolist())
        matches_played = len(player_match_ids)

        teams_played = sorted(mp_player["team"].dropna().unique().tolist())
        match_season_map = m.set_index("match_id")["season"].to_dict()
        player_seasons_set = {
            match_season_map[mid] for mid in player_match_ids if mid in match_season_map
        }
        seasons_played = [s for s in data_service.season_order if s in player_seasons_set]

        potm_m = m[m["match_id"].isin(player_match_ids)]
        potm_awards = self._potm_counts(potm_m).get(player, 0)

        r_bat_scope = r[r["batting_team"] == norm_team] if norm_team else r
        r_bowl_scope = r[r["bowling_team"] == norm_team] if norm_team else r

        inn_df = self._compute_batting_innings_df(r_bat_scope, player)
        bw_inn_df = self._compute_bowling_innings_df(r_bowl_scope, player)

        batting = self._build_batting_kpis(matches_played, inn_df)
        bowling = self._build_bowling_kpis(bw_inn_df)

        # Consistency & Innings Distribution
        if len(inn_df) > 0:
            scores = inn_df["runs"].to_numpy(dtype=float)
            mean_score = round(float(np.mean(scores)), 2)
            median_score = round(float(np.median(scores)), 2)
            std_dev = round(float(np.std(scores, ddof=0)), 2)
            thirty_plus_count = int((inn_df["runs"] >= 30).sum())
            thirty_plus_pct = round((thirty_plus_count / len(inn_df)) * 100, 1)

            striker_balls = r_bat_scope[
                (r_bat_scope["striker"] == player) & (r_bat_scope["is_ball_faced"] == 1)
            ]
            dot_balls = int((striker_balls["total_runs"] == 0).sum()) if len(striker_balls) > 0 else 0
            dot_pct = (
                round((dot_balls / len(striker_balls)) * 100, 1)
                if len(striker_balls) > 0
                else 0.0
            )

            dist = [
                InningsDistributionBucket(
                    bucket="0 (Duck)",
                    count=int(((inn_df["runs"] == 0) & inn_df["dismissed"]).sum()),
                ),
                InningsDistributionBucket(
                    bucket="0* (Not Out)",
                    count=int(((inn_df["runs"] == 0) & (~inn_df["dismissed"])).sum()),
                ),
                InningsDistributionBucket(
                    bucket="1–19",
                    count=int(((inn_df["runs"] >= 1) & (inn_df["runs"] <= 19)).sum()),
                ),
                InningsDistributionBucket(
                    bucket="20–49",
                    count=int(((inn_df["runs"] >= 20) & (inn_df["runs"] <= 49)).sum()),
                ),
                InningsDistributionBucket(
                    bucket="50–99 (50s)",
                    count=int(((inn_df["runs"] >= 50) & (inn_df["runs"] <= 99)).sum()),
                ),
                InningsDistributionBucket(
                    bucket="100+ (100s)",
                    count=int((inn_df["runs"] >= 100).sum()),
                ),
            ]
        else:
            mean_score = 0.0
            median_score = 0.0
            std_dev = 0.0
            thirty_plus_count = 0
            thirty_plus_pct = 0.0
            dot_pct = 0.0
            dist = []

        consistency = PlayerConsistencyMetrics(
            mean_innings_score=mean_score,
            median_innings_score=median_score,
            std_dev_score=std_dev,
            thirty_plus_count=thirty_plus_count,
            thirty_plus_pct=thirty_plus_pct,
            dot_ball_pct=dot_pct,
        )

        # Season-by-season batting
        season_batting: list[PlayerSeasonBattingItem] = []
        if len(inn_df) > 0:
            mp_seasons = mp_player.copy()
            mp_seasons["season"] = mp_seasons["match_id"].map(match_season_map)
            matches_per_season = mp_seasons.groupby("season")["match_id"].nunique().to_dict()

            for s in data_service.season_order:
                sdf = inn_df[inn_df["season"] == s]
                if len(sdf) == 0:
                    continue
                s_runs = int(sdf["runs"].sum())
                s_bf = int(sdf["balls_faced"].sum())
                s_outs = int(sdf["dismissed"].sum())
                season_batting.append(
                    PlayerSeasonBattingItem(
                        season=s,
                        matches=int(matches_per_season.get(s, len(sdf))),
                        innings=int(len(sdf)),
                        runs=s_runs,
                        balls_faced=s_bf,
                        dismissals=s_outs,
                        batting_average=round(s_runs / s_outs, 2) if s_outs > 0 else None,
                        strike_rate=round((s_runs / s_bf) * 100, 2) if s_bf > 0 else 0.0,
                        fours=int(sdf["fours"].sum()),
                        sixes=int(sdf["sixes"].sum()),
                        highest_score=int(sdf["runs"].max()),
                    )
                )

        # Season-by-season bowling
        season_bowling: list[PlayerSeasonBowlingItem] = []
        if len(bw_inn_df) > 0:
            for s in data_service.season_order:
                sbw = bw_inn_df[bw_inn_df["season"] == s]
                if len(sbw) == 0:
                    continue
                s_lb = int(sbw["legal_balls"].sum())
                s_rc = int(sbw["runs_conceded"].sum())
                s_wkts = int(sbw["wickets"].sum())
                season_bowling.append(
                    PlayerSeasonBowlingItem(
                        season=s,
                        innings=int(len(sbw)),
                        legal_balls=s_lb,
                        overs=round(s_lb / 6.0, 1) if s_lb > 0 else 0.0,
                        runs_conceded=s_rc,
                        wickets=s_wkts,
                        economy_rate=round(s_rc / (s_lb / 6.0), 2) if s_lb > 0 else None,
                        bowling_average=round(s_rc / s_wkts, 2) if s_wkts > 0 else None,
                        bowling_strike_rate=round(s_lb / s_wkts, 2) if s_wkts > 0 else None,
                    )
                )

        # Phase batting
        p_bat_rows = r_bat_scope[r_bat_scope["striker"] == player]
        p_out_rows = r_bat_scope[
            (r_bat_scope["player_dismissed"] == player)
            & (r_bat_scope["wicket_type"] != "retired hurt")
        ]
        phase_batting: list[PlayerPhaseBattingItem] = []
        for phase_name, overs_label, start_over, end_over in PHASE_DEFINITIONS:
            pb = p_bat_rows[p_bat_rows["over_no"].between(start_over, end_over)]
            po = p_out_rows[p_out_rows["over_no"].between(start_over, end_over)]
            p_runs = int(pb["runs_off_bat"].sum()) if len(pb) > 0 else 0
            p_bf = int(pb["is_ball_faced"].sum()) if len(pb) > 0 else 0
            p_4 = int(pb["is_four"].sum()) if len(pb) > 0 else 0
            p_6 = int(pb["is_six"].sum()) if len(pb) > 0 else 0
            p_b_pct = round(((4 * p_4 + 6 * p_6) / p_runs) * 100, 2) if p_runs > 0 else 0.0
            phase_batting.append(
                PlayerPhaseBattingItem(
                    phase=phase_name,
                    overs_label=overs_label,
                    runs=p_runs,
                    balls_faced=p_bf,
                    strike_rate=round((p_runs / p_bf) * 100, 2) if p_bf > 0 else 0.0,
                    fours=p_4,
                    sixes=p_6,
                    boundary_percentage=p_b_pct,
                    dismissals=int(len(po)),
                )
            )

        # Phase bowling
        p_bowl_rows = r_bowl_scope[r_bowl_scope["bowler"] == player]
        phase_bowling: list[PlayerPhaseBowlingItem] = []
        for phase_name, overs_label, start_over, end_over in PHASE_DEFINITIONS:
            pw = p_bowl_rows[p_bowl_rows["over_no"].between(start_over, end_over)]
            pw_lb = int(pw["is_legal_ball"].sum()) if len(pw) > 0 else 0
            pw_rc = int(pw["bowler_runs_conceded"].sum()) if len(pw) > 0 else 0
            pw_wkts = int(pw["wicket_type"].isin(BOWLER_WICKET_TYPES).sum()) if len(pw) > 0 else 0
            phase_bowling.append(
                PlayerPhaseBowlingItem(
                    phase=phase_name,
                    overs_label=overs_label,
                    legal_balls=pw_lb,
                    overs=round(pw_lb / 6.0, 1) if pw_lb > 0 else 0.0,
                    runs_conceded=pw_rc,
                    wickets=pw_wkts,
                    economy_rate=round(pw_rc / (pw_lb / 6.0), 2) if pw_lb > 0 else None,
                    bowling_strike_rate=round(pw_lb / pw_wkts, 2) if pw_wkts > 0 else None,
                )
            )

        return PlayerProfileResponse(
            player=player,
            role=self._career_roles.get(player, "Squad Only"),
            teams_played=teams_played,
            seasons_played=seasons_played,
            player_of_match_awards=potm_awards,
            season_filter=norm_season,
            team_filter=norm_team,
            batting=batting,
            consistency=consistency,
            innings_distribution=dist,
            bowling=bowling,
            season_batting=season_batting,
            season_bowling=season_bowling,
            phase_batting=phase_batting,
            phase_bowling=phase_bowling,
        )

    def compare_players(
        self,
        player_a: str,
        player_b: str,
        season: str | None = None,
        team: str | None = None,
    ) -> PlayerComparisonResponse:
        prof_a = self.get_player_profile(player_a, season=season, team=team)
        prof_b = self.get_player_profile(player_b, season=season, team=team)

        def to_cmp(p: PlayerProfileResponse) -> PlayerComparisonItem:
            return PlayerComparisonItem(
                player=p.player,
                role=p.role,
                matches_played=p.batting.matches_played,
                potm_awards=p.player_of_match_awards,
                has_batting_records=p.batting.has_batting_records,
                has_bowling_records=p.bowling.has_bowling_records,
                total_runs=p.batting.total_runs,
                batting_average=p.batting.batting_average,
                strike_rate=p.batting.strike_rate,
                highest_score=p.batting.highest_score,
                highest_score_not_out=p.batting.highest_score_not_out,
                fours=p.batting.fours,
                sixes=p.batting.sixes,
                balls_faced=p.batting.balls_faced,
                wickets=p.bowling.wickets,
                economy_rate=p.bowling.economy_rate,
                bowling_average=p.bowling.bowling_average,
                bowling_strike_rate=p.bowling.bowling_strike_rate,
                legal_balls_bowled=p.bowling.legal_balls_bowled,
            )

        return PlayerComparisonResponse(
            season_filter=prof_a.season_filter,
            team_filter=prof_a.team_filter,
            player_a=to_cmp(prof_a),
            player_b=to_cmp(prof_b),
        )

    @lru_cache(maxsize=64)
    def get_leaderboards(
        self,
        season: str | None = None,
        team: str | None = None,
        min_innings: int = 10,
        min_balls: int = 100,
        min_overs: int = 20,
    ) -> PlayerLeaderboardsResponse:
        self._ensure_roles_cached()
        norm_season = season.strip() if season and season.strip() else None
        norm_team = team.strip() if team and team.strip() else None

        m, r, mp = self._filtered_frames(norm_season, norm_team)

        eff_min_innings = max(1, min_innings)
        eff_min_balls = max(1, min_balls)
        eff_min_overs = max(1, min_overs)
        eff_min_wickets = 3 if norm_season else 10

        matches_map = mp.groupby("person_name")["match_id"].nunique().to_dict() if len(mp) > 0 else {}
        potm_map = self._potm_counts(m)

        # --- Vectorized Batting Innings Aggregation ---
        r_bat = r[r["batting_team"] == norm_team] if norm_team else r
        bat_items: list[BattingLeaderboardItem] = []
        consistent_items: list[ConsistentBatterItem] = []
        boundary_items: list[BoundaryBatterItem] = []

        if len(r_bat) > 0:
            # All appearances per (match_id, innings, player)
            s_pairs = r_bat[["match_id", "innings", "striker"]].rename(columns={"striker": "player"})
            ns_pairs = r_bat[["match_id", "innings", "non_striker"]].rename(columns={"non_striker": "player"})
            dis_rows = r_bat[
                r_bat["player_dismissed"].notna() & (r_bat["wicket_type"] != "retired hurt")
            ]
            d_pairs = dis_rows[["match_id", "innings", "player_dismissed"]].rename(
                columns={"player_dismissed": "player"}
            )

            all_inn_players = pd.concat([s_pairs, ns_pairs, d_pairs], ignore_index=True).drop_duplicates()

            striker_inn = (
                r_bat.groupby(["match_id", "innings", "striker"], observed=True)
                .agg(
                    runs=("runs_off_bat", "sum"),
                    balls=("is_ball_faced", "sum"),
                    fours=("is_four", "sum"),
                    sixes=("is_six", "sum"),
                )
                .reset_index()
                .rename(columns={"striker": "player"})
            )

            out_inn = d_pairs.drop_duplicates().assign(dismissed=1)

            inn_full = all_inn_players.merge(
                striker_inn, on=["match_id", "innings", "player"], how="left"
            ).merge(out_inn, on=["match_id", "innings", "player"], how="left")

            inn_full["runs"] = inn_full["runs"].fillna(0).astype(int)
            inn_full["balls"] = inn_full["balls"].fillna(0).astype(int)
            inn_full["fours"] = inn_full["fours"].fillna(0).astype(int)
            inn_full["sixes"] = inn_full["sixes"].fillna(0).astype(int)
            inn_full["dismissed"] = inn_full["dismissed"].fillna(0).astype(int)
            inn_full["thirty_plus"] = (inn_full["runs"] >= 30).astype(int)

            bat_career = inn_full.groupby("player", observed=True).agg(
                innings=("runs", "count"),
                dismissals=("dismissed", "sum"),
                runs=("runs", "sum"),
                balls_faced=("balls", "sum"),
                fours=("fours", "sum"),
                sixes=("sixes", "sum"),
                highest_score=("runs", "max"),
                thirty_plus_count=("thirty_plus", "sum"),
                std_dev_score=("runs", lambda s: float(np.std(s.to_numpy(dtype=float), ddof=0))),
            )

            for player_name, row in bat_career.iterrows():
                p = str(player_name)
                inn_cnt = int(row["innings"])
                dis_cnt = int(row["dismissals"])
                runs_val = int(row["runs"])
                bf_val = int(row["balls_faced"])
                f4 = int(row["fours"])
                s6 = int(row["sixes"])
                bat_avg = round(runs_val / dis_cnt, 2) if dis_cnt > 0 else None
                sr = round((runs_val / bf_val) * 100, 2) if bf_val > 0 else 0.0
                b_runs = 4 * f4 + 6 * s6
                b_pct = round((b_runs / runs_val) * 100, 2) if runs_val > 0 else 0.0

                bat_items.append(
                    BattingLeaderboardItem(
                        player=p,
                        role=self._career_roles.get(p, "Batter"),
                        matches=int(matches_map.get(p, inn_cnt)),
                        innings=inn_cnt,
                        dismissals=dis_cnt,
                        runs=runs_val,
                        balls_faced=bf_val,
                        batting_average=bat_avg,
                        strike_rate=sr,
                        fours=f4,
                        sixes=s6,
                        boundary_percentage=b_pct,
                        highest_score=int(row["highest_score"]),
                    )
                )

                if inn_cnt >= eff_min_innings and bat_avg is not None:
                    tp_cnt = int(row["thirty_plus_count"])
                    consistent_items.append(
                        ConsistentBatterItem(
                            player=p,
                            innings=inn_cnt,
                            runs=runs_val,
                            batting_average=bat_avg,
                            strike_rate=sr,
                            thirty_plus_count=tp_cnt,
                            thirty_plus_pct=round((tp_cnt / inn_cnt) * 100, 1),
                            std_dev_score=round(float(row["std_dev_score"]), 2),
                        )
                    )

                if bf_val >= eff_min_balls and runs_val > 0:
                    boundary_items.append(
                        BoundaryBatterItem(
                            player=p,
                            runs=runs_val,
                            balls_faced=bf_val,
                            fours=f4,
                            sixes=s6,
                            boundary_runs=b_runs,
                            boundary_percentage=b_pct,
                            strike_rate=sr,
                        )
                    )

        top_run_scorers = sorted(bat_items, key=lambda x: x.runs, reverse=True)[:20]
        highest_batting_averages = sorted(
            [x for x in bat_items if x.innings >= eff_min_innings and x.batting_average is not None],
            key=lambda x: (x.batting_average or 0.0, x.runs),
            reverse=True,
        )[:20]
        highest_strike_rates = sorted(
            [x for x in bat_items if x.balls_faced >= eff_min_balls],
            key=lambda x: (x.strike_rate, x.runs),
            reverse=True,
        )[:20]
        most_fours = sorted(bat_items, key=lambda x: (x.fours, x.runs), reverse=True)[:20]
        most_sixes = sorted(bat_items, key=lambda x: (x.sixes, x.runs), reverse=True)[:20]

        most_consistent_batters = sorted(
            consistent_items,
            key=lambda x: (x.thirty_plus_pct, x.batting_average),
            reverse=True,
        )[:10]
        boundary_dependent_batters = sorted(
            boundary_items,
            key=lambda x: (x.boundary_percentage, x.runs),
            reverse=True,
        )[:10]

        # --- Vectorized Bowling Aggregation ---
        r_bowl = r[r["bowling_team"] == norm_team] if norm_team else r
        bowl_items: list[BowlingLeaderboardItem] = []

        if len(r_bowl) > 0:
            bw_df = r_bowl.copy()
            bw_df["is_bowler_wkt"] = bw_df["wicket_type"].isin(BOWLER_WICKET_TYPES).astype(int)

            bw_inn = (
                bw_df.groupby(["match_id", "innings", "bowler"], observed=True)
                .agg(
                    legal_balls=("is_legal_ball", "sum"),
                    runs_conceded=("bowler_runs_conceded", "sum"),
                    wickets=("is_bowler_wkt", "sum"),
                )
                .reset_index()
            )
            bw_inn["four_w"] = (bw_inn["wickets"] == 4).astype(int)
            bw_inn["five_w"] = (bw_inn["wickets"] >= 5).astype(int)

            bw_career = bw_inn.groupby("bowler", observed=True).agg(
                innings=("wickets", "count"),
                legal_balls=("legal_balls", "sum"),
                runs_conceded=("runs_conceded", "sum"),
                wickets=("wickets", "sum"),
                four_w=("four_w", "sum"),
                five_w=("five_w", "sum"),
            )

            for bowler_name, row in bw_career.iterrows():
                b_name = str(bowler_name)
                lb = int(row["legal_balls"])
                rc = int(row["runs_conceded"])
                wk = int(row["wickets"])
                if lb <= 0:
                    continue
                econ = round(rc / (lb / 6.0), 2)
                b_avg = round(rc / wk, 2) if wk > 0 else None
                b_sr = round(lb / wk, 2) if wk > 0 else None
                bowl_items.append(
                    BowlingLeaderboardItem(
                        player=b_name,
                        role=self._career_roles.get(b_name, "Bowler"),
                        innings=int(row["innings"]),
                        legal_balls=lb,
                        overs=round(lb / 6.0, 1),
                        runs_conceded=rc,
                        wickets=wk,
                        economy_rate=econ,
                        bowling_average=b_avg,
                        bowling_strike_rate=b_sr,
                        four_w=int(row["four_w"]),
                        five_w=int(row["five_w"]),
                    )
                )

        min_legal_balls = eff_min_overs * 6
        top_wicket_takers = sorted(
            bowl_items, key=lambda x: (x.wickets, -x.economy_rate), reverse=True
        )[:20]
        best_economy = sorted(
            [x for x in bowl_items if x.legal_balls >= min_legal_balls],
            key=lambda x: (x.economy_rate, -x.wickets),
        )[:20]
        best_bowling_average = sorted(
            [
                x
                for x in bowl_items
                if x.wickets >= eff_min_wickets and x.bowling_average is not None
            ],
            key=lambda x: (x.bowling_average or 9999.0, -x.wickets),
        )[:20]

        # --- High-Impact Players ---
        bat_by_name = {b.player: b for b in bat_items}
        bowl_by_name = {bw.player: bw for bw in bowl_items}
        impact_candidates = set(bat_by_name.keys()) | set(bowl_by_name.keys())
        high_impact_list: list[HighImpactPlayerItem] = []

        for p_name in impact_candidates:
            b = bat_by_name.get(p_name)
            bw = bowl_by_name.get(p_name)
            m_cnt = int(matches_map.get(p_name, 0))
            if m_cnt < (3 if norm_season else 15):
                continue
            runs_val = b.runs if b else 0
            sr_val = b.strike_rate if b else 0.0
            wk_val = bw.wickets if bw else 0
            econ_val = bw.economy_rate if bw else None
            potm_val = int(potm_map.get(p_name, 0))

            # Transparent composite formula:
            # Batting: (runs / 100) + (runs >= 500 -> SR bonus)
            # Bowling: wickets * 0.75 + economy containment bonus
            # Awards: POTM * 4.0
            bat_pts = (runs_val / 100.0) + ((sr_val - 120.0) * 0.15 if (b and b.balls_faced >= eff_min_balls) else 0.0)
            bowl_pts = (wk_val * 0.75) + ((8.5 - econ_val) * 3.0 if (bw and bw.legal_balls >= min_legal_balls and econ_val is not None) else 0.0)
            impact = round(max(0.0, bat_pts) + max(0.0, bowl_pts) + (potm_val * 4.0), 2)

            high_impact_list.append(
                HighImpactPlayerItem(
                    player=p_name,
                    role=self._career_roles.get(p_name, "Batter"),
                    matches=m_cnt,
                    runs=runs_val,
                    strike_rate=sr_val,
                    wickets=wk_val,
                    economy_rate=econ_val,
                    potm_awards=potm_val,
                    impact_score=impact,
                )
            )

        high_impact_players = sorted(
            high_impact_list, key=lambda x: x.impact_score, reverse=True
        )[:10]

        # --- Player of the Match Leaders ---
        potm_leaders = sorted(
            [
                PotmLeaderItem(
                    player=p_name,
                    awards=cnt,
                    matches=int(matches_map.get(p_name, cnt)),
                    award_rate_pct=round(
                        (cnt / max(1, int(matches_map.get(p_name, cnt)))) * 100, 1
                    ),
                )
                for p_name, cnt in potm_map.items()
                if p_name in matches_map
            ],
            key=lambda x: (x.awards, x.award_rate_pct),
            reverse=True,
        )[:10]

        # --- Season-wise Top Performers (Orange & Purple Cap per season) ---
        season_top_performers: list[SeasonTopPerformerItem] = []
        if len(r) > 0:
            sb_df = (
                r_bat.groupby(["season", "striker"], observed=True)
                .agg(runs=("runs_off_bat", "sum"), bf=("is_ball_faced", "sum"))
                .reset_index()
            ) if len(r_bat) > 0 else pd.DataFrame(columns=["season", "striker", "runs", "bf"])

            r_bowl_w = r_bowl.copy() if len(r_bowl) > 0 else pd.DataFrame()
            if len(r_bowl_w) > 0:
                r_bowl_w["is_bw_wkt"] = r_bowl_w["wicket_type"].isin(BOWLER_WICKET_TYPES).astype(int)
                sw_df = (
                    r_bowl_w.groupby(["season", "bowler"], observed=True)
                    .agg(
                        wkts=("is_bw_wkt", "sum"),
                        rc=("bowler_runs_conceded", "sum"),
                        lb=("is_legal_ball", "sum"),
                    )
                    .reset_index()
                )
            else:
                sw_df = pd.DataFrame(columns=["season", "bowler", "wkts", "rc", "lb"])

            for s in data_service.season_order:
                if norm_season and s != norm_season:
                    continue
                s_bat_sub = sb_df[sb_df["season"] == s]
                s_bowl_sub = sw_df[sw_df["season"] == s]
                if len(s_bat_sub) == 0 and len(s_bowl_sub) == 0:
                    continue

                if len(s_bat_sub) > 0:
                    tb = s_bat_sub.sort_values(by=["runs", "bf"], ascending=[False, True]).iloc[0]
                    tb_name = str(tb["striker"])
                    tb_runs = int(tb["runs"])
                    tb_sr = round((tb_runs / int(tb["bf"])) * 100, 2) if int(tb["bf"]) > 0 else 0.0
                else:
                    tb_name, tb_runs, tb_sr = "N/A", 0, 0.0

                if len(s_bowl_sub) > 0:
                    tw = s_bowl_sub.sort_values(by=["wkts", "rc"], ascending=[False, True]).iloc[0]
                    tw_name = str(tw["bowler"])
                    tw_wkts = int(tw["wkts"])
                    tw_lb = int(tw["lb"])
                    tw_econ = round(int(tw["rc"]) / (tw_lb / 6.0), 2) if tw_lb > 0 else None
                else:
                    tw_name, tw_wkts, tw_econ = "N/A", 0, None

                season_top_performers.append(
                    SeasonTopPerformerItem(
                        season=s,
                        top_batter=tb_name,
                        top_batter_runs=tb_runs,
                        top_batter_sr=tb_sr,
                        top_bowler=tw_name,
                        top_bowler_wickets=tw_wkts,
                        top_bowler_econ=tw_econ,
                    )
                )

        return PlayerLeaderboardsResponse(
            season_filter=norm_season,
            team_filter=norm_team,
            applied_min_innings=eff_min_innings,
            applied_min_balls=eff_min_balls,
            applied_min_overs=eff_min_overs,
            applied_min_wickets=eff_min_wickets,
            top_run_scorers=top_run_scorers,
            highest_batting_averages=highest_batting_averages,
            highest_strike_rates=highest_strike_rates,
            most_fours=most_fours,
            most_sixes=most_sixes,
            top_wicket_takers=top_wicket_takers,
            best_economy=best_economy,
            best_bowling_average=best_bowling_average,
            most_consistent_batters=most_consistent_batters,
            boundary_dependent_batters=boundary_dependent_batters,
            high_impact_players=high_impact_players,
            potm_leaders=potm_leaders,
            season_top_performers=season_top_performers,
        )


player_service = PlayerAnalyticsService()
