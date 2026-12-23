import type Phaser from 'phaser';
import { closestMission, progressMissions } from '../../core/meta/missions';
import type { MissionItemSave } from '../../core/meta/save';
import type { RunSummary } from '../../core/state';
import { formatNumber, missionIcon, missionText } from '../copy';
import { PALETTE } from '../keys';
import type { Block } from './columns';
import { CREAM_HEX, flatText, GOLD_HEX, icon, panel } from './kit';
import { TYPE } from './theme';

/** Smallest gap between stacked blocks that still reads as separate cards. */
const MIN_STACK_GAP = 16;

/**
 * Game Over line for the mission nearest to done once this run counts, as a reason for one more
 * run (DECISIONS 2026-12-23). Null when the set is done (Celebrate covers that).
 */
export function missionNudge(
  scene: Phaser.Scene,
  missions: readonly MissionItemSave[],
  run: RunSummary,
): Block | null {
  const mission = closestMission(progressMissions(missions, run));
  if (!mission) return null;
  return {
    h: 56,
    draw: (x, y) => {
      const cy = y + 28;
      panel(scene, x, y, 500, 56, { fill: PALETTE.ROAD, radius: 18 });
      icon(scene, x + 34, cy, missionIcon(mission), 34);
      flatText(scene, x + 62, cy, missionText(mission), TYPE.SMALL, CREAM_HEX, 0);
      const progress = `${formatNumber(mission.progress)} / ${formatNumber(mission.target)}`;
      flatText(scene, x + 484, cy, progress, TYPE.LABEL, GOLD_HEX, 1);
    },
  };
}

/** Whether `blocks` stack between `top` and `bottom` with room to breathe. */
export function fits(blocks: readonly Block[], top: number, bottom: number): boolean {
  const total = blocks.reduce((sum, block) => sum + block.h, 0);
  return total + MIN_STACK_GAP * (blocks.length - 1) <= bottom - top;
}
