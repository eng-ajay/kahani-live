/** The detective's eyes: where they stand, and how they move. */
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import type { Character, Clue } from "@/lib/story";

type Point = [x: number, y: number, z: number];
/** From where, to what, and how much must fit in the picture, in metres. */
type Shot = { at: Point; to: Point; tall: number; wide: number };

const WIDE: Shot[] = [
  { at: [0.1, 1.24, 1.55], to: [0.08, 0.99, -1.1], tall: 1.5, wide: 2.75 },
  { at: [-1.15, 1.42, 1.15], to: [0.12, 1, -1.1], tall: 1.5, wide: 2.5 },
  { at: [1.25, 1.1, 1.35], to: [0.02, 1.02, -1.1], tall: 1.5, wide: 2.5 },
];
const CLOSE: Record<Character, Shot[]> = {
  rao: [
    {
      at: [-0.56, 1.14, 0.15],
      to: [-0.85, 1.05, -1.2],
      tall: 0.86,
      wide: 0.66,
    },
    { at: [0.05, 1.24, -0.22], to: [-0.82, 1.06, -1.2], tall: 0.8, wide: 0.66 },
    { at: [-1.35, 0.86, 0], to: [-0.82, 1.07, -1.2], tall: 0.86, wide: 0.66 },
  ],
  meera: [
    { at: [0.3, 1.1, 0.05], to: [0.05, 1, -1.2], tall: 0.8, wide: 0.62 },
    { at: [-0.62, 1.16, -0.2], to: [0.07, 1.01, -1.2], tall: 0.76, wide: 0.62 },
    { at: [0.42, 0.84, -0.12], to: [0.04, 1.02, -1.2], tall: 0.8, wide: 0.62 },
  ],
  chotu: [
    { at: [0.78, 1.36, 0.55], to: [1.0, 1.26, -0.85], tall: 0.9, wide: 0.7 },
    { at: [0.1, 1.3, 0.2], to: [0.98, 1.27, -0.85], tall: 0.86, wide: 0.7 },
    { at: [1.42, 1.0, 0.42], to: [1.0, 1.28, -0.85], tall: 0.9, wide: 0.7 },
  ],
};
/** The detective bends down to a clue. */
const CLUE: Record<Clue, Shot> = {
  torn_ticket: {
    at: [0.42, 0.86, -0.72],
    to: [0.47, 0.44, -1.1],
    tall: 0.36,
    wide: 0.34,
  },
  red_thread: {
    at: [0.32, 0.94, -0.52],
    to: [0.15, 0.74, -1.08],
    tall: 0.36,
    wide: 0.34,
  },
  wrong_time: {
    at: [-0.32, 0.72, -0.62],
    to: [-0.4, 0.47, -1.06],
    tall: 0.32,
    wide: 0.32,
  },
};
const BAG: Shot = {
  at: [-0.1, 0.98, 0],
  to: [-0.38, 0.72, -1.15],
  tall: 1.05,
  wide: 0.9,
};

/** The parts of the picture that lie under the controls, from 0 to 1. */
export type Cover = { top: number; bottom: number; left: number };

export type Scene = {
  speaker: Character | null;
  /** Who the player looks at on their own. */
  focus: Character | null;
  suspect: Character | null;
  fresh: Clue | null;
  solved: boolean;
};

/** A spring that never swings past its goal. */
class Glide {
  readonly speed = new Vector3();
  private readonly gap = new Vector3();
  constructor(readonly value: Vector3) {}
  to(goal: Vector3, quick: number, dt: number) {
    const { gap, speed, value } = this;
    gap.subVectors(value, goal);
    const pull = speed.clone().addScaledVector(gap, quick).multiplyScalar(dt);
    const fade = Math.exp(-quick * dt);
    speed.addScaledVector(pull, -quick).multiplyScalar(fade);
    value.copy(goal).add(gap.add(pull).multiplyScalar(fade));
  }
}

/** One angle is held about this long, then the detective moves. */
const HOLD = 6;
/** The view follows the mouse this far, as a part of what the picture shows. */
const FOLLOW = { x: 0.42, up: 0.3, down: 0.12 };

export class Eyes {
  readonly camera = new PerspectiveCamera(40, 1, 0.05, 60);
  private readonly at = new Glide(new Vector3(0.1, 1.55, 2.0));
  private readonly to = new Glide(new Vector3(0.1, 1.1, -1.2));
  /** x: how much must fit from top to bottom. y: from side to side. */
  private readonly size = new Glide(new Vector3(2, 3.2, 0));
  private shot = WIDE[0];
  private scene = "";
  private turn = 0;
  private since = 0;
  /** Where the player drags the view, and where the mouse is. */
  readonly drag = { x: 0, y: 0, held: false };
  readonly mouse = { x: 0, y: 0 };
  private readonly look = { x: 0, y: 0 };
  private readonly goalAt = new Vector3();
  private readonly goalTo = new Vector3();
  private readonly goalSize = new Vector3();
  private readonly side = new Vector3();
  private width = 1;
  private height = 1;
  private readonly shift: Cover = { top: 0, bottom: 0, left: 0 };
  private cover: Cover = { top: 0, bottom: 0, left: 0 };

  constructor(private readonly calm: boolean) {}

  /** `cover` is the part of the picture that the controls hide. */
  resize(width: number, height: number, cover: Cover) {
    this.width = width;
    this.height = height;
    this.cover = cover;
    this.camera.aspect = width / height;
  }

  private pick(scene: Scene, t: number) {
    const { speaker, focus, suspect, fresh, solved } = scene;
    const person = speaker ?? suspect ?? focus;
    const name = fresh ?? person ?? (solved ? "bag" : "wide");
    const isNew = name !== this.scene;
    if (!isNew && (t - this.since < HOLD || this.calm)) return;
    if (!isNew && this.drag.held) return;
    this.scene = name;
    this.since = t;
    this.turn++;
    if (fresh) this.shot = CLUE[fresh];
    else if (person) {
      const shots = CLOSE[person];
      this.shot = shots[this.turn % shots.length];
    } else if (solved) this.shot = BAG;
    else this.shot = WIDE[isNew ? 0 : this.turn % WIDE.length];
  }

  step(t: number, dt: number, scene: Scene, lean: number, rolling: number) {
    this.pick(scene, t);
    const { shot, camera, drag, look, mouse } = this;
    this.goalAt.fromArray(shot.at);
    this.goalTo.fromArray(shot.to);
    // Everyone fits on a tall phone from further back, or one at a time.
    const narrow = Math.max(0, 1 - camera.aspect);
    if (shot.wide > 2) {
      this.goalAt.z += narrow * 0.35;
      if (narrow > 0.2 && !this.calm)
        this.goalTo.x += Math.sin(t * 0.22) * narrow * 0.9;
    }
    // Always a little closer. It keeps the picture alive.
    const push = this.calm ? 0 : Math.min(1, (t - this.since) / HOLD) * 0.07;
    this.goalAt.lerp(this.goalTo, push);
    this.goalSize.set(shot.tall, shot.wide * (1 - narrow * 0.62), 0);
    const quick = this.calm ? 400 : 5.2;
    this.at.to(this.goalAt, quick, dt);
    this.to.to(this.goalTo, quick * 1.25, dt);
    this.size.to(this.goalSize, quick, dt);

    if (!drag.held) {
      drag.x *= Math.exp(-1.6 * dt);
      drag.y *= Math.exp(-1.6 * dt);
    }
    // The head turns with the mouse at once. It turns less when it is close.
    const ease = 1 - Math.exp(-17 * dt);
    const aim = this.calm ? 0 : 1;
    // The controls are at the bottom. The faces stay in view on the way there.
    const tilt = mouse.y > 0 ? FOLLOW.up : FOLLOW.down;
    const half = (camera.fov / 2) * MathUtils.DEG2RAD;
    const across = Math.min(0.55, Math.atan(Math.tan(half) * camera.aspect));
    look.x += (drag.x + mouse.x * across * FOLLOW.x * aim - look.x) * ease;
    look.y += (drag.y + mouse.y * half * tilt * aim - look.y) * ease;

    camera.position.copy(this.at.value);
    this.side.copy(this.to.value);
    const far = camera.position.distanceTo(this.side);
    this.side.x += Math.tan(look.x) * far;
    this.side.y += Math.tan(look.y) * far;
    // Leans sideways a little, as anyone does who looks past somebody.
    camera.position.x += look.x * 0.9;
    camera.position.y += look.y * 0.4;
    if (!this.calm) {
      const breath = 0.004;
      camera.position.x += Math.sin(t * 0.62) * breath + lean * 0.09;
      camera.position.y +=
        Math.sin(t * 1.25) * breath +
        rolling * (Math.sin(t * 8.4) * 0.0009 + Math.sin(t * 13.1) * 0.0006);
    }
    camera.lookAt(this.side);
    if (!this.calm)
      camera.rotateZ(lean * -0.05 + rolling * Math.sin(t * 2) * 0.0022);

    // The free part of the screen shows the whole shot.
    const quickly = 1 - Math.exp(-8 * dt);
    this.shift.top += (this.cover.top - this.shift.top) * quickly;
    this.shift.bottom += (this.cover.bottom - this.shift.bottom) * quickly;
    this.shift.left += (this.cover.left - this.shift.left) * quickly;
    const free = 1 - this.shift.bottom - this.shift.top;
    const tall = Math.max(
      this.size.value.x / free,
      this.size.value.y / camera.aspect / (1 - this.shift.left),
    );
    const fov = 2 * Math.atan(tall / 2 / far) * MathUtils.RAD2DEG;
    camera.fov = Math.min(78, fov);
    camera.setViewOffset(
      this.width,
      this.height,
      (-this.shift.left * this.width) / 2,
      ((this.shift.bottom - this.shift.top) * this.height) / 2,
      this.width,
      this.height,
    );
    camera.updateProjectionMatrix();
  }
}
