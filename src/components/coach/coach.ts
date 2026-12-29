/** The whole 3D scene. React only gives it a canvas and tells it what happens. */
import {
  ACESFilmicToneMapping,
  HemisphereLight,
  Light,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PCFShadowMap,
  PMREMGenerator,
  PointLight,
  Raycaster,
  Scene,
  SpotLight,
  Sprite,
  SpriteMaterial,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Mood } from "@/components/figures";
import { CHARACTERS, type Character, type Clue } from "@/lib/story";
import { type Cover, Eyes } from "./camera";
import { Night } from "./night";
import { canvas } from "./paint";
import { ease, makePerson, type Person } from "./people";
import { CRUISE, Ride } from "./ride";
import { mirrorRoom, Room } from "./room";

export type CoachState = {
  asked: number;
  speaker: Character | null;
  moods: Partial<Record<Character, Mood>>;
  /** The train stands. */
  still: boolean;
  clues: Clue[];
  /** A clue that was found just now. The detective bends down to it. */
  fresh: Clue | null;
  suspect: Character | null;
  /** Who the player chose to look at. */
  focus: Character | null;
  solved: boolean;
};

export type Touched =
  Character | Clue | "strap" | "fan" | "case" | "lamp" | "kettle";

type Options = {
  /** How loud the voice is, from 0 to 1. */
  mouth: () => number;
  onTouch?: (thing: Touched) => void;
  /** The picture is on the screen. */
  onReady: () => void;
  /** The device cannot show it. */
  onFail: () => void;
  /** For people who asked their device for less motion. */
  calm: boolean;
};

const PLACES: Record<
  Character,
  [x: number, y: number, z: number, turn: number]
> = {
  rao: [-0.85, 0.475, -1.2, 0.14],
  meera: [0.05, 0.475, -1.2, 0.02],
  chotu: [1.0, 0.805, -0.86, -0.16],
};

const KEY = 15;
const FILL = 0.42;

/** Gives the page time to draw, so that nothing on it freezes. */
const rest = () => new Promise((resolve) => setTimeout(resolve));

/** In seconds: how often the mouse asks what lies under it. */
const LOOK_UNDER = 0.12;
/** Nobody has looked at the scene for this long, so its memory is freed. */
const KEEP_MS = 90_000;

let shared: Coach | null = null;

/**
 * There is one scene, and the pages take turns with it. So it is already there
 * when the player goes from the first page to the game.
 */
export function borrow(options: Options, state: CoachState): Coach {
  if (!shared || shared.isLent) shared = new Coach(options, state);
  shared.lend(options, state);
  return shared;
}

export class Coach {
  readonly canvas = document.createElement("canvas");
  isLent = false;
  private isReady = false;
  private parked?: ReturnType<typeof setTimeout>;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly eyes: Eyes;
  private readonly ride = new Ride();
  private readonly observer: IntersectionObserver;
  private people!: Record<Character, Person>;
  private night!: Night;
  private room!: Room;
  private readonly key = new SpotLight("#ffd9a0", KEY, 7, 1.02, 0.8, 1.5);
  private readonly fill = new HemisphereLight("#9fc0d6", "#3a2a20", FILL);
  private readonly rim = new PointLight("#6fa4ff", 3, 5, 1.3);
  /** A little light from where the detective stands, for the eyes. */
  private readonly near = new PointLight("#ffd9b0", 0.55, 4, 1.2);
  private readonly steam: Sprite[] = [];
  private readonly wave = new Vector3();
  private readonly spout = new Vector3();
  private state: CoachState;
  private frame = 0;
  private then = 0;
  private time = 0;
  private flicker = 0;
  private dim = 0;
  private gone = false;
  private seen = true;
  private ratio = 1;
  private slow = 0;
  private frames = 0;
  private press: {
    x: number;
    y: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  } | null = null;

  constructor(
    private options: Options,
    state: CoachState,
  ) {
    this.state = state;
    this.canvas.className = "coach-canvas";
    this.canvas.setAttribute("aria-hidden", "true");
    this.eyes = new Eyes(options.calm);
    this.renderer = new WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance",
      failIfMajorPerformanceCaveat: true,
    });
    const { renderer } = this;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    const isSmall = matchMedia("(pointer: coarse)").matches;
    this.ratio = Math.min(devicePixelRatio, isSmall ? 1.4 : 1.6);
    this.observer = new IntersectionObserver(([entry]) => {
      this.seen = entry.isIntersecting;
      this.go();
    });
    void this.build().catch((error: unknown) => {
      if (this.gone) return;
      console.warn("The 3D coach did not load.", error);
      this.fail();
    });
  }

  /** The page that shows the scene puts `canvas` on itself first. */
  lend(options: Options, state: CoachState) {
    clearTimeout(this.parked);
    this.options = options;
    this.isLent = true;
    this.set(state);
  }

  /** The canvas is on the page now. */
  show(cover?: Cover) {
    this.resize(cover);
    if (!this.isReady) return;
    this.draw(0);
    this.options.onReady();
    this.go();
  }

  /** The page is gone, or hidden. Another one may want the scene soon. */
  park() {
    this.isLent = false;
    this.press = null;
    this.eyes.drag.held = false;
    this.canvas.remove();
    this.go();
    clearTimeout(this.parked);
    this.parked = setTimeout(() => this.dispose(), KEEP_MS);
  }

  private fail() {
    const { onFail } = this.options;
    const wasLent = this.isLent;
    this.dispose();
    if (wasLent) onFail();
  }

  private async build() {
    const { scene, renderer } = this;
    const font = getComputedStyle(document.body).fontFamily;
    const [model] = await Promise.all([
      new GLTFLoader().loadAsync("/models/coach.glb"),
      document.fonts.load(`700 60px ${font}`, "विरार"),
    ]);
    if (this.gone) return;
    const props = new Map<string, Mesh>();
    model.scene.traverse((part) => {
      if (part instanceof Mesh) props.set(part.name, part);
    });

    const pmrem = new PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(mirrorRoom(), 0.03).texture;
    scene.environmentIntensity = 0.5;
    pmrem.dispose();
    await rest();
    this.room = new Room(scene, props);
    await rest();
    this.night = new Night(scene, font);
    await rest();
    const people: Partial<Record<Character, Person>> = {};
    for (const id of CHARACTERS) {
      const person = makePerson(id);
      const { root } = person;
      people[id] = person;
      const [x, y, z, turn] = PLACES[id];
      root.position.set(x, y, z);
      root.rotation.y = turn;
      scene.add(root);
      await rest();
    }
    this.people = people as Record<Character, Person>;
    this.giveKettle(props);
    // The thread hangs on Meera's dupatta, and moves with her.
    const thread = this.room.clues.red_thread;
    thread.position.set(0.122, 0.27, 0.144);
    thread.rotation.y = 0.55;
    thread.scale.setScalar(1);
    this.people.meera.body.add(thread);

    const { key, rim, fill } = this;
    key.position.set(0.5, 2.36, 0.55);
    key.target.position.set(0.05, 0.75, -1.2);
    key.castShadow = true;
    key.shadow.mapSize.setScalar(1024);
    key.shadow.camera.near = 0.6;
    key.shadow.bias = -0.0012;
    key.shadow.normalBias = 0.022;
    key.shadow.radius = 2.2;
    rim.position.set(0.4, 1.75, -1.55);
    scene.add(key, key.target, rim, fill, this.near);
    scene.traverse((part) => {
      if (part instanceof Mesh && part.material instanceof MeshBasicMaterial)
        part.castShadow = false;
    });

    this.resize();
    await rest();
    if (this.gone) return;
    this.eyes.step(0, 0, this.state, 0, 0);
    // The graphics card gets ready in the background, without a stutter.
    await renderer.compileAsync(scene, this.eyes.camera);
    if (this.gone) return;
    this.night.station(this.state.asked);
    // One picture at a time: all of them in the first frame would hold it up.
    const pictures = new Set<Texture>();
    scene.traverse((part) => {
      if (!(part instanceof Mesh || part instanceof Sprite)) return;
      for (const value of Object.values(part.material))
        if (value instanceof Texture) pictures.add(value);
    });
    for (const picture of pictures) {
      renderer.initTexture(picture);
      await rest();
      if (this.gone) return;
    }
    // The first frames, still unseen, show more and more of the scene. The card
    // gets each kind of thing ready the first time it draws it.
    const things = scene.children.filter(
      (part) => part.visible && !(part instanceof Light),
    );
    for (const part of things) part.visible = false;
    for (const part of things) {
      part.visible = true;
      renderer.render(scene, this.eyes.camera);
      await rest();
      if (this.gone) return;
    }
    this.listen();
    this.observer.observe(this.canvas);
    this.isReady = true;
    if (this.isLent) this.show();
  }

  private giveKettle(props: Map<string, Mesh>) {
    const kettle = new Object3D();
    for (const name of [
      "kettle_body",
      "kettle_lid",
      "kettle_spout",
      "kettle_handle",
    ]) {
      const part = props.get(name)?.clone();
      if (!part) continue;
      part.position.y = -0.236; // Hangs on its handle.
      part.castShadow = part.receiveShadow = true;
      part.userData.tap = "kettle";
      kettle.add(part);
    }
    const chotu = this.people.chotu;
    kettle.position.set(0.152, 0.168, 0.315);
    kettle.rotation.y = -0.5;
    chotu.body.add(kettle);
    chotu.hang(kettle, 0.24);

    const puff = canvas(64, 64, (c) => {
      const soft = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      soft.addColorStop(0, "rgba(255,255,255,0.5)");
      soft.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = soft;
      c.fillRect(0, 0, 64, 64);
    });
    for (let n = 0; n < 7; n++) {
      const sprite = new Sprite(
        new SpriteMaterial({
          map: puff,
          transparent: true,
          depthWrite: false,
          color: "#e9ddc8",
        }),
      );
      this.steam.push(sprite);
      this.scene.add(sprite);
    }
  }

  set(state: CoachState) {
    const { asked } = this.state;
    this.state = state;
    if (!this.isReady) return;
    if (asked !== state.asked) {
      this.night.station(state.asked);
      if (!state.still) this.ride.callAt();
    }
    this.placeClues();
  }

  private placeClues() {
    const { clues, solved } = this.state;
    for (const [id, thing] of Object.entries(this.room.clues))
      thing.visible =
        // It hangs there from the start, for a detective who looks closely.
        id === "red_thread" ||
        (clues.includes(id as Clue) && !(solved && id === "wrong_time"));
    this.room.bag.visible = solved;
  }

  // ---------- What the player does ----------

  private listen() {
    const { canvas: element } = this;
    element.addEventListener("pointerdown", this.onDown);
    element.addEventListener("webglcontextlost", this.onLost);
    addEventListener("pointermove", this.onMove);
    addEventListener("pointerup", this.onUp);
    addEventListener("pointercancel", this.onUp);
    document.addEventListener("visibilitychange", this.go);
    this.placeClues();
  }

  private readonly onLost = (event: Event) => {
    event.preventDefault();
    this.fail();
  };

  private readonly onDown = (event: PointerEvent) => {
    const { clientX: x, clientY: y } = event;
    this.press = { x, y, lastX: x, lastY: y, moved: false };
    this.eyes.drag.held = true;
  };

  private readonly onMove = (event: PointerEvent) => {
    const { eyes, press } = this;
    if (event.pointerType === "mouse") {
      eyes.mouse.x = (event.clientX / innerWidth) * 2 - 1;
      eyes.mouse.y = 1 - (event.clientY / innerHeight) * 2;
    }
    if (press) {
      const { drag } = eyes;
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6)
        press.moved = true;
      if (!press.moved) {
        press.lastX = event.clientX;
        press.lastY = event.clientY;
        return;
      }
      const limit = (value: number, most: number) =>
        Math.max(-most, Math.min(most, value));
      drag.x = limit(drag.x - (event.clientX - press.lastX) * 0.0022, 0.5);
      drag.y = limit(drag.y + (event.clientY - press.lastY) * 0.0018, 0.24);
      press.lastX = event.clientX;
      press.lastY = event.clientY;
    } else if (event.target === this.canvas && event.pointerType === "mouse")
      this.hover = event;
  };

  /** The newest place of the mouse. Asked about now and then, as it is work. */
  private hover: PointerEvent | null = null;
  private hovered = 0;
  private readonly onUp = (event: PointerEvent) => {
    const { press } = this;
    this.press = null;
    this.eyes.drag.held = false;
    if (!press || press.moved || event.type === "pointercancel") return;
    const thing = this.under(event);
    if (!thing) return;
    this.nudge(thing.object, thing.tap);
    this.options.onTouch?.(thing.tap);
  };

  private readonly ray = new Raycaster();
  private under(
    event: PointerEvent,
  ): { object: Object3D; tap: Touched } | null {
    const box = this.canvas.getBoundingClientRect();
    const spot = new Vector2(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
    this.ray.setFromCamera(spot, this.eyes.camera);
    for (const { object } of this.ray.intersectObject(this.scene)) {
      let shown: Object3D | null = object;
      while (shown?.visible) shown = shown.parent;
      if (shown || object instanceof Sprite) continue; // A hidden thing
      return object.userData.tap ? { object, tap: object.userData.tap } : null;
    }
    return null;
  }

  /** Things move when someone touches them. */
  private nudge(object: Object3D, tap: Touched) {
    if (tap === "strap") {
      const swing = this.room.swings.find(
        ({ thing }) => thing === object.parent,
      );
      if (swing) swing.vz -= 5;
    } else if (tap === "kettle") {
      const [swing] = this.people.chotu.swings;
      if (swing) swing.speed += 4;
    } else if (tap === "lamp") this.flicker = 0.9;
    else if (tap === "case") object.parent!.userData.hop = 1;
  }

  // ---------- Every frame ----------

  private readonly go = () => {
    const run =
      this.isReady &&
      this.isLent &&
      this.seen &&
      !document.hidden &&
      !this.gone;
    cancelAnimationFrame(this.frame);
    this.then = 0;
    if (run) this.frame = requestAnimationFrame(this.tick);
  };

  private readonly tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const seconds = this.then ? (now - this.then) / 1000 : 1 / 60;
    this.then = now;
    this.watchSpeed(seconds);
    this.draw(Math.min(seconds, 0.05));
    if (this.hover && this.time - this.hovered > LOOK_UNDER) {
      this.canvas.style.cursor = this.under(this.hover) ? "pointer" : "grab";
      this.hover = null;
      this.hovered = this.time;
    }
  };

  /** A slow device gets fewer pixels first, and then no shadows. */
  private watchSpeed(seconds: number) {
    if (seconds > 0.3) return; // Another tab, or a file dialog
    this.slow += seconds;
    if (++this.frames < 45) return;
    const average = this.slow / this.frames;
    this.slow = this.frames = 0;
    if (average < 0.024) return;
    if (this.ratio > 0.8) {
      this.ratio = Math.max(0.75, this.ratio * 0.8);
      this.resize();
    } else if (this.key.castShadow) this.key.castShadow = false;
  }

  private draw(dt: number) {
    const { ride, room, night, people, eyes, state, options } = this;
    this.time += dt;
    const t = this.time;
    ride.step(dt, state.still);
    const rolling = options.calm ? 0 : ride.speed / CRUISE;
    const lean = options.calm ? 0 : ride.lean;
    night.step(ride);
    room.step(t, dt, lean, rolling);
    eyes.step(t, dt, state, lean, rolling);

    const mouth = options.mouth();
    const { speaker, focus, suspect } = state;
    for (const id of CHARACTERS) {
      const person = people[id];
      const talking = speaker === id;
      // They look at whoever speaks, and at the detective.
      const look =
        !speaker || talking || focus === id
          ? eyes.camera.position
          : people[speaker].head.getWorldPosition(this.wave);
      person.act(t, dt, {
        mood: state.moods[id] ?? "calm",
        mouth: talking ? mouth : 0,
        speaking: talking,
        look,
        lean,
      });
    }

    // Steam from the spout
    const chotu = people.chotu;
    const kettle = chotu.swings[0]?.thing;
    if (kettle)
      this.spout.set(0.165, -0.095, 0).applyMatrix4(kettle.matrixWorld);
    for (const [n, sprite] of this.steam.entries()) {
      const life = (t * 0.32 + n / this.steam.length) % 1;
      sprite.position.set(
        this.spout.x +
          Math.sin(t * 1.4 + n * 2) * 0.016 * life -
          rolling * life * 0.03,
        this.spout.y + life * 0.2,
        this.spout.z + Math.cos(t * 1.1 + n) * 0.012 * life,
      );
      sprite.scale.setScalar(0.02 + life * 0.075);
      sprite.material.opacity = Math.sin(life * Math.PI) * 0.26;
    }

    // The lamps: an old tube that flickers, and less light on an accusation
    this.flicker = Math.max(0, this.flicker - dt);
    if (!options.calm && Math.sin(t * 0.37) > 0.9992) this.flicker = 0.25;
    const blink =
      this.flicker > 0
        ? 0.55 + 0.45 * Math.sign(Math.sin(t * 61)) * Math.sin(t * 23)
        : 1;
    this.dim = ease(this.dim, suspect ? 1 : 0, 2.4, dt);
    this.key.intensity = KEY * blink * (1 - this.dim * 0.25);
    this.fill.intensity = FILL * (1 - this.dim * 0.62);
    room.tubes.color.set("#fff2d2").multiplyScalar(Math.max(0.35, blink));
    this.key.angle = 1.02 - this.dim * 0.3;
    const person = suspect && people[suspect];
    if (person) this.wave.setFromMatrixPosition(person.head.matrixWorld);
    else this.wave.set(0.05, 0.75, -1.2);
    this.key.target.position.lerp(this.wave, 1 - Math.exp(-2.4 * dt));

    // A clue that was found just now shines for a moment.
    this.scene.traverse((part) => {
      const { hop } = part.userData;
      if (!hop) return;
      part.userData.hop = Math.max(0, hop - dt * 1.9);
      part.position.y =
        2.065 + Math.abs(Math.sin(hop * Math.PI * 2)) * 0.03 * hop;
    });
    this.near.position.copy(eyes.camera.position);
    this.renderer.render(this.scene, eyes.camera);
  }

  /** How much of the picture the controls hide, as parts of it. */
  private cover: Cover = { top: 0, bottom: 0, left: 0 };
  resize(cover = this.cover) {
    this.cover = cover;
    const { clientWidth, clientHeight } = this.canvas;
    if (!clientWidth || !clientHeight || this.gone) return;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.eyes.resize(clientWidth, clientHeight, cover);
  }

  /** For tests, and to find what is heavy. */
  get stats() {
    const { render, memory } = this.renderer.info;
    return {
      ...render,
      ...memory,
      ratio: this.ratio,
      programs: this.renderer.info.programs?.length,
    };
  }

  private dispose() {
    if (this.gone) return;
    this.gone = true;
    this.isLent = false;
    if (shared === this) shared = null;
    clearTimeout(this.parked);
    this.canvas.remove();
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    const { canvas: element } = this;
    element.removeEventListener("pointerdown", this.onDown);
    element.removeEventListener("webglcontextlost", this.onLost);
    removeEventListener("pointermove", this.onMove);
    removeEventListener("pointerup", this.onUp);
    removeEventListener("pointercancel", this.onUp);
    document.removeEventListener("visibilitychange", this.go);
    this.scene.traverse((part) => {
      if (!(part instanceof Mesh || part instanceof Sprite)) return;
      part.geometry.dispose();
      for (const value of Object.values(part.material))
        if (value instanceof Texture) value.dispose();
      part.material.dispose();
    });
    this.scene.environment?.dispose();
    this.key.shadow.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
