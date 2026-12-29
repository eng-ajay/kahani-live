/** Rao, Meera and Chotu, sculpted in code. Each face can act. */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { BROWS, LIDS, type Mood } from "@/components/figures";
import type { Character } from "@/lib/story";
import { checks, cloth, eyeball, matt, metal, skin, weave } from "./paint";
import { bake, ball, grid, limb, loft, put, stick, v } from "./shapes";

/** Moves a value to its target without a jolt, at any frame rate. */
export const ease = (from: number, to: number, speed: number, dt: number) =>
  to + (from - to) * Math.exp(-speed * dt);

const HAIR = matt("#15100e", 0.42);
const EYE = new SphereGeometry(1, 28, 20);

type Look = {
  skin: string;
  lip: string;
  iris: string;
  head: [w: number, h: number, d: number];
  jaw: number;
  nose: number;
  brow: [y: number, thick: number];
  eye: number;
  lashes?: boolean;
};

/** Upper lip, lower lip and the dark between them, bent anew each frame. */
class Mouth {
  readonly group = new Group();
  private readonly lips: BufferGeometry[] = [];
  private readonly gap: BufferGeometry;
  private readonly teeth: BufferGeometry;
  private static readonly N = 12;
  private static readonly R = 8;

  constructor(
    lip: Material,
    private readonly width: number,
    private readonly depth: (x: number) => number,
  ) {
    const { N, R } = Mouth;
    for (let n = 0; n < 2; n++) {
      const tube = grid(R, N, () => v(0, 0, 0));
      this.lips.push(tube);
      this.group.add(new Mesh(tube, lip));
    }
    this.gap = grid(N, 1, () => v(0, 0, 0));
    this.teeth = grid(N, 1, () => v(0, 0, 0));
    this.group.add(
      new Mesh(this.gap, matt("#2a0a08", 0.8, { side: DoubleSide })),
      new Mesh(this.teeth, matt("#efe6d6", 0.3, { side: DoubleSide })),
    );
    for (const mesh of this.group.children) mesh.frustumCulled = false;
  }

  shape(open: number, smile: number) {
    const { N, R } = Mouth;
    const wide = this.width * (1 + smile * 0.14 - open * 0.16);
    const gap = this.gap.attributes.position;
    const teeth = this.teeth.attributes.position;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * 2 - 1;
      const round = 1 - t * t;
      const x = t * wide;
      const z = this.depth(x);
      const corner = smile * 0.0085 * (t * t - 0.35);
      const cupid = Math.exp(-((Math.abs(t) - 0.22) ** 2) * 30) * 0.0012;
      const top = corner + round * open * 0.0065 + cupid;
      const low = corner - round * (open * 0.021 + 0.0008);
      const fat = Math.sqrt(round) * 0.0042 + 0.0007;
      for (const [n, y] of [top + fat * 0.7, low - fat * 0.9].entries()) {
        const at = this.lips[n].attributes.position;
        const normal = this.lips[n].attributes.normal;
        const r = n ? fat * 1.3 : fat;
        for (let k = 0; k <= R; k++) {
          const turn = (-k / R) * Math.PI * 2;
          at.setXYZ(
            i * (R + 1) + k,
            x,
            y + Math.sin(turn) * r,
            z + Math.cos(turn) * r * 0.9,
          );
          normal.setXYZ(i * (R + 1) + k, 0, Math.sin(turn), Math.cos(turn));
        }
      }
      gap.setXYZ(i, x, top, z + 0.0006);
      gap.setXYZ(i + N + 1, x, low, z + 0.0006);
      const bite = Math.min(0.0055, (top - low) * 0.55);
      teeth.setXYZ(i, x * 0.86, top, z + 0.0011);
      teeth.setXYZ(i + N + 1, x * 0.86, top - bite, z + 0.0011);
    }
    for (const part of [...this.lips, this.gap, this.teeth])
      for (const name of ["position", "normal"])
        (part.attributes[name] as BufferAttribute).needsUpdate = true;
  }
}

/** An egg with a jaw, cheeks, a brow ridge and sockets. */
function skull([w, h, d]: Look["head"], jaw: number, nose: number) {
  const geometry = new SphereGeometry(1, 72, 58);
  const at = geometry.attributes.position;
  const p = new Vector3();
  const bump = (x: number, y: number, size: number) =>
    p.z > 0 ? Math.exp(-((p.x - x) ** 2 + (p.y - y) ** 2) / size) : 0;
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i);
    const low = Math.max(0, -p.y);
    let { x, z } = p;
    x *= 1 - jaw * low ** 1.7;
    z *= p.z > 0 ? 0.95 - low * 0.03 : 1.02 - low * 0.2;
    z += bump(0, -0.86, 0.05) * 0.13; // Chin
    z += (bump(-0.5, -0.2, 0.09) + bump(0.5, -0.2, 0.09)) * 0.07;
    z -= (bump(-0.38, 0.14, 0.03) + bump(0.38, 0.14, 0.03)) * 0.11;
    z += (bump(-0.36, 0.38, 0.03) + bump(0.36, 0.38, 0.03)) * 0.035;
    z += bump(0, -0.47, 0.05) * 0.05; // Around the mouth
    if (p.z > 0) {
      // The nose: a ridge that grows down to a round tip, and two wings
      const along = Math.max(0, Math.min(1, (0.24 - p.y) / 0.42));
      const end = 1 / (1 + Math.exp((-0.22 - p.y) * 42));
      const ridge = Math.exp(-((x / (0.075 + along * 0.05 * nose)) ** 2));
      z += ridge * along ** 1.25 * end * 0.2 * nose;
      const wing = (Math.abs(x) - 0.125 * nose) / 0.055;
      z += Math.exp(-(wing ** 2) - ((p.y + 0.17) / 0.055) ** 2) * 0.055 * nose;
    }
    at.setXYZ(i, x * w, p.y * h, z * d);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export type Acting = {
  mood: Mood;
  /** 0 to 1: how loud the voice is right now. */
  mouth: number;
  speaking: boolean;
  /** Where to look, in the world. */
  look: Vector3;
  /** The train brakes or starts. */
  lean: number;
};

export class Person {
  readonly root = new Group();
  /** Everything above the hips, which breathes and leans. */
  readonly body = new Group();
  readonly head = new Group();
  readonly face: Mesh;
  private readonly eyes: Mesh[] = [];
  private readonly lids: [upper: Mesh, lower: Mesh][] = [];
  private readonly brows: Group[] = [];
  private readonly mouth: Mouth;
  private readonly now = {
    yaw: 0,
    pitch: 0,
    roll: 0,
    open: 0,
    smile: 0,
    lean: 0,
    lid: 0,
    lift: 0,
    left: 0,
    right: 0,
    eyeX: 0,
    eyeY: 0,
  };
  private blink = 2;
  private glance = 0;
  private readonly away = { x: 0, y: 0, until: 0 };
  /** Things that swing: earrings, the kettle. */
  readonly swings: {
    thing: Object3D;
    angle: number;
    speed: number;
    length: number;
  }[] = [];

  constructor(
    readonly id: Character,
    readonly look: Look,
    neck: number,
    private readonly seed: number,
  ) {
    this.root.add(this.body);
    this.head.position.y = neck;
    this.body.add(this.head);

    const [w, h] = look.head;
    const flesh = skin(look.skin);
    this.face = put(this.head, skull(look.head, look.jaw, look.nose), flesh, [
      0,
      h * 0.92,
      0.012,
    ]);
    this.face.userData.live = true;
    const { head, face } = this;
    const nose = look.nose;
    const front = (x: number, y: number) => {
      const spot = stick(new Object3D(), face, x, y);
      return spot.position.z;
    };
    const up = h * 0.92;

    // Nostrils, ears and neck
    const noseY = up - h * 0.2;
    for (const side of [-1, 1]) {
      put(head, ball(0.0034, 0.0018, 0.003, 8), matt("#2c120b"), [
        side * 0.0062 * nose,
        noseY - 0.0025,
        front(side * 0.0062 * nose, noseY - 0.0025) - 0.0008,
      ]);
      put(
        head,
        ball(0.009, 0.026, 0.017),
        flesh,
        [side * w * 0.99, up - 0.008, -0.004],
        [0, side * 0.35, side * -0.12],
      );
      put(
        head,
        ball(0.005, 0.017, 0.009, 12),
        skin("#6b3320"),
        [side * (w * 0.99 + 0.0045), up - 0.007, 0.003],
        [0, side * 0.35, side * -0.12],
      );
    }
    put(
      this.body,
      loft([
        [neck - 0.05, 0.068, 0.062],
        [neck - 0.01, 0.05, 0.05, 0.004],
        [neck + 0.05, 0.05, 0.052, 0.004],
      ]),
      flesh,
    );

    // Eyes, lids and brows
    const white = matt("#ffffff", 0.06, { map: eyeball(look.iris) });
    const lash = matt("#0d0705", 0.7);
    const eyeX = w * 0.4;
    const eyeY = up + h * 0.12;
    const size = look.eye;
    for (const side of [-1, 1]) {
      const z = front(side * eyeX, eyeY) - size * 0.42;
      const eye = put(head, EYE, white, [side * eyeX, eyeY, z]);
      eye.scale.setScalar(size);
      eye.userData.live = true;
      eye.castShadow = false;
      this.eyes.push(eye);
      const lid = (top: boolean) => {
        const dome = put(
          head,
          new SphereGeometry(
            size * 1.09,
            24,
            10,
            0,
            Math.PI * 2,
            top ? 0 : Math.PI / 2,
            Math.PI / 2,
          ),
          flesh,
          [side * eyeX, eyeY, z],
        );
        dome.userData.live = true;
        dome.castShadow = false;
        const thick = top ? (look.lashes ? 0.0021 : 0.0014) : 0.0006;
        dome.add(
          new Mesh(
            new TorusGeometry(size * 1.095, thick, 6, 30).rotateX(Math.PI / 2),
            lash,
          ),
        );
        return dome;
      };
      this.lids.push([lid(true), lid(false)]);

      const [browY, thick] = look.brow;
      const brow = new Group();
      const y = up + browY;
      brow.position.set(side * eyeX, y, front(side * eyeX, y) + 0.002);
      const half = eyeX * 0.72;
      const edge = (x: number, dy: number) =>
        v(
          x * side,
          dy,
          front(side * (eyeX + x), y + dy) - brow.position.z + 0.001,
        );
      brow.add(
        new Mesh(
          limb(
            [edge(-half, -0.002), edge(0, 0.0035), edge(half, -0.0035)],
            [thick, thick * 1.1, thick * 0.35],
            { flat: 0.6 },
          ),
          HAIR,
        ),
      );
      head.add(brow);
      this.brows.push(brow);
    }

    // Mouth
    const mouthY = up - h * 0.47;
    const middle = front(0, mouthY);
    const depth = front(0.02, mouthY) - middle;
    this.mouth = new Mouth(
      matt(look.lip, 0.38),
      w * 0.3,
      (x) => middle + depth * (x / 0.02) ** 2,
    );
    this.mouth.group.position.y = mouthY;
    head.add(this.mouth.group);
    this.mouth.shape(0, 0);
    head.traverse((part) => (part.userData.person = id));
  }

  hang(thing: Object3D, length: number) {
    this.swings.push({ thing, angle: 0, speed: 0, length });
  }

  private readonly to = new Vector3();
  act(t: number, dt: number, { mood, mouth, speaking, look, lean }: Acting) {
    const { now, seed, head } = this;
    const [left, right, lift] = BROWS[mood];
    const uneasy = mood === "fear" || mood === "sad";

    // Eyes lead, the head follows. People glance away now and then.
    if (t > this.glance) {
      this.glance = t + 1.8 + ((Math.sin(t * 91 + seed) + 1) / 2) * 3.5;
      this.away.x = Math.sin(t * 37 + seed) * (uneasy ? 0.5 : 0.22);
      this.away.y = uneasy ? -0.22 : Math.sin(t * 53 + seed) * 0.08;
      this.away.until = t + (uneasy ? 0.9 : 0.45);
    }
    const glancing = t < this.away.until && !speaking;
    this.body.updateWorldMatrix(true, false);
    this.to.copy(look);
    this.body.worldToLocal(this.to);
    this.to.sub(head.position).y -= 0.12;
    const yaw = Math.atan2(this.to.x, Math.max(0.2, this.to.z));
    const pitch = Math.atan2(this.to.y, Math.hypot(this.to.x, this.to.z));
    const turn = Math.max(-0.85, Math.min(0.85, yaw * 0.78));
    const talk = speaking ? 1 : 0;
    now.yaw = ease(
      now.yaw,
      turn +
        Math.sin(t * 0.7 + seed) * 0.03 +
        talk * Math.sin(t * 2.3 + seed) * 0.045,
      4.2,
      dt,
    );
    now.pitch = ease(
      now.pitch,
      -pitch * 0.55 +
        (uneasy ? 0.1 : 0) +
        talk * (Math.sin(t * 3.7) * 0.035 - mouth * 0.05),
      5,
      dt,
    );
    now.roll = ease(
      now.roll,
      (mood === "confused" ? 0.13 : 0) +
        (mood === "happy" ? -0.05 : 0) +
        talk * Math.sin(t * 1.9 + seed) * 0.03 +
        lean * 0.12,
      4,
      dt,
    );
    head.rotation.set(now.pitch, now.yaw, now.roll);
    now.eyeX = ease(
      now.eyeX,
      Math.max(-0.5, Math.min(0.5, yaw - now.yaw)) +
        (glancing ? this.away.x : 0),
      22,
      dt,
    );
    now.eyeY = ease(
      now.eyeY,
      Math.max(-0.3, Math.min(0.3, pitch + now.pitch)) +
        (glancing ? this.away.y : 0),
      22,
      dt,
    );
    for (const eye of this.eyes) eye.rotation.set(-now.eyeY, now.eyeX, 0);

    // Lids and brows
    if (t > this.blink + 0.16)
      this.blink = t + 1.6 + ((Math.sin(t * 71 + seed) + 1) / 2) * 3.4;
    const shut =
      t > this.blink ? Math.sin(((t - this.blink) / 0.16) * Math.PI) : 0;
    now.lid = ease(now.lid, LIDS[mood] ?? 0.05, 7, dt);
    const droop = Math.max(shut, 0.18 + now.lid * 0.9 - now.eyeY * 0.4);
    for (const [upper, lower] of this.lids) {
      upper.rotation.x = -0.74 + droop * 1.02;
      lower.rotation.x = 0.62 - (mood === "happy" ? 0.16 : 0) - shut * 0.3;
    }
    now.lift = ease(now.lift, -lift * 0.0009 + mouth * talk * 0.0025, 8, dt);
    now.left = ease(now.left, left, 8, dt);
    now.right = ease(now.right, right, 8, dt);
    const base = this.look.brow[0] + this.look.head[1] * 0.92;
    for (const [n, brow] of this.brows.entries()) {
      brow.position.y = base + now.lift;
      brow.rotation.z = ((n ? now.right : -now.left) * Math.PI) / 180;
    }

    // Mouth
    const smile =
      mood === "happy" || mood === "lust"
        ? 1
        : uneasy
          ? -0.75
          : mood === "angry" || mood === "shout"
            ? -0.45
            : 0.08;
    now.smile = ease(now.smile, smile, 7, dt);
    now.open = ease(now.open, speaking ? 0.06 + mouth * 0.95 : 0, 26, dt);
    this.mouth.shape(now.open, now.smile);

    // Breath, and the push of the train
    now.lean = ease(now.lean, lean, 5, dt);
    this.body.rotation.set(
      (speaking ? 0.045 : 0) + Math.sin(t * 1.1 + seed) * 0.006,
      0,
      now.lean * 0.32 + Math.sin(t * 2.1 + seed) * 0.004,
    );
    const breath = Math.sin(t * (uneasy ? 2.5 : 1.5) + seed) * 0.006;
    this.body.scale.set(1 + breath * 0.5, 1 + breath * 0.4, 1 + breath * 1.6);
    for (const swing of this.swings) {
      const pull = lean * 26 + Math.sin(t * 4.3 + seed) * 0.5 - now.yaw * 0.8;
      swing.speed +=
        ((-9.8 / swing.length) * Math.sin(swing.angle) * 0.25 +
          pull -
          swing.speed * 2.2) *
        dt;
      swing.angle = Math.max(
        -0.7,
        Math.min(0.7, swing.angle + swing.speed * dt),
      );
      swing.thing.rotation.z = swing.angle;
    }
  }
}

/** A hand at rest, palm down, fingers forward. */
function hand(
  parent: Group,
  flesh: Material,
  at: Vector3,
  turn: number,
  tilt = 0.25,
  side = 1,
) {
  const group = new Group();
  put(group, ball(0.034, 0.016, 0.042), flesh);
  for (let n = 0; n < 4; n++) {
    const x = (n - 1.5) * 0.0165;
    const long = [0.05, 0.058, 0.055, 0.042][n];
    put(
      group,
      limb(
        [
          v(x, 0.003, 0.026),
          v(x * 1.08, 0.004, 0.026 + long * 0.6),
          v(x * 1.1, -0.014, 0.03 + long),
        ],
        [0.0088, 0.0082, 0.0068],
        { along: 8, around: 8 },
      ),
      flesh,
    );
  }
  put(
    group,
    limb(
      [
        v(side * 0.026, 0, -0.005),
        v(side * 0.043, -0.002, 0.02),
        v(side * 0.04, -0.008, 0.045),
      ],
      [0.011, 0.0095, 0.0075],
      { along: 8, around: 8 },
    ),
    flesh,
  );
  bake(group);
  group.position.copy(at);
  group.rotation.set(tilt, turn, 0);
  parent.add(group);
  return group;
}

const button = (
  parent: Object3D,
  on: Mesh,
  x: number,
  y: number,
  material: Material,
  r = 0.008,
) => {
  const disc = stick(new Mesh(ball(r, r, r * 0.45, 10), material), on, x, y);
  parent.add(disc);
};

function seatedLegs(
  root: Group,
  material: Material,
  shoe: Material,
  spread = 0.1,
  thick = 0.078,
) {
  for (const side of [-1, 1]) {
    put(
      root,
      limb(
        [
          v(side * 0.09, 0.05, 0),
          v(side * spread, 0.055, 0.24),
          v(side * (spread + 0.01), 0.03, 0.43),
          v(side * (spread + 0.01), -0.15, 0.46),
          v(side * (spread + 0.01), -0.4, 0.43),
        ],
        [thick * 1.15, thick, thick * 0.86, thick * 0.72, thick * 0.66],
        { along: 26, around: 16 },
      ),
      material,
    );
    put(root, ball(0.045, 0.035, 0.11), shoe, [
      side * (spread + 0.01),
      -0.43,
      0.49,
    ]);
  }
}

function makeRao() {
  const rao = new Person(
    "rao",
    {
      skin: "#8f5836",
      lip: "#6e3526",
      iris: "#3a1d0e",
      head: [0.093, 0.122, 0.106],
      jaw: 0.2,
      nose: 1.25,
      brow: [0.047, 0.0068],
      eye: 0.0185,
    },
    0.53,
    1,
  );
  const { body, head, root, face } = rao;
  const khaki = cloth("#9a7b48");
  const trousers = cloth("#85693c");
  const red = cloth("#7a1d16", 8);
  const brass = metal("#d9a441", 0.26);
  const leather = matt("#3a1c10", 0.36);
  const black = matt("#0e0d0f", 0.16);
  const flesh = face.material as Material;

  const torso = put(
    body,
    loft(
      [
        [-0.04, 0.185, 0.145],
        [0.06, 0.192, 0.155, 0.012],
        [0.18, 0.198, 0.158, 0.016],
        [0.31, 0.205, 0.146, 0.008],
        [0.41, 0.198, 0.118],
        [0.465, 0.13, 0.085],
        [0.51, 0.066, 0.062],
      ],
      40,
      1.18,
    ),
    khaki,
  );
  put(
    body,
    loft(
      [
        [0.035, 0.199, 0.165, 0.011],
        [0.055, 0.203, 0.169, 0.012],
        [0.078, 0.201, 0.167, 0.013],
      ],
      40,
      1.18,
    ),
    leather,
  );
  const buckle = stick(
    new Mesh(new BoxGeometry(0.052, 0.036, 0.008), brass),
    torso,
    0,
    0.056,
  );
  buckle.position.z += 0.013;
  body.add(buckle);
  for (const side of [-1, 1]) {
    put(
      body,
      limb(
        [
          v(side * 0.155, 0.43, -0.005),
          v(side * 0.262, 0.33, 0.005),
          v(side * 0.288, 0.19, 0.035),
          v(side * 0.265, 0.135, 0.14),
          v(side * 0.17, 0.158, 0.315),
        ],
        [0.062, 0.063, 0.055, 0.047, 0.036],
        { along: 34, around: 18 },
      ),
      khaki,
    );
    put(
      body,
      limb(
        [v(side * 0.185, 0.156, 0.29), v(side * 0.15, 0.158, 0.345)],
        [0.026, 0.024],
        { along: 6 },
      ),
      flesh,
    );
    hand(body, flesh, v(side * 0.143, 0.156, 0.365), side * -0.28, 0.2, -side);
    // Shoulder strap, with two stars
    const strap = put(
      body,
      new BoxGeometry(0.11, 0.009, 0.046),
      red,
      [side * 0.14, 0.476, 0.004],
      [0, 0, side * -0.43],
    );
    for (const x of [-0.02, 0.018])
      strap.add(
        new Mesh(ball(0.008, 0.005, 0.008, 5).translate(x, 0.006, 0), brass),
      );
    // Chest pocket
    const pocket = stick(
      new Mesh(new BoxGeometry(0.08, 0.085, 0.007), khaki),
      torso,
      side * 0.088,
      0.29,
    );
    pocket.add(
      new Mesh(
        new BoxGeometry(0.084, 0.026, 0.012).translate(0, 0.036, 0.001),
        khaki,
      ),
    );
    pocket.add(
      new Mesh(
        ball(0.0055, 0.0055, 0.003, 8).translate(0, 0.027, 0.008),
        brass,
      ),
    );
    pocket.rotation.z = 0;
    body.add(pocket);
    // Collar
    put(
      body,
      limb(
        [
          v(side * 0.062, 0.51, -0.01),
          v(side * 0.056, 0.502, 0.048),
          v(side * 0.03, 0.462, 0.092),
        ],
        [0.014, 0.02, 0.013],
        { flat: 0.35 },
      ),
      khaki,
    );
  }
  for (const y of [0.42, 0.35, 0.28, 0.2, 0.13])
    button(body, torso, 0, y, brass);
  const plate = stick(
    new Mesh(new BoxGeometry(0.066, 0.017, 0.006), black),
    torso,
    0.09,
    0.355,
  );
  body.add(plate);
  // Whistle cord
  put(
    body,
    limb(
      [v(-0.19, 0.465, 0.03), v(-0.16, 0.36, 0.15), v(-0.1, 0.315, 0.172)],
      [0.0055, 0.0055, 0.0055],
      { around: 6 },
    ),
    red,
  );
  seatedLegs(root, trousers, leather, 0.13, 0.086);

  // Cap: a red band under a wide khaki crown, and a shiny peak
  const cap = new Group();
  put(
    cap,
    loft(
      [
        [0, 0.097, 0.112],
        [0.02, 0.0985, 0.114],
        [0.042, 0.101, 0.116],
      ],
      40,
    ),
    matt("#6d1812", 0.6),
  );
  put(
    cap,
    loft(
      [
        [0.04, 0.101, 0.116],
        [0.062, 0.128, 0.143, 0.004],
        [0.088, 0.137, 0.152, 0.01],
        [0.112, 0.112, 0.128, 0.014],
        [0.124, 0.05, 0.06, 0.016],
        [0.125, 0, 0, 0.016],
      ],
      44,
    ),
    khaki,
  );
  put(
    cap,
    grid(28, 6, (u, w) => {
      const turn = (u - 0.5) * 2.35;
      const out = w * 0.062 * Math.cos(turn * 0.72);
      return v(
        Math.sin(turn) * (0.099 + out * 0.55),
        0.004 - out * 0.52,
        Math.cos(turn) * (0.114 + out),
      );
    }),
    matt("#0b0a0c", 0.12, { side: DoubleSide }),
  );
  put(
    cap,
    new TorusGeometry(0.0175, 0.0045, 8, 20),
    brass,
    [0, 0.04, 0.123],
    [-0.12, 0, 0],
  );
  put(
    cap,
    ball(0.012, 0.012, 0.006, 12),
    matt("#8d1a12", 0.3),
    [0, 0.04, 0.123],
  );
  put(
    cap,
    limb(
      [v(-0.09, 0.006, 0.07), v(0, 0.004, 0.121), v(0.09, 0.006, 0.07)],
      [0.004, 0.004, 0.004],
      { around: 6 },
    ),
    brass,
  );
  bake(cap);
  cap.position.set(0, 0.166, 0.008);
  cap.rotation.x = -0.05;
  head.add(cap);
  // Grey at the temples, and the moustache
  const grey = matt("#4b4440", 0.6);
  for (const side of [-1, 1]) {
    put(head, ball(0.012, 0.036, 0.034), grey, [side * 0.087, 0.139, 0.008]);
    const spot = (x: number, y: number, out: number) => {
      const at = stick(new Object3D(), face, side * x, y).position;
      return at.setZ(at.z + out);
    };
    put(
      head,
      limb(
        [
          spot(0.001, 0.0735, 0.0085),
          spot(0.024, 0.069, 0.0095),
          spot(0.05, 0.0655, 0.008),
          spot(0.064, 0.077, 0.009),
          spot(0.0665, 0.09, 0.012),
        ],
        [0.0085, 0.0118, 0.0088, 0.0048, 0.0016],
        { along: 26, around: 12, flat: 0.72 },
      ),
      HAIR,
    );
  }
  put(
    head,
    loft([
      [0.05, 0.03, 0.03, -0.075],
      [0.1, 0.082, 0.05, -0.062],
      [0.16, 0.094, 0.07, -0.045],
    ]),
    HAIR,
  );
  return rao;
}

function makeMeera() {
  const meera = new Person(
    "meera",
    {
      skin: "#b5774c",
      lip: "#93362c",
      iris: "#4a2410",
      head: [0.083, 0.112, 0.099],
      jaw: 0.34,
      nose: 0.9,
      brow: [0.042, 0.0036],
      eye: 0.0205,
      lashes: true,
    },
    0.485,
    4,
  );
  const { body, head, root, face } = meera;
  const teal = cloth("#0f5a52", 10);
  const gold = metal("#e0ac45", 0.24);
  const scarf = matt("#d38b17", 0.82, {
    side: DoubleSide,
    bumpMap: weave(22),
    bumpScale: 0.22,
  });
  const flesh = face.material as Material;

  const torso = put(
    body,
    loft(
      [
        [-0.04, 0.165, 0.13],
        [0.07, 0.146, 0.122, 0.008],
        [0.18, 0.142, 0.122, 0.016],
        [0.285, 0.158, 0.13, 0.022],
        [0.375, 0.156, 0.1, 0.004],
        [0.425, 0.1, 0.072],
        [0.47, 0.05, 0.052],
      ],
      40,
      1.1,
    ),
    teal,
  );
  put(
    body,
    limb(
      [
        v(-0.055, 0.45, 0.045),
        v(-0.022, 0.4, 0.108),
        v(0, 0.368, 0.128),
        v(0.022, 0.4, 0.108),
        v(0.055, 0.45, 0.045),
      ],
      [0.0045, 0.0045, 0.0045, 0.0045, 0.0045],
      { around: 6 },
    ),
    gold,
  );
  for (const side of [-1, 1]) {
    put(
      body,
      limb(
        [
          v(side * 0.118, 0.388, 0),
          v(side * 0.2, 0.285, 0.008),
          v(side * 0.217, 0.165, 0.035),
          v(side * 0.185, 0.11, 0.14),
          v(side * 0.07, 0.118, 0.245),
        ],
        [0.049, 0.047, 0.041, 0.034, 0.0235],
        { along: 32, around: 16 },
      ),
      teal,
    );
    for (const [n, tint] of [gold, matt("#a02018", 0.25), gold].entries())
      put(
        body,
        new TorusGeometry(0.0245, 0.0028, 8, 22),
        tint,
        [side * (0.092 - n * 0.011), 0.109 + n * 0.0015, 0.224 + n * 0.0075],
        [0, side * -0.95, 0],
      );
    hand(
      body,
      flesh,
      v(side * 0.03, 0.128 - (side > 0 ? 0 : 0.018), 0.275),
      side * -0.95,
      0.12,
      -side,
    );
  }
  // Little gold flowers on the kurta
  for (const [x, y] of [
    [-0.05, 0.3],
    [0.05, 0.3],
    [0, 0.25],
    [-0.055, 0.19],
    [0.055, 0.19],
  ])
    button(body, torso, x, y, gold, 0.0055);
  seatedLegs(root, cloth("#0c4a45", 10), matt("#7a3a1c", 0.5), 0.075, 0.074);

  // Hair with a middle parting, under the dupatta
  for (const side of [-1, 1]) {
    put(
      head,
      grid(14, 12, (u, w) => {
        const turn = side * (0.02 + u * 1.75);
        const down = 0.12 + w * (1.28 + u * 0.55);
        return v(
          Math.sin(turn) * Math.sin(down) * 0.0885,
          0.106 + Math.cos(down) * 0.118,
          0.012 +
            Math.cos(turn) * Math.sin(down) * 0.1045 -
            0.006 -
            w * (1 - u) * 0.012,
        );
      }),
      matt("#17100d", 0.36, { side: DoubleSide }),
    );
  }
  put(
    head,
    ball(0.0046, 0.0046, 0.002, 12),
    matt("#b3150f", 0.35),
    stick(new Object3D(), face, 0, 0.147).position.toArray(),
  );
  put(head, ball(0.0024, 0.0024, 0.002, 8), gold, [
    0.0125,
    0.0875,
    stick(new Object3D(), face, 0.012, 0.0875).position.z + 0.004,
  ]);
  for (const side of [-1, 1]) {
    const drop = new Group();
    put(drop, new TorusGeometry(0.006, 0.0013, 6, 16), gold, [0, -0.005, 0]);
    put(
      drop,
      new CylinderGeometry(0.003, 0.0105, 0.013, 16),
      gold,
      [0, -0.018, 0],
    );
    for (let n = 0; n < 6; n++)
      put(drop, ball(0.0018, 0.0018, 0.0018, 6), gold, [
        Math.cos(n) * 0.0088,
        -0.0268,
        Math.sin(n) * 0.0088,
      ]);
    bake(drop);
    drop.position.set(side * 0.0865, 0.077, 0.02);
    head.add(drop);
    meera.hang(drop, 0.05);
  }

  // The dupatta: over the head, down both sides and across the chest
  const arch = (side: number) => side; // Keeps the curves below readable.
  const curve = (points: [number, number, number][], u: number) => {
    const mirror = u < 0.5 ? -1 : 1;
    const t = Math.abs(u - 0.5) * 2 * (points.length - 1);
    const n = Math.min(Math.floor(t), points.length - 2);
    const mix = t - n;
    const p = (k: number) =>
      points[Math.max(0, Math.min(points.length - 1, k))];
    const spline = (axis: number) => {
      const [a, b, c, d] = [
        axis === 0 && n === 0 ? -p(1)[0] : p(n - 1)[axis],
        p(n)[axis],
        p(n + 1)[axis],
        p(n + 2)[axis],
      ];
      return (
        0.5 *
        (2 * b +
          (c - a) * mix +
          (2 * a - 5 * b + 4 * c - d) * mix ** 2 +
          (3 * b - a - 3 * c + d) * mix ** 3)
      );
    };
    return v(arch(mirror) * spline(0), spline(1), spline(2));
  };
  const rows: [number, number, number][][] = [
    [
      [0, 0.236, 0.062],
      [0.066, 0.212, 0.064],
      [0.102, 0.142, 0.056],
      [0.1, 0.05, 0.06],
      [0.105, -0.035, 0.088],
    ],
    [
      [0, 0.246, 0.02],
      [0.078, 0.22, 0.02],
      [0.116, 0.14, 0.012],
      [0.114, 0.04, 0.018],
      [0.145, -0.055, 0.052],
    ],
    [
      [0, 0.228, -0.056],
      [0.072, 0.2, -0.06],
      [0.106, 0.126, -0.066],
      [0.108, 0.03, -0.054],
      [0.178, -0.07, -0.012],
    ],
    [
      [0, 0.16, -0.112],
      [0.05, 0.142, -0.112],
      [0.078, 0.09, -0.108],
      [0.092, 0.01, -0.1],
      [0.17, -0.09, -0.07],
    ],
    [
      [0, 0.04, -0.13],
      [0.036, 0.034, -0.13],
      [0.062, 0.01, -0.128],
      [0.086, -0.04, -0.12],
      [0.14, -0.13, -0.115],
    ],
  ];
  put(
    head,
    grid(56, 24, (u, w) => {
      const at = w * (rows.length - 1);
      const n = Math.min(Math.floor(at), rows.length - 2);
      const [a, b, c, d] = [
        Math.max(0, n - 1),
        n,
        n + 1,
        Math.min(rows.length - 1, n + 2),
      ].map((k) => curve(rows[k], u));
      const m = at - n;
      const p = b
        .clone()
        .multiplyScalar(2)
        .add(c.clone().sub(a).multiplyScalar(m))
        .add(
          a
            .clone()
            .multiplyScalar(2)
            .addScaledVector(b, -5)
            .addScaledVector(c, 4)
            .sub(d)
            .multiplyScalar(m * m),
        )
        .add(
          b
            .clone()
            .multiplyScalar(3)
            .sub(a)
            .addScaledVector(c, -3)
            .add(d)
            .multiplyScalar(m ** 3),
        )
        .multiplyScalar(0.5);
      const low = Math.abs(u - 0.5) * 2;
      const fold = Math.sin(w * 15 + low * 5) * 0.0035 * low;
      return p.add(v(Math.sign(u - 0.5) * fold, 0, fold));
    }),
    scarf,
  );
  // Its border
  put(
    head,
    limb(
      Array.from({ length: 21 }, (_, n) => curve(rows[0], n / 20)),
      [0.0036, 0.0036],
      { along: 80, around: 6 },
    ),
    gold,
  );
  for (const side of [-1, 1])
    put(
      body,
      grid(12, 26, (u, w) => {
        const drop = w * 0.42;
        const out = side < 0 ? u : 1 - u; // The outside faces the light.
        const x = side * (0.075 + out * 0.095 + w * 0.012);
        const chest = Math.sqrt(Math.max(0, 1 - (x / 0.2) ** 2)) * 0.163;
        const fall = Math.min(1, w / 0.34); // From the neck onto the chest
        const on = 0.072 + (chest - 0.072) * Math.sin((fall * Math.PI) / 2);
        return v(
          x * (0.86 + 0.14 * fall),
          0.482 - drop - out * 0.034,
          on + Math.sin(out * 15 + w * 2) * 0.0055,
        );
      }),
      scarf,
    );
  return meera;
}

function makeChotu() {
  const chotu = new Person(
    "chotu",
    {
      skin: "#74432a",
      lip: "#5d2b20",
      iris: "#2c150a",
      head: [0.09, 0.115, 0.102],
      jaw: 0.27,
      nose: 1,
      brow: [0.045, 0.0046],
      eye: 0.0215,
    },
    0.485,
    8,
  );
  const { body, head, root, face } = chotu;
  const shirt = matt("#ffffff", 0.9, {
    map: checks("#e6ead8", "#2f7a55", "#2f7a55", 7, 6),
    bumpMap: weave(16),
    bumpScale: 0.22,
  });
  const gamcha = matt("#ffffff", 0.92, {
    map: checks("#f3e6d6", "#c22c1c", "#c22c1c", 14, 3),
    side: DoubleSide,
    bumpMap: weave(18),
    bumpScale: 0.22,
  });
  const flesh = face.material as Material;
  const torso = put(
    body,
    loft(
      [
        [-0.09, 0.15, 0.112],
        [0.04, 0.146, 0.112, 0.004],
        [0.18, 0.152, 0.115, 0.01],
        [0.31, 0.162, 0.108, 0.006],
        [0.39, 0.15, 0.088],
        [0.435, 0.09, 0.066],
        [0.47, 0.05, 0.05],
      ],
      40,
      1.12,
    ),
    shirt,
  );
  for (const y of [0.33, 0.25, 0.17, 0.09, 0.01])
    button(body, torso, 0, y, matt("#f7f0e0", 0.3), 0.0062);
  // One arm down, the other holds the kettle
  put(
    body,
    limb(
      [v(-0.135, 0.395, 0), v(-0.195, 0.29, 0), v(-0.2, 0.17, 0.02)],
      [0.05, 0.05, 0.047],
      { around: 14 },
    ),
    shirt,
  );
  put(
    body,
    limb(
      [v(-0.197, 0.27, 0.004), v(-0.205, 0.1, 0.035), v(-0.183, -0.065, 0.118)],
      [0.036, 0.034, 0.022],
      { around: 12 },
    ),
    flesh,
  );
  hand(body, flesh, v(-0.18, -0.085, 0.13), 0.1, 1.05, 1);
  put(
    body,
    limb(
      [v(0.135, 0.395, 0), v(0.2, 0.3, 0.02), v(0.215, 0.19, 0.06)],
      [0.05, 0.05, 0.047],
      { around: 14 },
    ),
    shirt,
  );
  put(
    body,
    limb(
      [v(0.208, 0.27, 0.03), v(0.222, 0.14, 0.12), v(0.158, 0.178, 0.275)],
      [0.036, 0.034, 0.022],
      { around: 12 },
    ),
    flesh,
  );
  hand(body, flesh, v(0.152, 0.185, 0.29), -0.5, 0.75, -1);

  // Gamcha: a soft roll around the neck, and one end in front
  put(
    body,
    limb(
      [
        v(-0.055, 0.45, -0.07),
        v(-0.108, 0.435, 0.005),
        v(-0.072, 0.405, 0.082),
        v(0, 0.375, 0.112),
        v(0.072, 0.405, 0.082),
        v(0.108, 0.435, 0.005),
        v(0.055, 0.45, -0.07),
      ],
      [0.024, 0.03, 0.031, 0.033, 0.031, 0.03, 0.024],
      { along: 44, around: 16, flat: 0.8 },
    ),
    gamcha,
  );
  put(
    body,
    grid(10, 18, (u, w) =>
      v(
        -0.012 + (0.5 - u) * (0.075 + w * 0.02),
        0.385 - w * 0.25,
        0.128 + Math.sin(u * 11) * 0.006 - w * 0.004,
      ),
    ),
    gamcha,
  );

  // Trousers and chappals
  const cotton = cloth("#40382f", 9);
  for (const side of [-1, 1]) {
    put(
      root,
      limb(
        [
          v(side * 0.072, -0.03, 0),
          v(side * 0.085, -0.36, 0.012),
          v(side * 0.085, -0.74, 0),
        ],
        [0.085, 0.068, 0.056],
        { around: 16 },
      ),
      cotton,
    );
    put(root, ball(0.04, 0.025, 0.1), flesh, [side * 0.09, -0.78, 0.045]);
  }

  // Hair: thick, short at the sides, with a quiff in front
  put(
    head,
    grid(64, 22, (u, w) => {
      const turn = -u * Math.PI * 2;
      const side = Math.cos(turn); // 1 is the front.
      const front = Math.max(0, side);
      const down = w * (1.62 - 0.5 * front ** 2 + 0.42 * Math.max(0, -side));
      const quiff = Math.exp(-(((down - 0.72) / 0.42) ** 2)) * front ** 1.5;
      const locks =
        Math.sin(turn * 17 + down * 3.2) * 0.012 * Math.min(1, w * 4);
      const puff = 1.075 + quiff * 0.26 + locks - w ** 12 * 0.025;
      return v(
        Math.sin(turn) * Math.sin(down) * 0.0925 * puff + quiff * 0.012,
        0.106 + Math.cos(down) * 0.124 * puff,
        0.008 + Math.cos(turn) * Math.sin(down) * 0.105 * puff,
      );
    }),
    HAIR,
  );
  return chotu;
}

const MAKE: Record<Character, () => Person> = {
  rao: makeRao,
  meera: makeMeera,
  chotu: makeChotu,
};

export function makePerson(id: Character) {
  const person = MAKE[id]();
  bake(person.root);
  bake(person.body);
  bake(person.head);
  person.root.traverse((part) => {
    part.userData.tap = id;
    if (part instanceof Mesh && part.material instanceof MeshStandardMaterial)
      part.receiveShadow = true;
  });
  return person;
}
