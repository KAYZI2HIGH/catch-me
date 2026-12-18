import { AI_TIERS, OBSTACLES, POWER_UPS, TUNING } from '../core/tuning';

const ROOTS: Record<string, unknown> = { TUNING, OBSTACLES, AI_TIERS, POWER_UPS };

/**
 * Dev-only tuning experiments for the harness: `TUNING.CHAOS_REGEN_PER_S=24`,
 * `OBSTACLES.barrier.stunDurationS=1.3`, `AI_TIERS.4.mistakeRate=0.05`.
 * Mutates the shared tuning objects for this process only; the game never calls it.
 */
export function applyOverrides(assignments: readonly string[]): string[] {
  const applied: string[] = [];
  for (const assignment of assignments) {
    const [path, raw] = assignment.split('=');
    const value = Number(raw);
    if (!path || raw === undefined || !Number.isFinite(value)) {
      throw new Error(`Bad override "${assignment}". Use PATH=number.`);
    }
    const keys = path.split('.');
    const last = keys.pop();
    let target: unknown = ROOTS[keys.shift() ?? ''];
    for (const key of keys) target = (target as Record<string, unknown> | undefined)?.[key];
    if (typeof target !== 'object' || target === null || last === undefined || !(last in target)) {
      throw new Error(`Unknown tuning path "${path}".`);
    }
    const record = target as Record<string, unknown>;
    if (typeof record[last] !== 'number') throw new Error(`"${path}" is not a number.`);
    applied.push(`${path}: ${String(record[last])} → ${value}`);
    record[last] = value;
  }
  return applied;
}
