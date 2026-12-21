import { describe, expect, it } from 'vitest';
import { hudLayout } from '../../src/view/ui/hudLayout';
import { viewFrame } from '../../src/view/viewport';

/** Game size Phaser gives a window (scale mode EXPAND): 540 wide or 960 high, the rest follows. */
function gameSize(w: number, h: number): [number, number] {
  return w / h > 540 / 960 ? [(960 * w) / h, 960] : [540, (540 * h) / w];
}

describe('view frame (GDD §10.2 window shapes)', () => {
  it('leaves the base portrait window as it was', () => {
    expect(viewFrame(540, 960)).toMatchObject({ left: 0, right: 540, top: 0, bottom: 960 });
  });

  it('matches the design frames', () => {
    // B tall phone: 60 safe top, 104 HUD band, 960 play area, 45 safe bottom.
    expect(viewFrame(540, 1169)).toMatchObject({
      top: -164,
      bottom: 1005,
      safeTop: 60,
      mode: 'tall',
    });
    expect(viewFrame(720, 960)).toMatchObject({ side: 90, mode: 'medium' });
    expect(viewFrame(840, 960)).toMatchObject({ side: 150, mode: 'wide' });
    expect(viewFrame(1708, 960)).toMatchObject({ side: 584, mode: 'wide' });
    expect(viewFrame(2276, 960)).toMatchObject({ side: 868, mode: 'wide' });
  });

  it('keeps every HUD piece inside any window', () => {
    const windows = [320, 360, 390, 412, 600, 768, 844, 1024, 1366, 1920, 2560];
    for (const w of windows) {
      for (const h of [480, 568, 640, 844, 900, 1024, 1440]) {
        const frame = viewFrame(...gameSize(w, h));
        const hud = hudLayout(frame);
        for (const box of [hud.PAUSE, hud.HEAT, hud.COINS, hud.GAP_METER, hud.HOLD_SLOT]) {
          expect(box.x, `${w}x${h}`).toBeGreaterThanOrEqual(frame.left);
          expect(box.x + box.w, `${w}x${h}`).toBeLessThanOrEqual(frame.right);
          expect(box.y, `${w}x${h}`).toBeGreaterThanOrEqual(frame.top);
          expect(box.y + box.h, `${w}x${h}`).toBeLessThanOrEqual(frame.bottom);
        }
      }
    }
  });
});
