/** Small tools to build smooth shapes in code, so there is little to load. */
import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Group,
  Material,
  Mesh,
  Object3D,
  Raycaster,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A cloth of nu by nv squares. `at` says where each knot is. */
export function grid(
  nu: number,
  nv: number,
  at: (u: number, v: number) => Vector3,
): BufferGeometry {
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      position.push(...at(i / nu, j / nv).toArray());
      uv.push(i / nu, j / nv);
      if (i === nu || j === nv) continue;
      const a = j * (nu + 1) + i;
      index.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

type Ring = [y: number, rx: number, rz: number, z?: number];

/** A body of rings from the bottom up, such as a torso or a cap. */
export function loft(rings: Ring[], around = 32, square = 1): BufferGeometry {
  const sizes = new CatmullRomCurve3(rings.map(([y, rx, rz]) => v(rx, y, rz)));
  const shift = new CatmullRomCurve3(
    rings.map(([y, , , z = 0], n) => v(n, y, z)),
  );
  const bend = (value: number) =>
    Math.sign(value) * Math.abs(value) ** (1 / square);
  return grid(around, (rings.length - 1) * 5, (a, up) => {
    const { x: rx, y, z: rz } = sizes.getPoint(up);
    const turn = Math.PI + a * Math.PI * 2; // The seam is at the back.
    return v(
      bend(Math.sin(turn)) * Math.max(rx, 0.0004),
      y,
      bend(Math.cos(turn)) * Math.max(rz, 0.0004) + shift.getPoint(up).z,
    );
  });
}

/** A round limb through points, with its own thickness at each. */
export function limb(
  points: Vector3[],
  thick: number[],
  { along = 20, around = 12, flat = 1 } = {},
): BufferGeometry {
  const curve = new CatmullRomCurve3(points);
  const long = curve.getLength();
  const frames = curve.computeFrenetFrames(along);
  return grid(around, along, (a, t) => {
    const n = Math.round(t * along);
    const at = t * (thick.length - 1);
    const from = Math.min(Math.floor(at), thick.length - 2);
    const mix = at - from;
    const ease = mix * mix * (3 - 2 * mix);
    let r = thick[from] + (thick[from + 1] - thick[from]) * ease;
    const end = (Math.min(t, 1 - t) * long) / (r * 0.9);
    if (end < 1) r *= Math.sqrt(Math.max(0, 1 - (1 - end) ** 2)); // Round ends.
    const turn = a * Math.PI * 2;
    return curve
      .getPoint(t)
      .addScaledVector(frames.normals[n], Math.cos(turn) * r)
      .addScaledVector(frames.binormals[n], Math.sin(turn) * r * flat);
  });
}

export const ball = (rx: number, ry = rx, rz = rx, detail = 20) =>
  new SphereGeometry(1, detail, Math.ceil(detail * 0.7)).scale(rx, ry, rz);

export function put(
  parent: Object3D,
  geometry: BufferGeometry,
  material: Material,
  [x, y, z]: [number, number, number] = [0, 0, 0],
  [rx, ry, rz]: [number, number, number] = [0, 0, 0],
): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const ray = new Raycaster();
/** Lays a thing on the front of a mesh, at x and y, facing outwards. */
export function stick(thing: Object3D, on: Mesh, x: number, y: number) {
  on.updateMatrix();
  const mesh = new Mesh(on.geometry, on.material);
  mesh.matrixAutoUpdate = false;
  mesh.matrixWorld.copy(on.matrix);
  ray.set(v(x, y, 2), v(0, 0, -1));
  const [hit] = ray.intersectObject(mesh);
  if (!hit) return thing;
  thing.position.copy(hit.point);
  if (hit.normal) thing.lookAt(hit.point.clone().add(hit.normal));
  return thing;
}

/** Joins still parts of the same material, so the GPU draws them in one go. */
export function bake(group: Group) {
  const same = new Map<Material, Mesh[]>();
  for (const child of [...group.children])
    if (child instanceof Mesh && !child.userData.live && !child.children.length)
      same.set(child.material, [...(same.get(child.material) ?? []), child]);
  for (const [material, meshes] of same) {
    if (meshes.length < 2) continue;
    const parts = meshes.map((mesh) => {
      mesh.updateMatrix();
      const part = mesh.geometry.clone().applyMatrix4(mesh.matrix);
      for (const name of Object.keys(part.attributes))
        if (!["position", "normal", "uv"].includes(name))
          part.deleteAttribute(name);
      if (!part.attributes.uv)
        part.setAttribute(
          "uv",
          new Float32BufferAttribute(
            new Float32Array(part.attributes.position.count * 2),
            2,
          ),
        );
      return part.index ? part.toNonIndexed() : part;
    });
    const joined = mergeGeometries(parts);
    if (!joined) continue;
    for (const part of parts) part.dispose();
    for (const mesh of meshes) {
      mesh.geometry.dispose();
      mesh.removeFromParent();
    }
    put(group, joined, material);
  }
}
