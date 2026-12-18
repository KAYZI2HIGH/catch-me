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

/** Tier for this heat, never above `tierCap` (GDD §7.4). */
export function getAiTier(heat: number, tierCap: number = AI_TIERS.length): AiTierSpec {
  let index = 0;
  const thresholds = TUNING.AI_TIER_MIN_HEAT;
  for (let i = 0; i < thresholds.length; i++) {
    if (heat >= (thresholds[i] ?? Infinity)) index = i;
  }
  index = Math.min(index, Math.max(0, tierCap - 1), AI_TIERS.length - 1);
  const spec = AI_TIERS[index];
  if (!spec) {
    throw new Error(`Invalid AI tier index ${index}`);
  }
  return spec;
}
