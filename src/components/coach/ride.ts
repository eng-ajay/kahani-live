/** How the train moves. The drawing and the 3D coach both ride on it. */

/** Speed between stations, in drawing units a second. */
export const CRUISE = 620;
const BRAKE_SECONDS = 4;
const HOLD_SECONDS = 2.4;
const START_SECONDS = 3.5;
const BRAKE_WAY = (CRUISE * BRAKE_SECONDS) / 2;

/** Starts at a platform, and really stops at each station. */
export class Ride {
  speed = 0;
  gone = 0;
  /** How far away the platform is. */
  way = 0;
  /** How hard the train starts (above zero) or brakes, for all that hangs. */
  lean = 0;
  private hold = HOLD_SECONDS / 2;

  /** A question was asked, so the next station comes. */
  callAt() {
    if (Math.abs(this.way) <= 1300) return;
    this.way = BRAKE_WAY;
    this.speed = CRUISE;
    this.hold = HOLD_SECONDS;
  }

  step(seconds: number, still: boolean) {
    const was = this.speed;
    if (this.way > 0) {
      // The same brake all the way, down to a slow last bit.
      this.speed = Math.max(
        14,
        Math.sqrt((2 * CRUISE * this.way) / BRAKE_SECONDS),
      );
      this.speed = Math.min(this.speed, CRUISE);
    } else if (this.hold > 0 && this.way > -1) {
      this.speed = 0;
      if (!still) this.hold -= seconds;
    } else {
      const target = still ? 0 : CRUISE;
      const step = (CRUISE / START_SECONDS) * seconds;
      this.speed += Math.max(-step, Math.min(step, target - this.speed));
    }
    let moved = this.speed * seconds;
    if (this.way > 0 && moved >= this.way) moved = this.way; // Halts exactly here.
    this.gone += moved;
    this.way -= moved;

    const push = seconds ? (this.speed - was) / seconds / CRUISE : 0;
    this.lean += (Math.max(-0.4, Math.min(0.4, push)) - this.lean) * 0.06;
  }
}
