# Asset Batch B — Sound Effects

**Status:** announced 2026-12-18 (Phase 4). **Nothing for you to produce.**

Batch B is every procedural sound effect in GDD §14. The agent generates them with a script (sfxr-style synthesis: simple waveforms, pitch slides and noise), so there are no prompts or tools for you to use.

## What gets made

23 short WAV files (owner decision 2026-12-18), each under 50 KB, written to `assets/audio/`:

| Group | Keys |
|---|---|
| UI | `ui_tap`, `ui_back`, `ui_buzz` |
| Obstacle lands | `drop_barrier`, `drop_oil`, `drop_van`, `drop_dog`, `drop_scooter`, `drop_barrel` |
| Telegraphs | `dog_bark`, `scooter_horn`, `van_horn` |
| Runner hit | `stumble`, `slip` |
| Bust and game over | `bust_jingle`, `escape_sting` |
| Rewards | `coin`, `crate`, `power_up`, `star`, `upgrade_buy` |
| Start and danger | `countdown_go`, `heartbeat` |

The generator script is committed, so every sound can be regenerated. Each file gets a `LICENSES.md` entry as self-generated.

## What you need to do

Only listen and approve. When the sounds are in the game, the agent will ask you to play a run with sound on and say whether any sound is annoying, too loud or unclear.

## Done when

- [x] All 23 sounds generated, under 50 KB each, logged in `LICENSES.md` (2026-12-19).
- [x] Sounds play on their game events and respect mute, pause and ads (2026-12-19).
- [x] Owner approves them in game (2026-12-19). Batch B closed.
