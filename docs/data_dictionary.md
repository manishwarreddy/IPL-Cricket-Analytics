# Data Dictionary & Cricket Calculation Rules

## Source Datasets (`data/`)

| File | Rows | Columns | Purpose |
| :--- | ---: | ---: | :--- |
| `ipl_matches.csv` | 1,243 | 45 | Match metadata, teams, season, venue, toss, outcome, winner, margins, POTM |
| `regular_innings_deliveries.csv` | 295,557 | 38 | Innings 1 & 2 ball-by-ball with helper flags (`is_legal_ball`, `is_ball_faced`, `is_four`, `is_six`, `bowler_runs_conceded`) |
| `super_over_deliveries.csv` | 175 | 33 | Super Over deliveries (innings 3–6) kept separate to prevent double-counting |
| `ipl_deliveries.csv` | 295,732 | 33 | Combined regular + Super Over deliveries (`295,557 + 175`) |
| `ipl_match_players.csv` | 34,293 | 5 | Match squads (`812` unique player names, `809` unique identifiers with `role == 'player'`) and officials |
| `player_register.csv` | 19,066 | 22 | Global player registry (includes non-IPL cricketers) |

## Cleaning & Standardization

- **Super Overs:** Excluded from primary Overview, Team, Player, and Venue regular-innings statistics; Super Over counts (`175` deliveries, `315` runs) are surfaced explicitly alongside regular totals (`295,557` deliveries, `401,423` runs).
- **Franchises:** 15 standardized franchises (`10` participating in 2026; `5` historical: `Deccan Chargers`, `Gujarat Lions`, `Kochi Tuskers Kerala`, `Pune Warriors`, `Rising Pune Supergiants`).
- **Venues:** Original `41` venue names preserved untouched in source CSVs. Six renamed/spelling-variant entries map to `36` distinct grounds in Venue & Toss Analytics; raw venue names are retained for ML prediction encoding compatibility.

## Cricket Metric Definitions

- **Win Percentage:** `wins / (wins + losses) * 100` — strictly excludes ties (`16`) and no-results (`9`).
- **Batting Average:** `runs_off_bat / dismissals` — excludes not-outs and `retired hurt` dismissals.
- **Balls Faced:** `sum(is_ball_faced)` — excludes wides, includes no-balls.
- **Strike Rate:** `(runs_off_bat / balls_faced) * 100`.
- **Boundary Percentage:** `(4 * fours + 6 * sixes) / total_runs * 100`.
- **Legal Balls Bowled:** `sum(is_legal_ball)` — excludes wides and no-balls.
- **Bowler-Credited Wickets:** `caught`, `bowled`, `lbw`, `caught and bowled`, `stumped`, `hit wicket` (excludes run-outs, retired hurt, retired out, obstructing the field).
- **Economy Rate:** `bowler_runs_conceded / (legal_balls / 6)` (excludes byes, leg-byes, penalties).
- **Bowling Average:** `bowler_runs_conceded / bowler_wickets`.
- **Bowling Strike Rate:** `legal_balls / bowler_wickets`.
- **Innings Phases:** Powerplay (Overs 1–6 / `over_no 0–5`), Middle (Overs 7–15 / `over_no 6–14`), Death (Overs 16–20 / `over_no 15–19`).
