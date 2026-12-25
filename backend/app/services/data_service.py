import gc
from functools import lru_cache
import pandas as pd

from app.core.config import DATA_DIR, REQUIRED_DATA_FILES, validate_required_files

REGULAR_DELIVERIES_COLS = [
    "match_id",
    "season",
    "start_date",
    "venue",
    "innings",
    "ball",
    "batting_team",
    "bowling_team",
    "striker",
    "non_striker",
    "bowler",
    "runs_off_bat",
    "extras",
    "wicket_type",
    "player_dismissed",
    "over_no",
    "total_runs",
    "is_legal_ball",
    "is_ball_faced",
    "is_four",
    "is_six",
    "bowler_runs_conceded",
]

REGULAR_CATEGORY_COLS = [
    "season",
    "start_date",
    "venue",
    "batting_team",
    "bowling_team",
    "striker",
    "non_striker",
    "bowler",
    "wicket_type",
    "player_dismissed",
]

REGULAR_INT_COLS = [
    "match_id",
    "innings",
    "over_no",
    "runs_off_bat",
    "extras",
    "total_runs",
    "is_legal_ball",
    "is_ball_faced",
    "is_four",
    "is_six",
    "bowler_runs_conceded",
]
from app.schemas.overview import (
    AvgFirstInningsItem,
    FilterOptions,
    HighestRunRatePhaseInsight,
    HighestScoringPlayerInsight,
    HighestScoringSeasonInsight,
    MatchesBySeasonItem,
    MostFrequentVenueInsight,
    MostSuccessfulTeamInsight,
    OverviewCharts,
    OverviewInsights,
    OverviewKPIs,
    OverviewResponse,
    PhaseRunRateItem,
    SeasonChampionItem,
    TopPlayerRunsItem,
    TopTeamRunsItem,
)

PHASE_DEFINITIONS = [
    ("Powerplay", "Overs 1-6", 0, 5),
    ("Middle Overs", "Overs 7-15", 6, 14),
    ("Death Overs", "Overs 16-20", 15, 19),
]


class IPLDataService:
    """Loads, caches, and aggregates IPL CSV datasets for analytics endpoints."""

    def __init__(self) -> None:
        self.matches: pd.DataFrame = pd.DataFrame()
        self.regular_deliveries: pd.DataFrame = pd.DataFrame()
        self.super_over_deliveries: pd.DataFrame = pd.DataFrame()
        self.player_register: pd.DataFrame = pd.DataFrame()
        self.match_players: pd.DataFrame = pd.DataFrame()
        self.season_order: list[str] = []
        self.teams_list: list[str] = []
        self.active_2026_teams: set[str] = set()
        self.loaded: bool = False

    def load(self) -> None:
        validate_required_files(REQUIRED_DATA_FILES, "dataset")
        matches = pd.read_csv(DATA_DIR / "ipl_matches.csv", low_memory=False)
        matches["season"] = matches["season"].astype(str)
        matches["start_date_dt"] = pd.to_datetime(matches["start_date"], errors="coerce")

        regular = pd.read_csv(
            DATA_DIR / "regular_innings_deliveries.csv",
            usecols=REGULAR_DELIVERIES_COLS,
            low_memory=False,
        )
        regular["season"] = regular["season"].astype(str)
        for col in REGULAR_INT_COLS:
            regular[col] = pd.to_numeric(regular[col], downcast="integer")
        regular["ball"] = pd.to_numeric(regular["ball"], downcast="float")
        for col in REGULAR_CATEGORY_COLS:
            regular[col] = regular[col].astype("category")

        super_over = pd.read_csv(DATA_DIR / "super_over_deliveries.csv", low_memory=False)
        super_over["season"] = super_over["season"].astype(str)

        player_register = pd.read_csv(DATA_DIR / "player_register.csv", low_memory=False)
        match_players = pd.read_csv(DATA_DIR / "ipl_match_players.csv", low_memory=False)

        # Chronological season ordering based on earliest match start date
        season_dates = (
            matches.groupby("season")["start_date_dt"]
            .min()
            .sort_values()
        )
        self.season_order = season_dates.index.tolist()

        teams_series = pd.concat([matches["team1"], matches["team2"]]).dropna().unique()
        self.teams_list = sorted(teams_series.tolist())

        matches_2026 = matches[matches["season"] == "2026"]
        self.active_2026_teams = set(
            pd.concat([matches_2026["team1"], matches_2026["team2"]])
            .dropna()
            .unique()
            .tolist()
        )

        self.matches = matches
        self.regular_deliveries = regular
        self.super_over_deliveries = super_over
        self.player_register = player_register
        self.match_players = match_players
        self.loaded = True
        gc.collect()

    def _ensure_loaded(self) -> None:
        if not self.loaded:
            self.load()

    def get_filter_options(self) -> FilterOptions:
        self._ensure_loaded()
        return FilterOptions(seasons=self.season_order, teams=self.teams_list)

    def _filter_frames(
        self, season: str | None, team: str | None
    ) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame]:
        self._ensure_loaded()
        m = self.matches
        if season:
            m = m[m["season"] == season]
        if team:
            m = m[(m["team1"] == team) | (m["team2"] == team)]

        match_ids = set(m["match_id"].tolist())

        r = self.regular_deliveries[self.regular_deliveries["match_id"].isin(match_ids)]
        s = self.super_over_deliveries[self.super_over_deliveries["match_id"].isin(match_ids)]
        mp = self.match_players[
            (self.match_players["match_id"].isin(match_ids))
            & (self.match_players["role"] == "player")
        ]

        if team:
            r_team = r[r["batting_team"] == team]
            s_team = s[s["batting_team"] == team]
            mp = mp[mp["team"] == team]
        else:
            r_team = r
            s_team = s

        return m, r, r_team, s_team, mp

    def _compute_kpis(
        self,
        m: pd.DataFrame,
        r_team: pd.DataFrame,
        s_team: pd.DataFrame,
        mp: pd.DataFrame,
        season: str | None,
        team: str | None,
    ) -> OverviewKPIs:
        total_matches = int(len(m))
        regular_deliveries = int(len(r_team))
        super_over_deliveries = int(len(s_team))
        total_deliveries_all = regular_deliveries + super_over_deliveries

        seasons_count = int(m["season"].nunique()) if total_matches > 0 else 0
        if team:
            franchises_count = 1 if total_matches > 0 else 0
        else:
            franchises_count = (
                int(pd.concat([m["team1"], m["team2"]]).dropna().nunique())
                if total_matches > 0
                else 0
            )

        registered_players_count = int(self.player_register["identifier"].nunique())
        active_ipl_players_count = int(mp["identifier"].nunique()) if len(mp) > 0 else 0

        regular_runs = int(r_team["total_runs"].fillna(0).sum())
        super_over_runs = int(s_team["total_runs"].fillna(0).sum())
        total_runs_all = regular_runs + super_over_runs

        return OverviewKPIs(
            total_matches=total_matches,
            regular_deliveries=regular_deliveries,
            super_over_deliveries=super_over_deliveries,
            total_deliveries_all=total_deliveries_all,
            seasons_count=seasons_count,
            franchises_count=franchises_count,
            registered_players_count=registered_players_count,
            active_ipl_players_count=active_ipl_players_count,
            regular_runs=regular_runs,
            super_over_runs=super_over_runs,
            total_runs_all=total_runs_all,
            super_overs_included_in_primary=False,
        )

    def _compute_charts(
        self,
        m: pd.DataFrame,
        r_all_in_matches: pd.DataFrame,
        r_team: pd.DataFrame,
        season: str | None,
        team: str | None,
    ) -> OverviewCharts:
        # 1. Matches played by season
        season_counts = m.groupby("season")["match_id"].nunique().to_dict()
        matches_by_season = [
            MatchesBySeasonItem(season=s, matches=int(season_counts[s]))
            for s in self.season_order
            if s in season_counts
        ]

        # 2. Average first-innings score by season (regular innings == 1)
        first_innings = r_team[r_team["innings"] == 1]
        if len(first_innings) > 0:
            match_first_innings = (
                first_innings.groupby(["season", "match_id"], observed=True)["total_runs"]
                .sum()
                .reset_index()
            )
            season_avg = match_first_innings.groupby("season", observed=True).agg(
                avg_score=("total_runs", "mean"),
                innings_count=("match_id", "count"),
            )
            avg_first_innings_by_season = [
                AvgFirstInningsItem(
                    season=s,
                    avg_score=round(float(season_avg.loc[s, "avg_score"]), 1),
                    innings_count=int(season_avg.loc[s, "innings_count"]),
                )
                for s in self.season_order
                if s in season_avg.index
            ]
        else:
            avg_first_innings_by_season = []

        # 3. Top 10 teams by total runs (regular innings)
        if len(r_team) > 0:
            team_runs_df = (
                r_team.groupby("batting_team", observed=True)
                .agg(
                    total_runs=("total_runs", "sum"),
                    runs_off_bat=("runs_off_bat", "sum"),
                    extras=("extras", "sum"),
                    matches=("match_id", "nunique"),
                )
                .sort_values("total_runs", ascending=False)
                .head(10)
            )
            top_teams_by_runs = [
                TopTeamRunsItem(
                    team=str(idx),
                    total_runs=int(row["total_runs"]),
                    runs_off_bat=int(row["runs_off_bat"]),
                    extras=int(row["extras"]),
                    matches=int(row["matches"]),
                )
                for idx, row in team_runs_df.iterrows()
            ]
        else:
            top_teams_by_runs = []

        # 4. Top 10 players by total runs (runs_off_bat in regular innings)
        if len(r_team) > 0:
            player_df = (
                r_team.groupby("striker", observed=True)
                .agg(
                    runs=("runs_off_bat", "sum"),
                    balls_faced=("is_ball_faced", "sum"),
                    fours=("is_four", "sum"),
                    sixes=("is_six", "sum"),
                )
                .sort_values("runs", ascending=False)
                .head(10)
            )
            top_players_by_runs = []
            for idx, row in player_df.iterrows():
                balls = int(row["balls_faced"])
                runs = int(row["runs"])
                sr = round((runs / balls) * 100, 2) if balls > 0 else 0.0
                top_players_by_runs.append(
                    TopPlayerRunsItem(
                        player=str(idx),
                        runs=runs,
                        balls_faced=balls,
                        strike_rate=sr,
                        fours=int(row["fours"]),
                        sixes=int(row["sixes"]),
                    )
                )
        else:
            top_players_by_runs = []

        # 5. IPL champions by season (final match of each season by start_date_dt & match_id)
        champions_by_season: list[SeasonChampionItem] = []
        season_matches_source = self.matches
        if season:
            season_matches_source = season_matches_source[season_matches_source["season"] == season]

        for s in self.season_order:
            s_df = season_matches_source[season_matches_source["season"] == s]
            if len(s_df) == 0:
                continue
            final_row = s_df.sort_values(["start_date_dt", "match_id"]).iloc[-1]
            champ = str(final_row["winner"]) if pd.notna(final_row["winner"]) else "Unknown"
            if team and champ != team:
                continue
            t1 = str(final_row["team1"])
            t2 = str(final_row["team2"])
            runner_up = t2 if champ == t1 else t1
            if pd.notna(final_row["winner_runs"]):
                margin = f"{int(final_row['winner_runs'])} runs"
            elif pd.notna(final_row["winner_wickets"]):
                margin = f"{int(final_row['winner_wickets'])} wickets"
            else:
                margin = "Super Over / Result"
            champions_by_season.append(
                SeasonChampionItem(
                    season=s,
                    champion=champ,
                    runner_up=runner_up,
                    venue=str(final_row["venue"]) if pd.notna(final_row["venue"]) else "Unknown",
                    final_date=str(final_row["start_date"]),
                    margin=margin,
                )
            )

        # 6. Overall innings-phase run-rate comparison (regular innings)
        phase_run_rates: list[PhaseRunRateItem] = []
        for phase_name, overs_label, over_start, over_end in PHASE_DEFINITIONS:
            p_df = r_team[(r_team["over_no"] >= over_start) & (r_team["over_no"] <= over_end)]
            runs = int(p_df["total_runs"].fillna(0).sum())
            legal_balls = int(p_df["is_legal_ball"].fillna(0).sum())
            overs = round(legal_balls / 6.0, 1) if legal_balls > 0 else 0.0
            run_rate = round((runs / (legal_balls / 6.0)), 2) if legal_balls > 0 else 0.0
            phase_run_rates.append(
                PhaseRunRateItem(
                    phase=phase_name,
                    overs_label=overs_label,
                    runs=runs,
                    legal_balls=legal_balls,
                    overs=overs,
                    run_rate=run_rate,
                )
            )

        return OverviewCharts(
            matches_by_season=matches_by_season,
            avg_first_innings_by_season=avg_first_innings_by_season,
            top_teams_by_runs=top_teams_by_runs,
            top_players_by_runs=top_players_by_runs,
            champions_by_season=champions_by_season,
            phase_run_rates=phase_run_rates,
        )

    def _compute_insights(
        self,
        m: pd.DataFrame,
        r_team: pd.DataFrame,
        charts: OverviewCharts,
        team: str | None,
    ) -> OverviewInsights:
        # 1. Most successful team by wins
        most_successful_team = None
        if len(m) > 0:
            wins_series = m["winner"].dropna().value_counts()
            if team:
                team_wins = int(wins_series.get(team, 0))
                matches_played = int(len(m))
                win_pct = round((team_wins / matches_played) * 100, 1) if matches_played > 0 else 0.0
                most_successful_team = MostSuccessfulTeamInsight(
                    team=team,
                    wins=team_wins,
                    matches_played=matches_played,
                    win_pct=win_pct,
                )
            elif len(wins_series) > 0:
                top_team = str(wins_series.index[0])
                top_wins = int(wins_series.iloc[0])
                matches_played = int(((m["team1"] == top_team) | (m["team2"] == top_team)).sum())
                win_pct = round((top_wins / matches_played) * 100, 1) if matches_played > 0 else 0.0
                most_successful_team = MostSuccessfulTeamInsight(
                    team=top_team,
                    wins=top_wins,
                    matches_played=matches_played,
                    win_pct=win_pct,
                )

        # 2. Highest-scoring season (by total regular-innings runs, also showing avg 1st innings)
        highest_scoring_season = None
        if len(r_team) > 0:
            season_runs = r_team.groupby("season", observed=True).agg(
                total_runs=("total_runs", "sum"),
                matches=("match_id", "nunique"),
            )
            top_season_name = str(season_runs["total_runs"].idxmax())
            top_season_runs = int(season_runs.loc[top_season_name, "total_runs"])
            top_season_matches = int(season_runs.loc[top_season_name, "matches"])
            avg_map = {
                item.season: item.avg_score for item in charts.avg_first_innings_by_season
            }
            highest_scoring_season = HighestScoringSeasonInsight(
                season=top_season_name,
                total_runs=top_season_runs,
                avg_first_innings_score=avg_map.get(top_season_name, 0.0),
                matches=top_season_matches,
            )

        # 3. Highest-scoring player
        highest_scoring_player = None
        if charts.top_players_by_runs:
            p = charts.top_players_by_runs[0]
            highest_scoring_player = HighestScoringPlayerInsight(
                player=p.player,
                total_runs=p.runs,
                balls_faced=p.balls_faced,
                strike_rate=p.strike_rate,
            )

        # 4. Most frequently used venue
        most_frequent_venue = None
        if len(m) > 0 and m["venue"].notna().any():
            venue_counts = m["venue"].dropna().value_counts()
            top_venue = str(venue_counts.index[0])
            top_venue_matches = int(venue_counts.iloc[0])
            city_series = m.loc[m["venue"] == top_venue, "city"].dropna()
            city = str(city_series.iloc[0]) if len(city_series) > 0 else "Unknown"
            share_pct = round((top_venue_matches / len(m)) * 100, 1)
            most_frequent_venue = MostFrequentVenueInsight(
                venue=top_venue,
                city=city,
                matches=top_venue_matches,
                share_pct=share_pct,
            )

        # 5. Highest run-rate innings phase
        highest_run_rate_phase = None
        valid_phases = [p for p in charts.phase_run_rates if p.legal_balls > 0]
        if valid_phases:
            best_phase = max(valid_phases, key=lambda x: x.run_rate)
            highest_run_rate_phase = HighestRunRatePhaseInsight(
                phase=best_phase.phase,
                overs_label=best_phase.overs_label,
                run_rate=best_phase.run_rate,
                total_runs=best_phase.runs,
            )

        return OverviewInsights(
            most_successful_team=most_successful_team,
            highest_scoring_season=highest_scoring_season,
            highest_scoring_player=highest_scoring_player,
            most_frequent_venue=most_frequent_venue,
            highest_run_rate_phase=highest_run_rate_phase,
        )

    @lru_cache(maxsize=256)
    def get_overview(
        self, season: str | None = None, team: str | None = None
    ) -> OverviewResponse:
        norm_season = season.strip() if season and season.strip() else None
        norm_team = team.strip() if team and team.strip() else None

        m, r, r_team, s_team, mp = self._filter_frames(norm_season, norm_team)
        kpis = self._compute_kpis(m, r_team, s_team, mp, norm_season, norm_team)
        charts = self._compute_charts(m, r, r_team, norm_season, norm_team)
        insights = self._compute_insights(m, r_team, charts, norm_team)

        return OverviewResponse(
            season_filter=norm_season,
            team_filter=norm_team,
            kpis=kpis,
            charts=charts,
            insights=insights,
        )


data_service = IPLDataService()
