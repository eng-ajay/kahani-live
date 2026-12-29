/** The coach itself: walls, benches, lamps, and all that hangs and shines. */
import {
  BackSide,
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  FrontSide,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Path,
  PlaneGeometry,
  SRGBColorSpace,
  Scene,
  Shape,
  type Side,
  TorusGeometry,
} from "three";
import type { Clue } from "@/lib/story";
import { canvas, cloth, matt, metal, wood, worn } from "./paint";
import { bake, limb, put, v } from "./shapes";

export const WALL = -1.62;
const LONG = 7.6;
const TALL = 2.42;
const WINDOWS = [-3, -1.5, 0, 1.5, 3];

/** Something that hangs and swings on its own. */
export type Swing = {
  thing: Object3D;
  length: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
};

/** Rounded corners for a hole or a plate. */
function rounded(
  path: Shape | Path,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
}

export class Room {
  readonly swings: Swing[] = [];
  readonly fan = new Group();
  readonly tubes: MeshBasicMaterial;
  readonly clues: Record<Clue, Object3D>;
  readonly bag = new Group();

  constructor(scene: Scene, props: Map<string, Mesh>) {
    const still = new Group();
    scene.add(still);
    const rough = worn(1, 1);
    const paint = matt("#47615a", 0.55, {
      roughnessMap: rough,
      bumpMap: rough,
      bumpScale: 0.6,
      metalness: 0.15,
    });
    const steel = metal("#c3ccca", 0.26);
    const dark = matt("#26332f", 0.6);

    // The wall with its windows
    const wall = new Shape();
    wall.moveTo(-LONG / 2, 0);
    wall.lineTo(LONG / 2, 0);
    wall.lineTo(LONG / 2, TALL);
    wall.lineTo(-LONG / 2, TALL);
    for (const x of WINDOWS) {
      const hole = new Path();
      rounded(hole, x - 0.61, 0.96, 1.22, 0.82, 0.1);
      wall.holes.push(hole);
    }
    put(
      still,
      new ExtrudeGeometry(wall, {
        depth: 0.07,
        bevelEnabled: true,
        bevelSize: 0.012,
        bevelThickness: 0.012,
        bevelSegments: 2,
        curveSegments: 6,
      }),
      paint,
      [0, 0, WALL - 0.07],
    );
    for (const x of WINDOWS) {
      const frame = new Shape();
      rounded(frame, x - 0.655, 0.915, 1.31, 0.91, 0.13);
      const hole = new Path();
      rounded(hole, x - 0.6, 0.97, 1.2, 0.8, 0.09);
      frame.holes.push(hole);
      put(
        still,
        new ExtrudeGeometry(frame, {
          depth: 0.02,
          bevelEnabled: true,
          bevelSize: 0.006,
          bevelThickness: 0.006,
          bevelSegments: 2,
          curveSegments: 6,
        }),
        steel,
        [0, 0, WALL],
      );
      for (const y of [1.13, 1.29, 1.45, 1.61])
        put(
          still,
          new CylinderGeometry(0.0085, 0.0085, 1.22, 10),
          steel,
          [x, y, WALL - 0.03],
          [0, 0, Math.PI / 2],
        );
      for (const side of [-1, 1])
        for (const y of [0.94, 1.8])
          put(
            still,
            new CylinderGeometry(0.009, 0.009, 0.01, 10),
            steel,
            [x + side * 0.6, y, WALL + 0.027],
            [Math.PI / 2, 0, 0],
          );
    }
    // Panel seams with rivets
    for (const x of [-2.25, -0.75, 0.75, 2.25]) {
      put(still, new BoxGeometry(0.05, TALL, 0.012), paint, [
        x,
        TALL / 2,
        WALL + 0.014,
      ]);
      for (let y = 0.3; y < TALL; y += 0.24)
        put(
          still,
          new CylinderGeometry(0.007, 0.009, 0.008, 8),
          steel,
          [x, y, WALL + 0.024],
          [Math.PI / 2, 0, 0],
        );
    }

    // Floor, ceiling and the two ends
    const ribs = canvas(64, 64, (c) => {
      c.fillStyle = "#777";
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = "#ddd";
      for (const [x, y] of [
        [16, 16],
        [48, 48],
      ]) {
        c.beginPath();
        c.arc(x, y, 9, 0, 7);
        c.fill();
      }
    });
    ribs.repeat.set(46, 22);
    const floorWear = worn(4, 2);
    put(
      still,
      new PlaneGeometry(LONG, 4),
      matt("#1d2624", 0.42, {
        bumpMap: ribs,
        bumpScale: 1.2,
        roughnessMap: floorWear,
        metalness: 0.25,
      }),
      [0, 0, 0.35],
      [-Math.PI / 2, 0, 0],
    );
    put(
      still,
      new PlaneGeometry(LONG, 4),
      matt("#8b9a8e", 0.7),
      [0, TALL, 0.35],
      [Math.PI / 2, 0, 0],
    );
    for (const side of [-1, 1]) {
      put(still, new BoxGeometry(0.06, TALL, 1.25), paint, [
        (side * LONG) / 2,
        TALL / 2,
        -1,
      ]);
      put(still, new BoxGeometry(0.06, TALL, 1.5), paint, [
        (side * LONG) / 2,
        TALL / 2,
        1.55,
      ]);
      put(still, new BoxGeometry(0.02, TALL, 1.3), dark, [
        side * (LONG / 2 + 0.2),
        TALL / 2,
        0.2,
      ]);
    }

    // A bench of varnished slats
    const grain = wood();
    grain.repeat.set(3, 1);
    grain.colorSpace = SRGBColorSpace;
    const plank = matt("#ffffff", 0.36, {
      map: grain,
      bumpMap: grain,
      bumpScale: 0.35,
    });
    const slat = new BoxGeometry(LONG - 0.1, 0.028, 0.082);
    for (let n = 0; n < 5; n++)
      put(still, slat, plank, [n * 0.013, 0.415, -1.42 + n * 0.094]);
    for (let n = 0; n < 4; n++)
      put(
        still,
        slat,
        plank,
        [n * 0.02, 0.53 + n * 0.094, -1.5 - n * 0.014],
        [Math.PI / 2 - 0.14, 0, 0],
      );
    put(
      still,
      new CylinderGeometry(0.018, 0.018, LONG - 0.1, 12),
      steel,
      [0, 0.4, -0.995],
      [0, 0, Math.PI / 2],
    );
    for (let x = -3; x <= 3; x += 1.5)
      put(still, new BoxGeometry(0.05, 0.4, 0.44), dark, [x, 0.2, -1.25]);

    // Luggage rack
    for (const z of [-1.5, -1.38, -1.26, -1.14])
      put(
        still,
        new CylinderGeometry(0.011, 0.011, LONG, 10),
        steel,
        [0, 1.93, z],
        [0, 0, Math.PI / 2],
      );
    for (const x of [-2.25, -0.75, 0.75, 2.25])
      put(
        still,
        limb(
          [
            v(x, 1.8, WALL),
            v(x, 1.87, -1.4),
            v(x, 1.94, -1.12),
            v(x, 1.99, -1.1),
          ],
          [0.013, 0.013, 0.013],
          { around: 8 },
        ),
        steel,
      );

    // Rails, straps and a pole
    put(
      still,
      new CylinderGeometry(0.0135, 0.0135, LONG, 12),
      steel,
      [0, 2.12, -0.42],
      [0, 0, Math.PI / 2],
    );
    put(still, new CylinderGeometry(0.017, 0.017, TALL, 16), steel, [
      1.62,
      TALL / 2,
      -0.62,
    ]);
    const leather = matt("#5a3620", 0.55);
    const ivory = matt("#e9dfc4", 0.3);
    for (const x of [-2.1, -1.32, -0.42, 0.5, 1.28, 2.1]) {
      const strap = new Group();
      put(strap, new BoxGeometry(0.024, 0.2, 0.005), leather, [0, -0.1, 0]);
      put(
        strap,
        new TorusGeometry(0.02, 0.004, 8, 18),
        leather,
        [0, 0, 0],
        [0, Math.PI / 2, 0],
      );
      const grip = new TorusGeometry(0.058, 0.0085, 10, 3);
      put(strap, grip.rotateZ(Math.PI / 2), ivory, [0, -0.245, 0]);
      bake(strap);
      strap.position.set(x, 2.12, -0.42);
      strap.traverse((part) => (part.userData.tap = "strap"));
      scene.add(strap);
      this.hang(strap, 0.32);
    }

    // Tube lamps
    this.tubes = new MeshBasicMaterial({ color: "#fff2d2" });
    for (const x of [-1.9, 0.1, 2.1]) {
      put(still, new BoxGeometry(1.1, 0.035, 0.15), matt("#b9c2b6", 0.5), [
        x,
        TALL - 0.02,
        -0.75,
      ]);
      const tube = put(
        still,
        new CylinderGeometry(0.018, 0.018, 1, 12),
        this.tubes,
        [x, TALL - 0.06, -0.75],
        [0, 0, Math.PI / 2],
      );
      tube.userData.tap = "lamp";
      tube.userData.live = true;
      tube.castShadow = false;
    }

    const take = (name: string, into: Object3D, x = 0, y = 0, z = 0) => {
      const part = props.get(name);
      if (!part) return;
      const copy = part.clone();
      copy.position.set(x, y, z);
      copy.castShadow = copy.receiveShadow = true;
      into.add(copy);
    };

    // Fan
    const fan = new Group();
    take("fan_blades", this.fan);
    take("fan_hub", this.fan);
    fan.add(this.fan);
    for (const [r, y] of [
      [0.21, -0.04],
      [0.14, -0.058],
      [0.075, -0.064],
    ])
      put(
        fan,
        new TorusGeometry(r, 0.0035, 5, 34),
        steel,
        [0, y, 0],
        [Math.PI / 2, 0, 0],
      );
    for (let n = 0; n < 6; n++)
      put(
        fan,
        new BoxGeometry(0.21, 0.004, 0.004),
        steel,
        [
          Math.cos((n * Math.PI) / 3) * 0.105,
          -0.055,
          Math.sin((n * Math.PI) / 3) * 0.105,
        ],
        [0, (-n * Math.PI) / 3, 0],
      );
    put(fan, new CylinderGeometry(0.02, 0.03, 0.14, 12), dark, [0, 0.08, 0]);
    bake(fan);
    fan.position.set(-0.82, TALL - 0.15, -0.2);
    fan.traverse((part) => (part.userData.tap = "fan"));
    scene.add(fan);

    // Luggage
    const trunk = (x: number, turn: number, tint?: string) => {
      const group = new Group();
      for (const name of ["case_a_box", "case_a_trim", "case_a_grip"])
        take(name, group);
      if (tint) {
        const box = group.children[0] as Mesh;
        box.material = matt(tint, 0.5);
      }
      group.position.set(x, 2.065, -1.31);
      group.rotation.y = turn;
      group.traverse((part) => (part.userData.tap = "case"));
      scene.add(group);
    };
    trunk(-1.45, 0.05);
    trunk(0.42, -0.07, "#22374a");
    trunk(2.2, 0.1, "#4d5a3a");

    // The things that prove it
    const print = canvas(256, 128, (c) => {
      c.fillStyle = "#e9d6a4";
      c.fillRect(0, 0, 256, 128);
      c.fillStyle = "#a32b16";
      c.fillRect(0, 0, 256, 26);
      c.fillStyle = "#241a10";
      c.font = "700 26px sans-serif";
      c.fillText("FIRST CLASS", 18, 64);
      c.font = "600 17px sans-serif";
      c.fillText("ANDHERI TO VIRAR", 18, 90);
      for (let x = 18; x < 200; x += 7) c.fillRect(x, 102, x % 3 ? 2 : 4, 16);
    });
    print.colorSpace = SRGBColorSpace;
    const torn = new Shape();
    torn.moveTo(0, 0);
    torn.lineTo(0.8, 0);
    for (const [x, y] of [
      [0.74, 0.12],
      [0.84, 0.25],
      [0.76, 0.36],
      [0.87, 0.5],
    ])
      torn.lineTo(x, y);
    torn.lineTo(0, 0.5);
    const slip = new ExtrudeGeometry(torn, {
      depth: 0.006,
      bevelEnabled: false,
    });
    const uv = slip.attributes.uv;
    for (let n = 0; n < uv.count; n++) uv.setY(n, uv.getY(n) * 2);
    const ticket = new Group();
    put(
      ticket,
      slip.translate(-0.42, -0.25, 0).scale(0.16, 0.16, 0.2),
      matt("#ffffff", 0.75, {
        map: print,
        emissive: "#ffffff",
        emissiveMap: print,
        emissiveIntensity: 0.12,
      }),
      [0, 0, 0],
      [-Math.PI / 2 + 0.12, 0, 0.3],
    );
    ticket.position.set(0.47, 0.439, -1.1);

    const thread = new Group();
    const red = matt("#b80806", 0.7, {
      emissive: "#a00000",
      emissiveIntensity: 0.35,
    });
    put(
      thread,
      limb(
        [
          v(-0.052, 0.034, 0.002),
          v(-0.024, 0.012, 0.012),
          v(0.008, -0.004, 0.014),
          v(0.03, 0.014, 0.012),
          v(0.018, 0.036, 0.015),
          v(-0.004, 0.022, 0.018),
          v(0.0, -0.014, 0.014),
          v(0.022, -0.046, 0.012),
          v(0.016, -0.082, 0.012),
          v(0.032, -0.112, 0.012),
        ],
        [0.0034, 0.0036, 0.003],
        { along: 90, around: 7 },
      ),
      red,
    );

    const glass = new Group();
    take("glass_cup", glass);
    take("glass_tea", glass);
    glass.position.set(-0.4, 0.43, -1.06);
    glass.scale.setScalar(1.25);
    this.clues = { torn_ticket: ticket, red_thread: thread, wrong_time: glass };
    for (const [id, thing] of Object.entries(this.clues)) {
      thing.visible = false;
      thing.traverse((part) => (part.userData.tap = id));
      scene.add(thing);
    }

    for (const name of ["bag_body", "bag_zip", "bag_grip"])
      take(name, this.bag);
    const body = this.bag.children[0];
    if (body instanceof Mesh) body.material = cloth("#9a1410", 9);
    this.bag.position.set(-0.4, 0.55, -1.12);
    this.bag.rotation.y = 0.16;
    this.bag.visible = false;
    scene.add(this.bag);

    bake(still);
  }

  hang(thing: Object3D, length: number) {
    this.swings.push({ thing, length, x: 0, z: 0, vx: 0, vz: 0 });
  }

  /** Damped pendulums. The lean of the train pulls them all. */
  step(t: number, dt: number, lean: number, rolling: number) {
    this.fan.rotation.y -= dt * 11;
    for (const [n, s] of this.swings.entries()) {
      const g = 9.8 / s.length;
      const shake = rolling * Math.sin(t * (3.1 + (n % 4) * 0.23) + n * 1.7);
      s.vx += (-g * Math.sin(s.x) - lean * 34 + shake * 1.5 - s.vx * 1.5) * dt;
      s.vz += (-g * Math.sin(s.z) + shake * 1.1 - s.vz * 1.7) * dt;
      s.x = Math.max(-1, Math.min(1, s.x + s.vx * dt));
      s.z = Math.max(-0.8, Math.min(0.8, s.z + s.vz * dt));
      s.thing.rotation.z = s.x;
      s.thing.rotation.x = s.z;
    }
  }
}

/** A small dark room with bright strips, for all that metal to reflect. */
export function mirrorRoom() {
  const scene = new Scene();
  const add = (
    w: number,
    h: number,
    d: number,
    color: string,
    power: number,
    x: number,
    y: number,
    z: number,
    side: Side = FrontSide,
  ) => {
    const material: Material = new MeshBasicMaterial({ color, side });
    (material as MeshBasicMaterial).color.multiplyScalar(power);
    const mesh = new Mesh(new BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
  };
  add(8, 3, 4, "#27332f", 1, 0, 0, 0, BackSide);
  for (const x of [-2.2, 0, 2.2])
    add(1.2, 0.06, 0.12, "#fff0cc", 16, x, 1.4, -0.4);
  for (const x of [-2.4, 0, 2.4])
    add(1.2, 0.8, 0.05, "#3a5a86", 2.4, x, 0.3, -1.95);
  add(3, 0.9, 0.05, "#ff9f4a", 0.7, -1, 0.2, 1.95);
  return scene;
}
