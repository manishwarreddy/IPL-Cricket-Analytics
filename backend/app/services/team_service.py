from functools import lru_cache
import pandas as pd

from app.schemas.teams import (
    HeadToHeadSummary,
    LeagueTeamPhaseItem,
    TeamAnalyticsResponse,
    TeamBattingStats,
    TeamBowlingStats,
    TeamComparisonBlock,
    TeamComparisonSummary,
    TeamInsightItem,
    TeamMetadataItem,
    TeamPerformanceKPIs,
    TeamPhaseBreakdownItem,
    TeamSeasonPerformanceItem,
    TeamsMetaResponse,
)
from app.services.data_service import PHASE_DEFINITIONS, data_service

BOWLER_WICKET_TYPES = {
    "caught",
    "bowled",
    "lbw",
    "caught and bowled",
    "stumped",
    "hit wicket",
}


class TeamAnalyticsService:
    """Computes franchise-level performance, comparisons, phase splits, and insights."""

    @staticmethod
    def _match_record(m: pd.DataFrame, team: str) -> tuple[int, int, int, int, int, int, float]:
        tm = m[(m["team1"] == team) | (m["team2"] == team)]
        matches_played = int(len(tm))
        if matches_played == 0:
            return 0, 0, 0, 0, 0, 0, 0.0

        wins = int((tm["winner"] == team).sum())
        ties = int((tm["outcome"] == "tie").sum())
        no_results = int((tm["outcome"] == "no result").sum())
        losses = int((tm["winner"].notna() & (tm["winner"] != team)).sum())
        decided = wins + losses
        win_pct = round((wins / decided) * 100, 2) if decided > 0 else 0.0
        return matches_played, wins, losses, ties, no_results, decided, win_pct

    @staticmethod
    def _batting_metrics(r_bat: pd.DataFrame) -> TeamBattingStats:
        if len(r_bat) == 0:
            return TeamBattingStats(
                total_runs=0,
                runs_off_bat=0,
                extras=0,
                innings_count=0,
                avg_runs_per_innings=0.0,
                legal_balls_faced=0,
                overs_faced=0.0,
                run_rate=0.0,
                fours=0,
                sixes=0,
                total_boundaries=0,
                boundary_percentage=0.0,
                powerplay_runs=0,
                powerplay_run_rate=0.0,
                powerplay_boundaries=0,
                avg_powerplay_score=0.0,
                middle_runs=0,
                death_runs=0,
                death_run_rate=0.0,
            )

        total_runs = int(r_bat["total_runs"].fillna(0).sum())
        runs_off_bat = int(r_bat["runs_off_bat"].fillna(0).sum())
        extras = int(r_bat["extras"].fillna(0).sum())
        innings_count = int(r_bat[["match_id", "innings"]].drop_duplicates().shape[0])
        avg_innings = round(total_runs / innings_count, 2) if innings_count > 0 else 0.0

        legal_balls = int(r_bat["is_legal_ball"].fillna(0).sum())
        overs_faced = round(legal_balls / 6.0, 1) if legal_balls > 0 else 0.0
        run_rate = round(total_runs / (legal_balls / 6.0), 2) if legal_balls > 0 else 0.0

        fours = int(r_bat["is_four"].fillna(0).sum())
        sixes = int(r_bat["is_six"].fillna(0).sum())
        total_boundaries = fours + sixes
        boundary_runs = 4 * fours + 6 * sixes
        boundary_pct = round((boundary_runs / total_runs) * 100, 2) if total_runs > 0 else 0.0

        pp = r_bat[(r_bat["over_no"] >= 0) & (r_bat["over_no"] <= 5)]
        pp_runs = int(pp["total_runs"].fillna(0).sum())
        pp_balls = int(pp["is_legal_ball"].fillna(0).sum())
        pp_rr = round(pp_runs / (pp_balls / 6.0), 2) if pp_balls > 0 else 0.0
        pp_bounds = int(pp["is_four"].fillna(0).sum() + pp["is_six"].fillna(0).sum())
        pp_innings = int(pp[["match_id", "innings"]].drop_duplicates().shape[0])
        avg_pp = round(pp_runs / pp_innings, 2) if pp_innings > 0 else 0.0

        mid = r_bat[(r_bat["over_no"] >= 6) & (r_bat["over_no"] <= 14)]
        mid_runs = int(mid["total_runs"].fillna(0).sum())

        death = r_bat[(r_bat["over_no"] >= 15) & (r_bat["over_no"] <= 19)]
        death_runs = int(death["total_runs"].fillna(0).sum())
        death_balls = int(death["is_legal_ball"].fillna(0).sum())
        death_rr = round(death_runs / (death_balls / 6.0), 2) if death_balls > 0 else 0.0

        return TeamBattingStats(
            total_runs=total_runs,
            runs_off_bat=runs_off_bat,
            extras=extras,
            innings_count=innings_count,
            avg_runs_per_innings=avg_innings,
            legal_balls_faced=legal_balls,
            overs_faced=overs_faced,
            run_rate=run_rate,
            fours=fours,
            sixes=sixes,
            total_boundaries=total_boundaries,
            boundary_percentage=boundary_pct,
            powerplay_runs=pp_runs,
            powerplay_run_rate=pp_rr,
            powerplay_boundaries=pp_bounds,
            avg_powerplay_score=avg_pp,
            middle_runs=mid_runs,
            death_runs=death_runs,
            death_run_rate=death_rr,
        )

    @staticmethod
    def _bowling_metrics(r_bowl: pd.DataFrame) -> TeamBowlingStats:
        if len(r_bowl) == 0:
            return TeamBowlingStats(
                wickets=0,
                total_dismissals=0,
                runs_conceded=0,
                legal_balls_bowled=0,
                overs_bowled=0.0,
                economy_rate=0.0,
                bowling_average=0.0,
                bowling_strike_rate=0.0,
                powerplay_wickets=0,
                middle_wickets=0,
                death_wickets=0,
            )

        is_bowler_wicket = r_bowl["wicket_type"].isin(BOWLER_WICKET_TYPES)
        is_team_dismissal = r_bowl["wicket_type"].notna() & (
            r_bowl["wicket_type"] != "retired hurt"
        )

        wickets = int(is_bowler_wicket.sum())
        total_dismissals = int(is_team_dismissal.sum())
        runs_conceded = int(r_bowl["bowler_runs_conceded"].fillna(0).sum())
        legal_balls = int(r_bowl["is_legal_ball"].fillna(0).sum())
        overs_bowled = round(legal_balls / 6.0, 1) if legal_balls > 0 else 0.0

        economy_rate = round(runs_conceded / (legal_balls / 6.0), 2) if legal_balls > 0 else 0.0
        bowling_average = round(runs_conceded / wickets, 2) if wickets > 0 else 0.0
        bowling_strike_rate = round(legal_balls / wickets, 2) if wickets > 0 else 0.0

        pp_w = int(is_bowler_wicket[r_bowl["over_no"].between(0, 5)].sum())
        mid_w = int(is_bowler_wicket[r_bowl["over_no"].between(6, 14)].sum())
        death_w = int(is_bowler_wicket[r_bowl["over_no"].between(15, 19)].sum())

        return TeamBowlingStats(
            wickets=wickets,
            total_dismissals=total_dismissals,
            runs_conceded=runs_conceded,
            legal_balls_bowled=legal_balls,
            overs_bowled=overs_bowled,
            economy_rate=economy_rate,
            bowling_average=bowling_average,
            bowling_strike_rate=bowling_strike_rate,
            powerplay_wickets=pp_w,
            middle_wickets=mid_w,
            death_wickets=death_w,
        )

    @staticmethod
    def _phase_breakdown(
        r_bat: pd.DataFrame, r_bowl: pd.DataFrame
    ) -> list[TeamPhaseBreakdownItem]:
        items: list[TeamPhaseBreakdownItem] = []
        for phase_name, overs_label, start_over, end_over in PHASE_DEFINITIONS:
            pb = r_bat[r_bat["over_no"].between(start_over, end_over)]
            runs_scored = int(pb["total_runs"].fillna(0).sum()) if len(pb) > 0 else 0
            wickets_lost = int(pb["wicket_type"].notna().sum()) if len(pb) > 0 else 0
            bat_balls = int(pb["is_legal_ball"].fillna(0).sum()) if len(pb) > 0 else 0
            bat_rr = round(runs_scored / (bat_balls / 6.0), 2) if bat_balls > 0 else 0.0
            boundaries = (
                int(pb["is_four"].fillna(0).sum() + pb["is_six"].fillna(0).sum())
                if len(pb) > 0
                else 0
            )
            innings_in_phase = (
                int(pb[["match_id", "innings"]].drop_duplicates().shape[0])
                if len(pb) > 0
                else 0
            )
            avg_phase_score = (
                round(runs_scored / innings_in_phase, 2) if innings_in_phase > 0 else 0.0
            )

            pw = r_bowl[r_bowl["over_no"].between(start_over, end_over)]
            wickets_taken = (
                int(pw["wicket_type"].isin(BOWLER_WICKET_TYPES).sum())
                if len(pw) > 0
                else 0
            )
            bowl_runs = int(pw["bowler_runs_conceded"].fillna(0).sum()) if len(pw) > 0 else 0
            bowl_balls = int(pw["is_legal_ball"].fillna(0).sum()) if len(pw) > 0 else 0
            econ = round(bowl_runs / (bowl_balls / 6.0), 2) if bowl_balls > 0 else 0.0

            items.append(
                TeamPhaseBreakdownItem(
                    phase=phase_name,
                    overs_label=overs_label,
                    runs_scored=runs_scored,
                    wickets_lost=wickets_lost,
                    batting_run_rate=bat_rr,
                    boundaries=boundaries,
                    avg_score_per_innings=avg_phase_score,
                    wickets_taken=wickets_taken,
                    bowling_economy_rate=econ,
                )
            )
        return items

    def _historical_by_season(
        self, m_scope: pd.DataFrame, r_bat_scope: pd.DataFrame, team: str
    ) -> list[TeamSeasonPerformanceItem]:
        rows: list[TeamSeasonPerformanceItem] = []
        for s in data_service.season_order:
            ms = m_scope[m_scope["season"] == s]
            mp, w, l, t, nr, dec, wp = self._match_record(ms, team)
            if mp == 0:
                continue
            rs = r_bat_scope[r_bat_scope["season"] == s]
            runs = int(rs["total_runs"].fillna(0).sum()) if len(rs) > 0 else 0
            inn = (
                int(rs[["match_id", "innings"]].drop_duplicates().shape[0])
                if len(rs) > 0
                else 0
            )
            avg_score = round(runs / inn, 2) if inn > 0 else 0.0
            balls = int(rs["is_legal_ball"].fillna(0).sum()) if len(rs) > 0 else 0
            rr = round(runs / (balls / 6.0), 2) if balls > 0 else 0.0
            rows.append(
                TeamSeasonPerformanceItem(
                    season=s,
                    matches=mp,
                    wins=w,
                    losses=l,
                    ties=t,
                    no_results=nr,
                    decided_matches=dec,
                    win_percentage=wp,
                    total_runs=runs,
                    avg_innings_score=avg_score,
                    run_rate=rr,
                )
            )
        return rows

    def _comparison_summary(
        self, m_scope: pd.DataFrame, r_scope: pd.DataFrame, team: str
    ) -> TeamComparisonSummary:
        mp, w, l, t, nr, dec, wp = self._match_record(m_scope, team)
        r_bat = r_scope[r_scope["batting_team"] == team]
        r_bowl = r_scope[r_scope["bowling_team"] == team]
        bat = self._batting_metrics(r_bat)
        bowl = self._bowling_metrics(r_bowl)
        return TeamComparisonSummary(
            team=team,
            is_active_2026=team in data_service.active_2026_teams,
            matches_played=mp,
            wins=w,
            losses=l,
            ties=t,
            no_results=nr,
            decided_matches=dec,
            win_percentage=wp,
            total_runs=bat.total_runs,
            avg_score=bat.avg_runs_per_innings,
            total_wickets=bowl.total_dismissals,
            bowling_wickets=bowl.wickets,
            run_rate=bat.run_rate,
            fours=bat.fours,
            sixes=bat.sixes,
            economy_rate=bowl.economy_rate,
        )

    @lru_cache(maxsize=8)
    def get_teams_meta(self) -> TeamsMetaResponse:
        data_service._ensure_loaded()
        m = data_service.matches
        season_idx = {s: idx for idx, s in enumerate(data_service.season_order)}

        items: list[TeamMetadataItem] = []
        for team in data_service.teams_list:
            tm = m[(m["team1"] == team) | (m["team2"] == team)]
            seasons = sorted(
                tm["season"].dropna().unique().tolist(),
                key=lambda s: season_idx.get(s, 999),
            )
            items.append(
                TeamMetadataItem(
                    name=team,
                    is_active_2026=team in data_service.active_2026_teams,
                    first_season=seasons[0] if seasons else "",
                    last_season=seasons[-1] if seasons else "",
                    seasons_played=len(seasons),
                    total_matches=int(len(tm)),
                )
            )

        active_count = sum(1 for item in items if item.is_active_2026)
        return TeamsMetaResponse(
            seasons=data_service.season_order,
            teams=items,
            active_2026_count=active_count,
            historical_count=len(items) - active_count,
        )

    def _league_phase_and_insights(
        self, m_scope: pd.DataFrame, r_scope: pd.DataFrame
    ) -> tuple[list[LeagueTeamPhaseItem], list[TeamInsightItem]]:
        teams_in_scope = sorted(
            pd.concat([m_scope["team1"], m_scope["team2"]]).dropna().unique().tolist()
        )
        league_rows: list[LeagueTeamPhaseItem] = []

        for t in teams_in_scope:
            mp, w, l, _t, _nr, dec, wp = self._match_record(m_scope, t)
            r_bat = r_scope[r_scope["batting_team"] == t]
            r_bowl = r_scope[r_scope["bowling_team"] == t]
            bat = self._batting_metrics(r_bat)
            bowl = self._bowling_metrics(r_bowl)

            pp_lost = int(r_bat[r_bat["over_no"].between(0, 5)]["wicket_type"].notna().sum()) if len(r_bat) > 0 else 0
            mid_lost = int(r_bat[r_bat["over_no"].between(6, 14)]["wicket_type"].notna().sum()) if len(r_bat) > 0 else 0
            death_lost = int(r_bat[r_bat["over_no"].between(15, 19)]["wicket_type"].notna().sum()) if len(r_bat) > 0 else 0

            league_rows.append(
                LeagueTeamPhaseItem(
                    team=t,
                    is_active_2026=t in data_service.active_2026_teams,
                    matches_played=mp,
                    wins=w,
                    losses=l,
                    win_percentage=wp,
                    total_runs=bat.total_runs,
                    innings_count=bat.innings_count,
                    avg_innings_score=bat.avg_runs_per_innings,
                    run_rate=bat.run_rate,
                    total_wickets=bowl.total_dismissals,
                    avg_powerplay_score=bat.avg_powerplay_score,
                    powerplay_run_rate=bat.powerplay_run_rate,
                    powerplay_boundaries=bat.powerplay_boundaries,
                    powerplay_runs=bat.powerplay_runs,
                    middle_runs=bat.middle_runs,
                    death_runs=bat.death_runs,
                    powerplay_wickets_lost=pp_lost,
                    middle_wickets_lost=mid_lost,
                    death_wickets_lost=death_lost,
                )
            )

        league_rows.sort(key=lambda x: x.avg_powerplay_score, reverse=True)

        insights: list[TeamInsightItem] = []
        if league_rows:
            most_wins = max(league_rows, key=lambda x: (x.wins, x.win_percentage))
            insights.append(
                TeamInsightItem(
                    key="most_successful_team",
                    title="Most Successful Team",
                    metric_type="Total Wins",
                    team=most_wins.team,
                    is_active_2026=most_wins.is_active_2026,
                    primary_value=f"{most_wins.wins:,} wins",
                    sample_detail=f"{most_wins.win_percentage:.1f}% win rate across {most_wins.matches_played:,} matches",
                )
            )

            best_win_pct = max(league_rows, key=lambda x: (x.win_percentage, x.wins))
            decided_sample = best_win_pct.wins + best_win_pct.losses
            insights.append(
                TeamInsightItem(
                    key="best_win_percentage",
                    title="Best Win Percentage",
                    metric_type="Win % (Excl. Ties/NR)",
                    team=best_win_pct.team,
                    is_active_2026=best_win_pct.is_active_2026,
                    primary_value=f"{best_win_pct.win_percentage:.2f}%",
                    sample_detail=f"{best_win_pct.wins:,} wins in {decided_sample:,} decided matches",
                )
            )

            highest_scoring = max(league_rows, key=lambda x: x.total_runs)
            insights.append(
                TeamInsightItem(
                    key="highest_scoring_team",
                    title="Highest Scoring Team",
                    metric_type="Aggregate Runs",
                    team=highest_scoring.team,
                    is_active_2026=highest_scoring.is_active_2026,
                    primary_value=f"{highest_scoring.total_runs:,} runs",
                    sample_detail=f"Across {highest_scoring.innings_count:,} regular innings",
                )
            )

            best_avg = max(league_rows, key=lambda x: (x.avg_innings_score, x.innings_count))
            insights.append(
                TeamInsightItem(
                    key="best_avg_innings_score",
                    title="Best Average Innings Score",
                    metric_type="Mean / Innings",
                    team=best_avg.team,
                    is_active_2026=best_avg.is_active_2026,
                    primary_value=f"{best_avg.avg_innings_score:.2f} runs",
                    sample_detail=f"Sample size: {best_avg.innings_count:,} innings",
                )
            )

            highest_rr = max(league_rows, key=lambda x: (x.run_rate, x.total_runs))
            insights.append(
                TeamInsightItem(
                    key="highest_run_rate",
                    title="Highest Run Rate",
                    metric_type="Runs / Over",
                    team=highest_rr.team,
                    is_active_2026=highest_rr.is_active_2026,
                    primary_value=f"{highest_rr.run_rate:.2f} RPO",
                    sample_detail=f"{highest_rr.total_runs:,} runs across {highest_rr.innings_count:,} innings",
                )
            )

            most_pp = max(league_rows, key=lambda x: x.powerplay_runs)
            insights.append(
                TeamInsightItem(
                    key="most_powerplay_runs",
                    title="Most Powerplay Runs",
                    metric_type="Overs 1–6 Total",
                    team=most_pp.team,
                    is_active_2026=most_pp.is_active_2026,
                    primary_value=f"{most_pp.powerplay_runs:,} runs",
                    sample_detail=f"{most_pp.avg_powerplay_score:.1f} avg PP score · {most_pp.powerplay_run_rate:.2f} RPO",
                )
            )

            most_death = max(league_rows, key=lambda x: x.death_runs)
            insights.append(
                TeamInsightItem(
                    key="most_death_runs",
                    title="Most Death-Over Runs",
                    metric_type="Overs 16–20 Total",
                    team=most_death.team,
                    is_active_2026=most_death.is_active_2026,
                    primary_value=f"{most_death.death_runs:,} runs",
                    sample_detail=f"Across {most_death.innings_count:,} innings",
                )
            )

        return league_rows, insights

    @lru_cache(maxsize=256)
    def get_team_analytics(
        self,
        team: str,
        season: str | None = None,
        compare_team: str | None = None,
    ) -> TeamAnalyticsResponse:
        data_service._ensure_loaded()
        norm_season = season.strip() if season and season.strip() else None
        norm_compare = compare_team.strip() if compare_team and compare_team.strip() else None

        m_scope = data_service.matches
        r_scope = data_service.regular_deliveries
        if norm_season:
            m_scope = m_scope[m_scope["season"] == norm_season]
            r_scope = r_scope[r_scope["season"] == norm_season]

        mp, w, l, t, nr, dec, wp = self._match_record(m_scope, team)
        r_bat = r_scope[r_scope["batting_team"] == team]
        r_bowl = r_scope[r_scope["bowling_team"] == team]

        batting = self._batting_metrics(r_bat)
        bowling = self._bowling_metrics(r_bowl)
        phase_breakdown = self._phase_breakdown(r_bat, r_bowl)
        historical_by_season = self._historical_by_season(data_service.matches if not norm_season else m_scope, r_bat, team)

        kpis = TeamPerformanceKPIs(
            team=team,
            is_active_2026=team in data_service.active_2026_teams,
            matches_played=mp,
            wins=w,
            losses=l,
            ties=t,
            no_results=nr,
            decided_matches=dec,
            win_percentage=wp,
            total_runs_scored=batting.total_runs,
            total_wickets_taken=bowling.total_dismissals,
            bowling_wickets=bowling.wickets,
            avg_innings_score=batting.avg_runs_per_innings,
            run_rate=batting.run_rate,
        )

        comparison = None
        if norm_compare:
            summary_a = self._comparison_summary(m_scope, r_scope, team)
            summary_b = self._comparison_summary(m_scope, r_scope, norm_compare)
            h2h = m_scope[
                ((m_scope["team1"] == team) & (m_scope["team2"] == norm_compare))
                | ((m_scope["team1"] == norm_compare) & (m_scope["team2"] == team))
            ]
            comparison = TeamComparisonBlock(
                team_a=summary_a,
                team_b=summary_b,
                head_to_head=HeadToHeadSummary(
                    matches=int(len(h2h)),
                    team_a_wins=int((h2h["winner"] == team).sum()),
                    team_b_wins=int((h2h["winner"] == norm_compare).sum()),
                    ties=int((h2h["outcome"] == "tie").sum()),
                    no_results=int((h2h["outcome"] == "no result").sum()),
                ),
            )

        league_rows, insights = self._league_phase_and_insights(m_scope, r_scope)

        return TeamAnalyticsResponse(
            selected_team=team,
            compare_team=norm_compare,
            season_filter=norm_season,
            kpis=kpis,
            batting=batting,
            bowling=bowling,
            phase_breakdown=phase_breakdown,
            historical_by_season=historical_by_season,
            comparison=comparison,
            league_powerplay_and_teams=league_rows,
            insights=insights,
        )


team_service = TeamAnalyticsService()
