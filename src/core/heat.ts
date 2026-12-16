import { AI_TIERS, TUNING, type AiTierSpec } from './tuning';

export function getRunnerSpeed(heat: number, elapsedS: number): number {
  const base = Math.min(
    TUNING.RUNNER_BASE_SPEED_MPS + TUNING.HEAT_SPEED_STEP_MPS * Math.max(0, heat),
    TUNING.RUNNER_SPEED_CAP_MPS,
  );

  if (elapsedS <= TUNING.ANTI_MARATHON_START_S) {
    return base;
  }

  const extraSteps = Math.floor(
    (elapsedS - TUNING.ANTI_MARATHON_START_S) / TUNING.ANTI_MARATHON_INTERVAL_S,
  );
  return Math.min(base + extraSteps * TUNING.ANTI_MARATHON_STEP_MPS, TUNING.ANTI_MARATHON_CAP_MPS);
}

export function getAiTier(heat: number): AiTierSpec {
  const index = Math.min(AI_TIERS.length - 1, Math.floor(Math.max(0, heat) / TUNING.HEAT_PER_TIER));
  const spec = AI_TIERS[index];
  if (!spec) {
    throw new Error(`Invalid AI tier index ${index}`);
  }
  return spec;
}
