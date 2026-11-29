import Phaser from 'phaser';

/** Manette (API Gamepad du navigateur, disposition « standard » Xbox / PlayStation). */
export class Pad {
  private prev: Record<string, boolean> = {};
  private cur: Record<string, boolean> = {};
  x = 0; y = 0; connected = false;

  poll() {
    this.prev = this.cur; this.cur = {}; this.x = 0; this.y = 0;
    let gp: Gamepad | null = null;
    try { gp = [...(navigator.getGamepads?.() ?? [])].find((p) => p && p.connected) ?? null; } catch { gp = null; }
    this.connected = !!gp;
    if (!gp) return this;
    const btn = (i: number) => !!gp!.buttons[i]?.pressed;
    let x = gp.axes[0] ?? 0, y = gp.axes[1] ?? 0;
    if (Math.hypot(x, y) < 0.22) { x = 0; y = 0; }
    if (btn(14)) x = -1; if (btn(15)) x = 1; if (btn(12)) y = -1; if (btn(13)) y = 1;
    this.x = x; this.y = y;
    this.cur = {
      a: btn(0), b: btn(1), x: btn(2), y: btn(3), lb: btn(4), rb: btn(5), rt: btn(7), start: btn(9),
      left: x < -0.5, right: x > 0.5, up: y < -0.5, down: y > 0.5,
    };
    return this;
  }
  down(k: string) { return !!this.cur[k]; }
  hit(k: string) { return !!this.cur[k] && !this.prev[k]; }
  released(k: string) { return !this.cur[k] && !!this.prev[k]; }
}

type Handlers = Partial<Record<'a' | 'b' | 'start' | 'left' | 'right', () => void>>;

/** Branche la manette sur un écran de menu. Renvoie une fonction pour la débrancher. */
export function padMenu(scene: Phaser.Scene, handlers: Handlers) {
  const pad = new Pad();
  pad.poll(); pad.poll(); // ignore un bouton déjà enfoncé en arrivant sur l'écran
  const tick = () => {
    pad.poll();
    for (const k of Object.keys(handlers) as (keyof Handlers)[]) if (pad.hit(k)) { handlers[k]!(); return; }
  };
  scene.events.on('update', tick);
  const off = () => scene.events.off('update', tick);
  scene.events.once('shutdown', off);
  return off;
}
