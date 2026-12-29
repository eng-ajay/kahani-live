/** Everything outside the windows: the city, the platforms and their light. */
import {
  BoxGeometry,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PointLight,
  SRGBColorSpace,
  Scene,
} from "three";
import { MARATHI } from "@/components/sign";
import { STATIONS } from "@/lib/story";
import { canvas, dice, matt } from "./paint";
import type { Ride } from "./ride";
import { put } from "./shapes";

/** How many units of the ride make a metre. */
const METRE = 62;
const LAMP_GAP = 15;

type Layer = { mesh: Mesh; texture: CanvasTexture; width: number };

function skyline(
  seed: number,
  wall: string,
  low: number,
  high: number,
  lit: number,
  windowSize: number,
) {
  const texture = canvas(1024, 256, (c) => {
    const random = dice(seed);
    for (let x = -10; x < 1024;) {
      const width = 34 + random() * 74;
      const height = low + random() * (high - low);
      c.fillStyle = wall;
      // A house that leaves on the right comes back on the left.
      for (const shift of [0, -1024]) {
        c.fillRect(x + shift, 256 - height, width, height);
        if (width > 60) c.fillRect(x + shift + 12, 246 - height, 16, 12);
      }
      const warm = ["#ffc774", "#ffe2a8", "#ff9f45", "#a8d4e0"];
      for (let wy = 256 - height + 9; wy < 246; wy += windowSize * 2.5)
        for (let wx = 7; wx < width - 7; wx += windowSize * 2.3)
          if (random() < lit) {
            c.globalAlpha = 0.35 + random() * 0.65;
            c.fillStyle = warm[Math.floor(random() * warm.length)];
            for (const shift of [0, -1024])
              c.fillRect(x + shift + wx, wy, windowSize, windowSize * 1.25);
            c.globalAlpha = 1;
          }
      x += width + (random() > 0.72 ? 22 : 1);
    }
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Masts, wires and bushes right next to the track. */
function trackside() {
  const texture = canvas(1024, 256, (c) => {
    const random = dice(91);
    c.strokeStyle = "#04070b";
    c.fillStyle = "#04070b";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 34);
    c.quadraticCurveTo(512, 70, 1024, 34);
    c.moveTo(0, 22);
    c.lineTo(1024, 22);
    c.stroke();
    c.fillRect(506, 6, 11, 250);
    c.fillRect(440, 20, 80, 5);
    for (let n = 0; n < 60; n++) {
      c.beginPath();
      c.arc(random() * 1024, 262 - random() * 22, 12 + random() * 20, 0, 7);
      c.fill();
    }
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function board(station: number, font: string) {
  const texture = canvas(512, 160, (c) => {
    c.fillStyle = "#f3b21d";
    c.fillRect(0, 0, 512, 160);
    c.strokeStyle = "#17120a";
    c.lineWidth = 7;
    c.strokeRect(8, 8, 496, 144);
    c.fillStyle = "#17120a";
    c.textAlign = "center";
    c.font = `700 62px ${font}`;
    c.fillText(MARATHI[station], 256, 76, 470);
    c.font = `700 44px ${font}`;
    c.fillText(STATIONS[station], 256, 132, 470);
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export class Night {
  private readonly layers: Layer[] = [];
  private readonly platform = new Group();
  private readonly sign: MeshBasicMaterial;
  private readonly lamp = new PointLight("#ff9a3d", 0, 7, 1.4);
  private readonly glow = new PointLight("#ffe9c4", 0, 9, 1.2);

  constructor(
    scene: Scene,
    private readonly font: string,
  ) {
    const sky = canvas(4, 256, (c) => {
      const fade = c.createLinearGradient(0, 0, 0, 256);
      fade.addColorStop(0, "#070d1c");
      fade.addColorStop(0.55, "#152238");
      fade.addColorStop(0.8, "#4a3540");
      fade.addColorStop(1, "#8a5433");
      c.fillStyle = fade;
      c.fillRect(0, 0, 4, 256);
    });
    sky.colorSpace = SRGBColorSpace;
    const back = new Mesh(
      new PlaneGeometry(70, 13),
      new MeshBasicMaterial({ map: sky }),
    );
    back.position.set(0, 3.4, -17);
    scene.add(back);

    const add = (
      texture: CanvasTexture,
      width: number,
      height: number,
      y: number,
      z: number,
    ) => {
      texture.repeat.x = 60 / width;
      const mesh = new Mesh(
        new PlaneGeometry(60, height),
        new MeshBasicMaterial({ map: texture, transparent: true }),
      );
      mesh.position.set(0, y, z);
      scene.add(mesh);
      this.layers.push({ mesh, texture, width });
    };
    add(skyline(3, "#1b2740", 60, 215, 0.3, 4), 26, 6.5, 2.1, -15);
    add(skyline(11, "#0c1424", 70, 225, 0.34, 7), 17, 4.4, 1.3, -10);
    add(trackside(), 15, 3.4, 1.2, -4.4);

    // One platform, used again for each station.
    const { platform } = this;
    const stone = matt("#77705f", 0.75);
    put(platform, new BoxGeometry(38, 0.3, 4), stone, [0, 0.15, -4.4]);
    put(
      platform,
      new BoxGeometry(38, 0.02, 0.16),
      matt("#f3b21d", 0.6),
      [0, 0.31, -2.5],
    );
    put(
      platform,
      new BoxGeometry(38, 2.6, 0.1),
      matt("#4a6270", 0.8),
      [0, 1.5, -6.3],
    );
    put(
      platform,
      new BoxGeometry(38, 0.5, 0.12),
      matt("#7b2a1c", 0.8),
      [0, 0.6, -6.27],
    );
    const iron = matt("#2d4c46", 0.5, { metalness: 0.4 });
    const tube = new MeshBasicMaterial({ color: "#fff3d0" });
    for (let x = -15; x <= 15; x += 5) {
      put(platform, new BoxGeometry(0.16, 2.6, 0.16), iron, [x, 1.6, -3.9]);
      put(platform, new BoxGeometry(1.3, 0.05, 0.07), tube, [
        x + 2.5,
        2.45,
        -4.2,
      ]);
    }
    this.sign = new MeshBasicMaterial({ map: board(0, font) });
    const plate = new PlaneGeometry(1.32, 0.42);
    for (const x of [-8.9, 0.02, 9.1])
      put(platform, plate, this.sign, [x, 1.5, -3.4]);
    platform.traverse((part) => {
      part.castShadow = part.receiveShadow = false;
    });
    scene.add(platform);
    this.lamp.position.set(0, 2, -2.5);
    this.glow.position.set(0, 2.1, -2.7);
    scene.add(this.lamp, this.glow);
  }

  /** What the boards on the next platform say. */
  station(asked: number) {
    this.sign.map?.dispose();
    this.sign.map = board(asked, this.font);
    this.sign.needsUpdate = true;
  }

  step({ gone, way, speed }: Ride) {
    const metres = gone / METRE;
    for (const { texture, width, mesh } of this.layers) {
      const near = Math.min(1, 3.4 / -mesh.position.z); // Far things pass slowly.
      texture.offset.x = ((metres * near) / width) % 1;
    }
    const x = way / METRE;
    this.platform.visible = Math.abs(x) < 26;
    this.platform.position.x = x;
    const beside = Math.max(0, Math.min(1, (22 - Math.abs(x)) / 6));
    this.glow.intensity = beside * 16;
    const at = LAMP_GAP / 2 - (metres % LAMP_GAP);
    this.lamp.position.x = at;
    this.lamp.intensity =
      (1 - beside) * Math.min(1, speed / 200) * 12 * Math.exp(-(at * at) / 9);
  }
}
