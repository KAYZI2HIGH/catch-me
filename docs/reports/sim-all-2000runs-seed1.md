# Balance sim report

Runs per bot: 2000. Seeds start at 1. All obstacles unlocked, multiplier 1, no tutorial, no revive.

GDD §16 targets missed (13):

- RandomBot: Median run length (s)
- RandomBot: Median heat reached
- NoviceBot: Median heat reached
- TrapperBot: Median run length (s)
- TrapperBot: Median heat reached
- TrapperBot: Heat 0–5: median time per bust (s)
- TrapperBot: Heat 0–5: escape chance per attempt
- TrapperBot: Heat 6–9: median time per bust (s)
- TrapperBot: Heat 6–9: escape chance per attempt
- TrapperBot: Heat 10–14: median time per bust (s)
- TrapperBot: Heat 10–14: escape chance per attempt
- TrapperBot: Heat 15+: median time per bust (s)
- TrapperBot: Heat 15+: escape chance per attempt

## NullBot

Runs: 2000 (seeds 1–2000). Runs stopped at the 30 min cap: 0.

| Check | Result | Target | Pass |
|---|---|---|---|
| Median run length (s) | 36.0 | 35–37 s | yes |
| Median heat reached | 0.0 | 0 | yes |

| Metric | Value |
|---|---|
| Run length p10 / median / p90 / max (s) | 36.0 / 36.0 / 36.0 / 36.0 |
| Heat median / p90 / max | 0 / 0 / 0 |
| Stumbles per run (trap stumbles) | 0.0 (0.0) |
| Crates per run, power-ups used per run | 0.00, 0.00 |
| Median score | 295 |

| Heat band | Attempts | Busts | Median time per bust (s) | Escape chance |
|---|---|---|---|---|
| 0–5 | 2000 | 0 | n/a | 100.0% |
| 6–9 | 0 | 0 | n/a | n/a |
| 10–14 | 0 | 0 | n/a | n/a |
| 15+ | 0 | 0 | n/a | n/a |

## RandomBot

Runs: 2000 (seeds 1–2000). Runs stopped at the 30 min cap: 0.

| Check | Result | Target | Pass |
|---|---|---|---|
| Median run length (s) | 167.8 | 45–90 s | **no** |
| Median heat reached | 12.0 | 0–2 | **no** |

| Metric | Value |
|---|---|
| Run length p10 / median / p90 / max (s) | 88.8 / 167.8 / 355.2 / 851.2 |
| Heat median / p90 / max | 12 / 21 / 40 |
| Stumbles per run (trap stumbles) | 84.1 (45.8) |
| Crates per run, power-ups used per run | 5.15, 5.13 |
| Median score | 4305 |

| Heat band | Attempts | Busts | Median time per bust (s) | Escape chance |
|---|---|---|---|---|
| 0–5 | 11990 | 11958 | 9.8 | 0.3% |
| 6–9 | 7340 | 6845 | 14.8 | 6.7% |
| 10–14 | 5451 | 4637 | 18.1 | 14.9% |
| 15+ | 3965 | 3306 | 18.4 | 16.6% |

## NoviceBot

Runs: 2000 (seeds 1–2000). Runs stopped at the 30 min cap: 0.

| Check | Result | Target | Pass |
|---|---|---|---|
| Median run length (s) | 138.6 | 90–180 s | yes |
| Median heat reached | 9.0 | 3–6 | **no** |

| Metric | Value |
|---|---|
| Run length p10 / median / p90 / max (s) | 38.0 / 138.6 / 238.1 / 499.3 |
| Heat median / p90 / max | 9 / 12 / 17 |
| Stumbles per run (trap stumbles) | 200.0 (0.0) |
| Crates per run, power-ups used per run | 5.17, 5.17 |
| Median score | 4557 |

| Heat band | Attempts | Busts | Median time per bust (s) | Escape chance |
|---|---|---|---|---|
| 0–5 | 10397 | 9726 | 11.1 | 6.5% |
| 6–9 | 5316 | 4616 | 20.8 | 13.2% |
| 10–14 | 1257 | 638 | 40.5 | 49.2% |
| 15+ | 15 | 5 | 31.4 | 66.7% |

## TrapperBot

Runs: 2000 (seeds 1–2000). Runs stopped at the 30 min cap: 0.

| Check | Result | Target | Pass |
|---|---|---|---|
| Median run length (s) | 116.4 | 180–300 s | **no** |
| Median heat reached | 4.0 | 10–16 | **no** |
| Heat 0–5: median time per bust (s) | 15.0 | 8–14 s | **no** |
| Heat 0–5: escape chance per attempt | 19.2% | 0–2% | **no** |
| Heat 6–9: median time per bust (s) | 27.7 | 10–20 s | **no** |
| Heat 6–9: escape chance per attempt | 92.1% | 4–7% | **no** |
| Heat 10–14: median time per bust (s) | n/a | 12–24 s | **no** |
| Heat 10–14: escape chance per attempt | n/a | 10–18% | **no** |
| Heat 15+: median time per bust (s) | n/a | 15–28 s | **no** |
| Heat 15+: escape chance per attempt | n/a | 25–40% | **no** |
| Share of runs over 12 min | 0.0% | ≤ 2% | yes |
| p10 run length (s) | 65.7 | ≥ 60 s | yes |

| Metric | Value |
|---|---|
| Run length p10 / median / p90 / max (s) | 65.7 / 116.4 / 201.9 / 378.8 |
| Heat median / p90 / max | 4 / 5 / 8 |
| Stumbles per run (trap stumbles) | 28.8 (0.8) |
| Crates per run, power-ups used per run | 2.34, 2.33 |
| Median score | 1776 |

| Heat band | Attempts | Busts | Median time per bust (s) | Escape chance |
|---|---|---|---|---|
| 0–5 | 10223 | 8258 | 15.0 | 19.2% |
| 6–9 | 38 | 3 | 27.7 | 92.1% |
| 10–14 | 0 | 0 | n/a | n/a |
| 15+ | 0 | 0 | n/a | n/a |

