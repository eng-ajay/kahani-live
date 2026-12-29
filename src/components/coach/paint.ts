/** Surfaces: every texture is painted here, so there is no image to load. */
import {
  CanvasTexture,
  Color,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type MeshStandardMaterialParameters,
} from "three";

export function canvas(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  draw(element.getContext("2d")!);
  const texture = new CanvasTexture(element);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/** The same "random" numbers each time, so that the coach never changes. */
export function dice(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** Worn paint and metal: soft patches, dust and fine scratches. */
export const worn = (repeatX: number, repeatY: number) => {
  const texture = canvas(256, 256, (c) => {
    const random = dice(7);
    c.fillStyle = "#b4b4b4";
    c.fillRect(0, 0, 256, 256);
    for (let n = 0; n < 260; n++) {
      const light = random() > 0.5 ? 255 : 60;
      c.fillStyle = `rgba(${light},${light},${light},0.05)`;
      c.beginPath();
      c.arc(random() * 256, random() * 256, 4 + random() * 26, 0, 7);
      c.fill();
    }
    for (let n = 0; n < 70; n++) {
      c.strokeStyle = `rgba(40,40,40,${random() * 0.25})`;
      c.beginPath();
      const x = random() * 256;
      const y = random() * 256;
      c.moveTo(x, y);
      c.lineTo(x + random() * 50 - 25, y + random() * 12 - 6);
      c.stroke();
    }
  });
  texture.repeat.set(repeatX, repeatY);
  return texture;
};

export const weave = (repeat: number) => {
  const texture = canvas(64, 64, (c) => {
    c.fillStyle = "#808080";
    c.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 4)
      for (let x = 0; x < 64; x += 4) {
        c.fillStyle = (x + y) % 8 ? "#a4a4a4" : "#5c5c5c";
        c.fillRect(x, y, 3, 3);
      }
  });
  texture.repeat.set(repeat, repeat);
  return texture;
};

export const wood = () =>
  canvas(512, 64, (c) => {
    const random = dice(23);
    c.fillStyle = "#b0733c";
    c.fillRect(0, 0, 512, 64);
    for (let n = 0; n < 90; n++) {
      c.strokeStyle = `rgba(${random() > 0.4 ? "82,44,16" : "222,164,104"},${0.08 + random() * 0.22})`;
      c.lineWidth = 0.6 + random() * 1.8;
      const y = random() * 64;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(
        150,
        y + random() * 8 - 4,
        350,
        y + random() * 8 - 4,
        512,
        y,
      );
      c.stroke();
    }
  });

/** Checked cloth, such as a shirt or a gamcha. */
export const checks = (
  base: string,
  line: string,
  cross: string,
  repeatX: number,
  repeatY: number,
) => {
  const texture = canvas(128, 128, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 128, 128);
    c.globalAlpha = 0.62;
    c.fillStyle = line;
    c.fillRect(0, 0, 50, 128);
    c.fillStyle = cross;
    c.fillRect(0, 0, 128, 50);
    c.globalAlpha = 0.5;
    c.fillStyle = "#ffffff";
    c.fillRect(86, 0, 5, 128);
    c.fillRect(0, 86, 128, 5);
  });
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

export function eyeball(iris: string) {
  const texture = canvas(512, 256, (c) => {
    c.fillStyle = "#f6eee2";
    c.fillRect(0, 0, 512, 256);
    // The front of a sphere is a quarter of the way around.
    const ring = (r: number, colour: string) => {
      c.fillStyle = colour;
      c.beginPath();
      c.arc(128, 128, r, 0, 7);
      c.fill();
    };
    ring(46, "#1c0f08");
    ring(42, iris);
    c.strokeStyle = "rgba(255,190,120,0.28)";
    for (let n = 0; n < 40; n++) {
      const turn = (n / 40) * Math.PI * 2;
      c.beginPath();
      c.moveTo(128 + Math.cos(turn) * 22, 128 + Math.sin(turn) * 22);
      c.lineTo(128 + Math.cos(turn) * 39, 128 + Math.sin(turn) * 39);
      c.stroke();
    }
    ring(20, "#080403");
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export const matt = (
  color: string,
  roughness = 0.85,
  more: MeshStandardMaterialParameters = {},
) => new MeshStandardMaterial({ color, roughness, ...more });

export const cloth = (color: string, repeat = 14) =>
  matt(color, 0.92, { bumpMap: weave(repeat), bumpScale: 0.22 });

/** Skin lets a little red light through. */
export const skin = (color: string) =>
  matt(color, 0.52, {
    emissive: new Color(color).multiply(new Color("#6b2412")),
    emissiveIntensity: 0.35,
  });

export const metal = (color: string, roughness = 0.3) =>
  matt(color, roughness, { metalness: 0.9 });
