# Balance sim report

Runs per bot: 1000. Seeds start at 1. All obstacles unlocked, multiplier 1, no tutorial, no revive. Every permanent upgrade at max level (GDD §16 targets assume none).

GDD §16 targets missed (3):

- TrapperBot: Heat 0–5: median time per bust (s)
- TrapperBot: Heat 10–14: escape chance per attempt
- TrapperBot: Heat 15+: escape chance per attempt

## NullBot

Runs: 1000 (seeds 1–1000). Runs stopped at the 30 min cap: 0.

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
| 0–5 | 1000 | 0 | n/a | 100.0% |
| 6–9 | 0 | 0 | n/a | n/a |
| 10–14 | 0 | 0 | n/a | n/a |
| 15+ | 0 | 0 | n/a | n/a |

<details><summary>Per heat level</summary>

| Heat | Attempts | Busts | Median time per bust (s) | Escape chance |
|---|---|---|---|---|
| 0 | 1000 | 0 | n/a | 100.0% |

</details>

## RandomBot

Runs: 1000 (seeds 1–1000). Runs stopped at the 30 min cap: 0.

| Check | Result | Target | Pass |
|---|---|---|---|
| Median run length (s) | 81.2 | 45–90 s | yes |
| Median heat reached | 1.0 | 0–2 | yes |

| Metric | Value |
|---|---|
| Run length p10 / median / p90 / max (s) | 43.3 / 81.2 / 154.6 / 363.3 |
| Heat median / p90 / max | 1 / 3 / 4 |
| Stumbles per run (trap stumbles) | 18.0 (1.1) |
| Crates per run, power-ups used per run | 1.47, 1.45 |
| Median score | 949 |

| Heat band | Attempts | Busts | Median time per bust (s) | Escape chance |
|---|---|---|---|---|
| 0–5 | 2419 | 1419 | 12.2 | 41.3% |
| 6–9 | 0 | 0 | n/a | n/a |
| 10–14 | 0 | 0 | n/a | n/a |
| 15+ | 0 | 0 | n/a | n/a |

<details><summary>Per heat level</summary>

| Heat | Attempts | Busts | Median time per bust (s) | Escape chance |
|---|---|---|---|---|
| 0 | 1000 | 749 | 12.7 | 25.1% |
| 1 | 749 | 469 | 12.3 | 37.4% |
| 2 | 469 | 190 | 10.5 | 59.5% |
| 3 | 190 | 11 | 7.0 | 94.2% |
| 4 | 11 | 0 | n/a | 100.0% |

</details>

## NoviceBot

Runs: 1000 (seeds 1–1000). Runs stopped at the 30 min cap: 0.

| Check | Result | Target | Pass |
|---|---|---|---|
| Median run length (s) | 97.1 | 90–180 s | yes |
| Median heat reached | 6.0 | 3–6 | yes |

| Metric | Value |
|---|---|
| Run length p10 / median / p90 / max (s) | 64.2 / 97.1 / 158.7 / 382.9 |
| Heat median / p90 / max | 6 / 8 / 10 |
| Stumbles per run (trap stumbles) | 56.2 (0.0) |
| Crates per run, power-ups used per run | 3.05, 3.00 |
| Median score | 2267 |

| Heat band | Attempts | Busts | Median time per bust (s) | Escape chance |
|---|---|---|---|---|
| 0–5 | 5897 | 5759 | 7.5 | 2.3% |
| 6–9 | 1299 | 443 | 10.3 | 65.9% |
| 10–14 | 6 | 0 | n/a | 100.0% |
| 15+ | 0 | 0 | n/a | n/a |

<details><summary>Per heat level</summary>

| Heat | Attempts | Busts | Median time per bust (s) | Escape chance |
|---|---|---|---|---|
| 0 | 1000 | 1000 | 7.5 | 0.0% |
| 1 | 1000 | 1000 | 10.4 | 0.0% |
| 2 | 1000 | 1000 | 7.9 | 0.0% |
| 3 | 1000 | 951 | 8.7 | 4.9% |
| 4 | 951 | 946 | 7.4 | 0.5% |
| 5 | 946 | 862 | 7.5 | 8.9% |
| 6 | 862 | 289 | 10.2 | 66.5% |
| 7 | 289 | 117 | 10.5 | 59.5% |
| 8 | 117 | 31 | 10.9 | 73.5% |
| 9 | 31 | 6 | 13.3 | 80.6% |
| 10 | 6 | 0 | n/a | 100.0% |

</details>

## TrapperBot

Runs: 1000 (seeds 1–1000). Runs stopped at the 30 min cap: 0.

| Check | Result | Target | Pass |
|---|---|---|---|
| Median run length (s) | 212.8 | 180–300 s | yes |
| Median heat reached | 14.0 | 10–16 | yes |
| Heat 0–5: median time per bust (s) | 6.6 | 8–14 s | **no** |
| Heat 0–5: escape chance per attempt | 0.0% | 0–2% | yes |
| Heat 6–9: median time per bust (s) | 14.3 | 10–20 s | yes |
| Heat 6–9: escape chance per attempt | 5.8% | 4–7% | yes |
| Heat 10–14: median time per bust (s) | 14.8 | 12–24 s | yes |
| Heat 10–14: escape chance per attempt | 8.9% | 10–18% | **no** |
| Heat 15+: median time per bust (s) | 17.4 | 15–28 s | yes |
| Heat 15+: escape chance per attempt | 20.4% | 25–40% | **no** |
| Share of runs over 12 min | 0.0% | ≤ 2% | yes |
| p10 run length (s) | 92.9 | ≥ 60 s | yes |

| Metric | Value |
|---|---|
| Run length p10 / median / p90 / max (s) | 92.9 / 212.8 / 433.1 / 672.0 |
| Heat median / p90 / max | 14 / 22 / 38 |
| Stumbles per run (trap stumbles) | 78.9 (2.0) |
| Crates per run, power-ups used per run | 5.49, 5.44 |
| Median score | 5447 |

| Heat band | Attempts | Busts | Median time per bust (s) | Escape chance |
|---|---|---|---|---|
| 0–5 | 6000 | 6000 | 6.6 | 0.0% |
| 6–9 | 3643 | 3430 | 14.3 | 5.8% |
| 10–14 | 3264 | 2975 | 14.8 | 8.9% |
| 15+ | 2447 | 1949 | 17.4 | 20.4% |

<details><summary>Per heat level</summary>

| Heat | Attempts | Busts | Median time per bust (s) | Escape chance |
|---|---|---|---|---|
| 0 | 1000 | 1000 | 4.8 | 0.0% |
| 1 | 1000 | 1000 | 5.5 | 0.0% |
| 2 | 1000 | 1000 | 6.4 | 0.0% |
| 3 | 1000 | 1000 | 7.3 | 0.0% |
| 4 | 1000 | 1000 | 7.3 | 0.0% |
| 5 | 1000 | 1000 | 8.0 | 0.0% |
| 6 | 1000 | 927 | 16.3 | 7.3% |
| 7 | 927 | 883 | 14.2 | 4.7% |
| 8 | 883 | 833 | 13.4 | 5.7% |
| 9 | 833 | 787 | 14.0 | 5.5% |
| 10 | 787 | 710 | 14.4 | 9.8% |
| 11 | 710 | 643 | 14.1 | 9.4% |
| 12 | 643 | 585 | 15.3 | 9.0% |
| 13 | 585 | 539 | 15.5 | 7.9% |
| 14 | 539 | 498 | 15.2 | 7.6% |
| 15 | 498 | 400 | 18.8 | 19.7% |
| 16 | 400 | 306 | 17.9 | 23.5% |
| 17 | 306 | 241 | 15.2 | 21.2% |
| 18 | 241 | 203 | 18.7 | 15.8% |
| 19 | 203 | 163 | 17.0 | 19.7% |
| 20 | 163 | 144 | 17.5 | 11.7% |
| 21 | 144 | 107 | 16.5 | 25.7% |
| 22 | 107 | 89 | 19.0 | 16.8% |
| 23 | 89 | 74 | 16.4 | 16.9% |
| 24 | 74 | 65 | 16.4 | 12.2% |
| 25 | 65 | 45 | 15.6 | 30.8% |
| 26 | 45 | 37 | 17.6 | 17.8% |
| 27 | 37 | 26 | 24.3 | 29.7% |
| 28 | 26 | 14 | 16.8 | 46.2% |
| 29 | 14 | 9 | 13.4 | 35.7% |
| 30 | 9 | 7 | 22.7 | 22.2% |
| 31 | 7 | 5 | 6.6 | 28.6% |
| 32 | 5 | 4 | 11.2 | 20.0% |
| 33 | 4 | 3 | 9.9 | 25.0% |
| 34 | 3 | 2 | 8.4 | 33.3% |
| 35 | 2 | 2 | 6.9 | 0.0% |
| 36 | 2 | 2 | 28.3 | 0.0% |
| 37 | 2 | 1 | 12.2 | 50.0% |
| 38 | 1 | 0 | n/a | 100.0% |

</details>

