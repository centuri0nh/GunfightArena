import * as T from "three";
import { createSound } from "./audio.js";
import { buildDepot } from "./frostline.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const $ = (id) => document.getElementById(id),
  ui = $("ui"),
  shade = $("shade"),
  hud = $("hud"),
  ctx = hud.getContext("2d");
const cfg = {
  map: 0,
  mode: 0,
  goal: 60,
  team: 0,
  size: 5,
  skill: 1,
  limit: 40,
  time: 6,
  mod: 0,
  fov: 78,
  sens: 40,
  vol: 48,
  effects: 85,
  cues: 76,
  ambience: 65,
  music: 45,
  motion: 72,
  quality: 1,
  slot: 0,
  xp: 0,
  cash: 0,
  kills: 0,
  deaths: 0,
  wins: 0,
  games: 0,
  bought: [],
  kits: Array.from({ length: 5 }, (_, i) => [i % 2 ? 2 : 0, 4, 6]),
};
try {
  Object.assign(cfg, JSON.parse(localStorage.gfa1 || "{}"));
} catch {}
const arenas = ["Freight 07", "Frostline"],
  modes = ["Team deathmatch", "Control"];
const target = () => (cfg.mode ? cfg.goal : cfg.limit);
const matchTitle = () =>
  arenas[cfg.map] + " &nbsp; / &nbsp; " + modes[cfg.mode];
const save = () => {
  try {
    localStorage.gfa1 = JSON.stringify(cfg);
  } catch {}
};
const factions = ["Atlas Group", "Volk Security"],
  region = ["North America", "Eastern Europe"],
  level = () => 1 + Math.floor(cfg.xp / 600),
  kit = () => cfg.kits[cfg.slot];
let page = "Home",
  active = false,
  paused = false,
  finished = false,
  keys = {},
  hero,
  player,
  actors = [],
  mouseX = 0,
  mouseY = 0;
const icons = [
  "M5 2L21 12L5 22Z",
  "M2 7H22V21H2ZM7 3H17V6H14V5H10V6H7ZM3 11V13H21V11Z",
  "M12 1L22 5V12Q21 19 12 23Q3 19 2 12V5ZM12 5L6 8V12L12 19Z",
  "M2 21V13H7V21ZM10 21V8H15V21ZM18 21V3H23V21Z",
  "M2 5H22V7H2ZM2 11H22V13H2ZM2 17H22V19H2ZM6 3H10V9H6ZM15 9H19V15H15ZM5 15H9V21H5Z",
];
const icon = (i) =>
  '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="' +
  icons[i] +
  '"/></svg>';
let actions = [],
  audioTab = false;
const mix = createSound(cfg);
ui.addEventListener("pointerdown", mix.unlock);
ui.addEventListener("change", (e) => {
  const k = e.target.id;
  if (k === "effects") mix.play(cfg.map ? "snow" : "deck");
  if (k === "cues" || k === "vol") mix.cue("click");
});
function spatial(name, a, gain = 1, pitch = 1) {
  const d = distance(a, player);
  if (d > 40) return;
  const pan =
    ((a.x - player.x) * Math.cos(yaw) + (a.z - player.z) * Math.sin(yaw)) /
    Math.max(d, 1);
  mix.play(name, {
    pan: pan * 0.9,
    distance: d,
    blocked: d > 2 && !clear(origin(player), center(a)),
    gain,
    pitch,
  });
}
function button(title, fn, cl = "") {
  return (
    '<button class="' +
    cl +
    '" data-n="' +
    (actions.push(fn) - 1) +
    '" ' +
    (!fn ? "disabled" : "") +
    ">" +
    title +
    "</button>"
  );
}
ui.onclick = (e) => {
  let b = e.target.closest("button");
  if (b) {
    mix.unlock();
    mix.cue("click");
    actions[b.dataset.n]?.();
  }
};
ui.oninput = (e) => {
  let t = e.target,
    k = t.id;
  cfg[k] = +t.value;
  save();
  mix.mix();
  if (t.type === "range") t.previousElementSibling.textContent = t.value;
  else menu(page);
  resize();
};
const pick = (label, k, list, values = list.map((_, i) => i)) =>
  "<label>" +
  label +
  '<i></i><select id="' +
  k +
  '">' +
  list
    .map(
      (v, i) =>
        '<option value="' +
        values[i] +
        '" ' +
        (cfg[k] === values[i] ? "selected" : "") +
        ">" +
        v +
        "</option>",
    )
    .join("") +
  "</select></label>";
const slider = (label, k, a, b) =>
  "<label>" +
  label +
  "<i></i><b>" +
  cfg[k] +
  "</b><input type=range min=" +
  a +
  " max=" +
  b +
  " id=" +
  k +
  " value=" +
  cfg[k] +
  "></label>";
function menu(p = "Home") {
  if (p !== page) audioTab = false;
  mix.setScene(
    paused
      ? "paused"
      : finished
        ? "results"
        : p === "Play match"
          ? "preview"
          : "home",
    cfg.map,
  );
  page = p;
  actions = [];
  keys = {};
  ui.style.display = shade.style.display = "block";
  shade.className = p === "Home" ? "" : "panel";
  if (active || finished) return overlay(p);
  if (p === "Play match") {
    setArena();
    lighting(true);
    for (const a of actors) if (a.model) a.model.visible = false;
    for (const m of beams) m.visible = false;
    debris.visible = false;
    ring.visible = false;
  } else showHero();
  let body = "",
    back = button("‹ &nbsp; Main menu", () => menu());
  if (p === "Home")
    body =
      "<h1>Gunfight<br><b>Arena</b><em></em></h1><nav>" +
      ["Play match", "Loadouts", "Armory", "Career", "Settings"]
        .map((s, i) =>
          button(
            icon(i) + s + (i ? "" : "<i></i>››"),
            () => menu(s),
            i ? "" : "hot",
          ),
        )
        .join("") +
      "</nav>";
  if (p === "Play match")
    body =
      pick("Map", "map", arenas) +
      pick("Mode", "mode", modes) +
      pick("Contractor", "team", factions) +
      pick(
        "Teams",
        "size",
        Array.from({ length: 8 }, (_, i) => i + 1 + " v " + (i + 1)),
        [1, 2, 3, 4, 5, 6, 7, 8],
      ) +
      pick("Bot skill", "skill", ["Recruit", "Regular", "Veteran"]) +
      (cfg.mode
        ? pick("Target", "goal", [30, 60, 90, 120], [30, 60, 90, 120])
        : pick(
            "Target",
            "limit",
            [10, 20, 40, 60, 100],
            [10, 20, 40, 60, 100],
          )) +
      pick("Duration", "time", ["3 min", "6 min", "10 min"], [3, 6, 10]) +
      pick("Modifier", "mod", [
        "Standard",
        "Double HP",
        "Sidearms only",
        "Fast movement",
      ]) +
      button("Deploy <i></i>››", start, "hot");
  if (p === "Settings") body = settings();
  if (["Career", "Loadouts", "Armory"].includes(p)) body = profile(p);
  ui.innerHTML =
    '<header><svg class=mark viewBox="0 0 60 50"><path d="M0 6H20L30 24L40 6H60L52 16H45L30 44L15 16H8ZM24 6H36L30 17Z"/></svg>FOB &nbsp; / &nbsp; 07 &nbsp; <b>•</b> &nbsp; Port Meridian<i></i><b>LV ' +
    level() +
    '</b><div>Operator<progress max=600 value="' +
    (cfg.xp % 600) +
    '"></progress></div> &nbsp; <b>◆ ' +
    cfg.cash +
    " CR</b></header><section>" +
    (p === "Home" ? body : "<h2>" + p + "</h2>" + body + back) +
    "</section><aside><small>" +
    region[cfg.team] +
    " &nbsp; / &nbsp; 0" +
    (cfg.slot + 1) +
    "</small><h3>" +
    factions[cfg.team] +
    "</h3>" +
    gear[kit()[0]].name +
    "</aside><footer><b>●</b> Local session<i></i>" +
    matchTitle() +
    " &nbsp; &nbsp; <b>V 0.4.0</b></footer>";
  if (p === "Play match") {
    ui.querySelector("section").classList.add("setup");
    const panel = ui.querySelector("aside");
    panel.className = "location";
    panel.innerHTML =
      "<small>" +
      (cfg.map
        ? "02 &nbsp; / &nbsp; Alpine rail depot &nbsp; • &nbsp; Dusk"
        : "01 &nbsp; / &nbsp; Port Meridian &nbsp; • &nbsp; Day") +
      "</small><h3>" +
      arenas[cfg.map] +
      "</h3><p>" +
      (cfg.mode
        ? "Hold the marked zone for 1 point per second. Contested zones pause scoring. The zone moves every 35 seconds."
        : "Each elimination scores a point. Reach the target or lead when the clock expires.") +
      "</p><div class=row>" +
      button("‹ &nbsp; " + arenas[1 - cfg.map] + " &nbsp; ›", () => {
        cfg.map = 1 - cfg.map;
        save();
        menu(p);
      }) +
      "</div>";
  }
}
function settings() {
  const tabs =
    "<div class=row>" +
    ["Gameplay", "Audio"]
      .map((title, i) =>
        button(
          title,
          () => {
            audioTab = !!i;
            menu(page);
          },
          audioTab === !!i ? "on" : "",
        ),
      )
      .join("") +
    "</div>";
  if (audioTab)
    return (
      tabs +
      slider("Master", "vol", 0, 100) +
      slider("Effects", "effects", 0, 100) +
      slider("Game cues", "cues", 0, 100) +
      slider("Ambience", "ambience", 0, 100) +
      slider("Menu music", "music", 0, 100) +
      button("Test stereo   ‹   Left  /  Right   ›", () => {
        mix.play("deck", { pan: -1 });
        setTimeout(() => mix.play("snow", { pan: 1 }), 390);
      })
    );
  return (
    tabs +
    slider("Field of view", "fov", 58, 100) +
    slider("Mouse", "sens", 5, 100) +
    slider("Motion", "motion", 0, 100) +
    pick("Graphics", "quality", ["Low", "Medium", "High"]) +
    "<p>WASD move · Shift sprint · Space jump<br>C crouch · Z prone · 1 / 2 switch · R reload<br>Left fire · Right aim · Tab scores · Esc pause</p>"
  );
}
const renderer = new T.WebGLRenderer({ canvas: $("world"), antialias: true }),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(48, 1, 0.025, 300),
  V = (...v) => new T.Vector3(...v);
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
function resize() {
  let w = innerWidth,
    h = innerHeight;
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, [0.7, 1, 1.6][cfg.quality]),
  );
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = cfg.quality > 0;
  hud.width = w;
  hud.height = h;
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}
window.onresize = resize;
resize();
const rand = Math.random,
  clamp = T.MathUtils.clamp,
  pi = Math.PI;
function texture(w, h, draw) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
function grit(c, w, h, n) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = rand() < 0.5 ? "#0002" : "#fff2";
    c.fillRect(rand() * w, rand() * h, 1 + rand() * 3, rand() * 3);
  }
}
const ground = texture(512, 512, (c, w, h) => {
  c.fillStyle = "#827f78";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 1200; i++) {
    c.fillStyle = "#352f2606";
    c.fillRect(rand() * w, rand() * h, rand() * 90, rand() * 40);
  }
  grit(c, w, h, 60000);
  for (let k = 0; k < 17; k++) {
    let x = rand() * w,
      y = rand() * h;
    c.strokeStyle = "#201d1a40";
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(x, y);
    for (let j = 0; j < 15; j++) {
      x += rand() * 13 - 5;
      y += rand() * 10 - 2;
      c.lineTo(x, y);
    }
    c.stroke();
  }
  for (let k of [12, 500])
    for (let j of [12, 500]) {
      c.fillStyle = "#33292066";
      c.beginPath();
      c.arc(k, j, 3, 0, pi * 2);
      c.fill();
    }
  c.strokeStyle = "#25231e88";
  c.strokeRect(0, 0, w, h);
});
ground.repeat.set(24, 24);
function grime(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [v, col] of [
    [0, "#090e18a0"],
    [0.09, "#21150d1a"],
    [0.35, "#33281a00"],
    [0.82, "#130c091c"],
    [1, "#150d09ae"],
  ])
    g.addColorStop(v, col);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 750; i++) {
    c.fillStyle = rand() > 0.48 ? "#38221367" : "#fff7e351";
    c.fillRect(
      rand() * w,
      (rand() > 0.5 ? 0 : h) + (rand() - 0.5) ** 5 * h * 6,
      rand() * 12,
      rand() * 4,
    );
  }
}
const wood = texture(512, 512, (c, w, h) => {
  c.fillStyle = "#bf9264";
  c.fillRect(0, 0, w, h);
  for (let k = 0; k < 8; k++) {
    c.fillStyle = k % 2 ? "#67462d57" : "#f5d3a337";
    c.fillRect(0, k * 64, w, 64);
    c.fillStyle = "#36231ac5";
    c.fillRect(0, k * 64, w, 3);
    c.fillStyle = "#ffe5b696";
    c.fillRect(0, k * 64 + 3, w, 2);
    for (let x of [53, 459]) {
      c.fillStyle = "#332514";
      c.beginPath();
      c.arc(x, k * 64 + 32, 3, 0, pi * 2);
      c.fill();
    }
  }
  for (let j = 0; j < 2400; j++) {
    c.fillStyle = rand() > 0.52 ? "#241a111d" : "#f6dfb61c";
    c.fillRect(rand() * w, rand() * h, rand() * 145, rand() * 3);
  }
  c.fillStyle = "#241c17ac";
  c.font = "bold 41px monospace";
  c.fillText("↑↑  07", 65, 410);
  c.fillStyle = "#e4dcc4";
  c.fillRect(290, 80, 120, 59);
  c.fillStyle = "#21262a";
  for (let x = 299; x < 400; x += rand() * 6 + 2)
    c.fillRect(x, 87, 1 + rand() * 3, 23);
  c.font = "bold 14px monospace";
  c.fillText("GFA  073-19", 300, 130);
  grit(c, w, h, 18000);
  grime(c, w, h);
});
const concrete = texture(1024, 256, (c, w, h) => {
  c.fillStyle = "#b3b3ac";
  c.fillRect(0, 0, w, h);
  for (let k = 0; k < 10; k++) {
    c.fillStyle = "#353633";
    c.fillRect((k * w) / 10, 0, 2, h);
    for (let j = 0; j < 4; j++)
      for (let x of [12, 91]) c.fillRect(x + (k * w) / 10, 24 + j * 62, 3, 4);
  }
  c.fillStyle = "#4d5153";
  c.fillRect(0, 191, w, 65);
  c.fillStyle = "#ffa91e";
  c.fillRect(0, 186, w, 5);
  grit(c, w, h, 45000);
  grime(c, w, h);
});
const stripes = texture(256, 64, (c, w, h) => {
  c.fillStyle = "#232321";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#ffc149";
  c.transform(1, 0, -0.6, 1, 0, 0);
  for (let i = 0; i < 330; i += 64) c.fillRect(i, 0, 32, h);
  grit(c, w, h, 3200);
});
const metal = texture(1024, 256, (c, w, h) => {
  c.fillStyle = "#ededed";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += 32) {
    c.fillStyle = "#bbb";
    c.fillRect(i, 7, 16, 242);
    c.fillStyle = "#777";
    c.fillRect(i, 7, 4, 242);
    c.fillStyle = "#fff";
    c.fillRect(i + 16, 7, 3, 242);
  }
  c.fillStyle = "#333";
  c.fillRect(0, 243, w, 6);
  c.fillRect(0, 4, w, 5);
  for (let i = 0; i < 300; i++) {
    c.fillStyle = "#24170522";
    c.fillRect(rand() * w, 0, rand() * 6, rand() ** 4 * 160);
  }
  c.fillStyle = "#2e333670";
  c.fillRect(37, 60, 437, 98);
  c.fillStyle = "white";
  c.font = "italic bold 72px Arial";
  c.fillText("MERIDIAN", 60, 132);
  c.font = "bold 17px monospace";
  c.fillText("MCPU 001275  4", 832, 43);
  c.font = "bold 14px monospace";
  for (const [i, line] of [
    "45G1   /   07",
    "PORT MERIDIAN",
    "FREIGHT   DIV",
  ].entries())
    c.fillText(line, 832, 68 + i * 18);
  c.fillStyle = "#20201cd0";
  c.fillRect(832, 157, 104, 44);
  c.fillStyle = "#fff";
  c.fillText("CAUTION", 843, 175);
  c.fillText("HIGH CUBE", 843, 192);
  grit(c, w, h, 21000);
  grime(c, w, h);
});
const sky = texture(2048, 1024, (c, w, h) => {
  let g = c.createLinearGradient(0, 130, 0, 540);
  ["#254b69", "#54809a", "#a2bdc6", "#ffe0ae", "#ffb168"].forEach((v, i) =>
    g.addColorStop(i / 4, v),
  );
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 75; i++) {
    let x = rand() * w,
      y = rand() * 180 + 300;
    for (let j = 0; j < 80; j++) {
      c.fillStyle = "#fff6d808";
      c.beginPath();
      c.ellipse(
        x + rand() * 160,
        y + rand() * 10,
        rand() * 70,
        rand() * 12,
        0,
        0,
        7,
      );
      c.fill();
    }
  }
});
let blocks = [],
  depot;
const yard = new T.Group(),
  base = new T.Group(),
  cube = new T.BoxGeometry(),
  mats = new Map();
scene.add(yard, base);
function box(parent, x, y, z, w, h, d, color, map = null, rot = 0) {
  let key = color + ":" + (map?.uuid || "");
  if (!mats.has(key))
    mats.set(key, new T.MeshStandardMaterial({ color, map, roughness: 0.83 }));
  let o = new T.Mesh(cube, mats.get(key));
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  o.rotation.z = rot;
  o.castShadow = o.receiveShadow = true;
  parent.add(o);
  return o;
}
function batch(root) {
  let sets = new Map();
  for (let m of [...root.children])
    if (m.isMesh && m.geometry === cube) {
      m.updateMatrix();
      let a = sets.get(m.material) || [];
      a.push(cube.clone().applyMatrix4(m.matrix));
      sets.set(m.material, a);
      root.remove(m);
    }
  for (let [mat, a] of sets) {
    let o = new T.Mesh(mergeGeometries(a), mat);
    o.castShadow = o.receiveShadow = true;
    root.add(o);
  }
}
const sun = new T.DirectionalLight(0xffe1b1, 3.05),
  rim = new T.DirectionalLight(0xffbd6c, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.019;
sun.shadow.bias = -0.00015;
scene.add(sun, new T.HemisphereLight(0xd3e7ff, 0xc4a994, 1.62), rim);
rim.position.set(3, 2, -4);
const dome = new T.Mesh(
  new T.SphereGeometry(180, 32, 24),
  new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false }),
);
scene.add(dome);
scene.fog = new T.FogExp2(0xf7d4ae, 0.014);
function lighting(game) {
  const winter = game && cfg.map === 1;
  dome.material.map = winter ? depot.sky : sky;
  sun.color.setHex(winter ? 0xbad7ff : 0xffe1b1);
  sun.intensity = winter ? 1.75 : 3.05;
  rim.color.setHex(winter ? 0xff965d : 0xffbd6c);
  scene.fog.color.setHex(winter ? 0x91aecf : 0xf7d4ae);
  let s = game ? 36 : 6;
  Object.assign(sun.shadow.camera, {
    left: -s,
    right: s,
    bottom: -s,
    top: s,
    far: 120,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.position.set(-24, game ? 29 : 22, 21);
  rim.intensity = winter ? 1.1 : game ? 0.5 : 4;
  scene.fog.density = winter ? 0.016 : game ? 0.012 : 0.047;
  yard.visible = game;
  base.visible = !game;
}
const colors = [0xb64c32, 0x386982, 0x647760, 0xcb8b35, 0x46596a];
function container(root, x, z, turn, col, y = 0) {
  let g = new T.Group();
  root.add(g);
  g.position.set(x, y, z);
  g.rotation.y = turn ? pi / 2 : 0;
  box(g, 0, 1.5, 0, 8, 3, 3, colors[col], metal);
  for (let s of [-1, 1]) {
    box(g, 4 * s, 1.5, 0, 0.03, 2.92, 2.98, colors[col], concrete);
    for (let f of [-1, 1]) {
      box(g, 3.96 * s, 1.5, 1.47 * f, 0.12, 3, 0.11, 0x394044);
      for (let y of [0.11, 2.89]) {
        box(g, 3.92 * s, y, 1.46 * f, 0.19, 0.2, 0.14, 0x565856);
        box(g, 3.41 * s, y, 1.51 * f, 0.77, 0.14, 0.026, 0xffffff, stripes);
      }
      for (let y of [0.36, 1.49, 2.63])
        box(g, 4.024 * s, y, f * 0.76, 0.062, 0.065, 1.43, colors[col]);
    }
    for (let j of [-1.35, -0.25, 0.25, 1.35]) {
      box(g, s * 4.04, 1.5, j, 0.08, 2.9, 0.066, 0xb5b2a3);
      box(g, s * 4.07, 1, j, 0.09, 0.1, 0.33, 0x414448);
    }
  }
  for (let m of [...g.children]) root.attach(m);
  root.remove(g);
}
function obstacle(x, z, w, d, h) {
  blocks.push({ x, z, w: w / 2, d: d / 2, h });
  box(
    yard,
    x,
    h / 2,
    z,
    w,
    h,
    d,
    h === 1.25 ? 0xffffff : 0xacaeaf,
    h === 1.25 ? wood : concrete,
  );
}
for (let s of [-1, 1]) {
  obstacle(18.5 * s, 0, 1, 50, 5);
  obstacle(0, 25.5 * s, 38, 1, 5);
  for (let [a, b, r, c, stack] of [
    [0, 17, 0, 1, 1],
    [-12, 16, 1, 0],
    [11, 13, 0, 3],
    [5, 8, 1, 2, 1],
    [-6, 9, 0, 4],
    [-13, 3, 1, 1, 1],
    [3, 1.8, 0, 0],
  ]) {
    let x = a * s,
      z = b * s;
    container(yard, x, z, r, s === 1 ? c : (c + 2) % 5);
    if (stack) container(yard, x, z, r, (c + 3) % 5, 3);
    blocks.push({ x, z, w: r ? 1.5 : 4, d: r ? 4 : 1.5, h: stack ? 6 : 3 });
  }
  for (let [a, b] of [
    [10, 5],
    [-6, 5],
    [14, 19],
    [0, 12],
    [-7, 20],
    [15, -6],
  ]) {
    let x = a * s,
      z = b * s;
    obstacle(x, z, 2, 2, 1.25);
    for (let k of [-0.78, 0.78])
      box(yard, x + k, 0.63, z, 0.14, 1.3, 2.06, 0x393c39);
  }
  for (let j = -24; j < 25; j += 4)
    box(yard, s * 8, 0.008, j, 0.14, 0.01, 2.6, 0xe4b557);
}
for (let root of [base, yard]) {
  box(root, 0, -0.11, 0, 120, 0.22, 120, 0xffffff, ground);
  let home = root === base;
  for (let i = 0; i < 34; i++) {
    let a = i * 2.4,
      r = home ? 43 : 76;
    let m = new T.Mesh(
      new T.ConeGeometry(18, 10 + rand() * 23, 6),
      new T.MeshLambertMaterial({ color: 0x576572 }),
    );
    m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    root.add(m);
  }
  for (let side of [-1, 1]) {
    let x = side * (home ? 9 : 24),
      z = home ? -13 : side * 17;
    box(root, x, 3, z, 10, 6, 12, 0x626d70, concrete);
    box(root, x, 6, z, 11, 0.35, 13, 0x32383a);
    for (let i = -4; i <= 4; i++)
      box(root, x + i, 4.7, z + 6.02, 0.84, 1.1, 0.1, 0x192935);
    for (let j = -1; j < 2; j++) {
      let a = home ? side * 6 : side * 19,
        b = home ? -9 + j * 9 : j * 20;
      box(root, a, 5, b, 0.15, 10, 0.15, 0x41464a);
      for (let k = -1; k < 2; k++)
        for (let l = 0; l < 2; l++)
          box(root, a + k * 0.64, 10 + l * 0.54, b, 0.58, 0.48, 0.3, 0xffeed6);
    }
  }
  for (let s of [-1, 1]) {
    let x = home ? s * 4 : s * 12,
      z = home ? -22 : s * 32;
    for (let j of [-1, 1]) {
      box(root, x + j, 7, z, 0.24, 14, 0.28, 0xb55a2d);
      box(root, x, 14 + j * 0.54, z, 26, 0.18, 0.4, 0xcc7036);
    }
    for (let i = -12; i <= 12; i++)
      box(
        root,
        x + i,
        14,
        z,
        0.12,
        1.5,
        0.16,
        0xbd5e2c,
        null,
        i % 2 ? 0.76 : -0.76,
      );
    box(root, x + 6, 10, z, 0.06, 8, 0.06, 0x363b39);
    box(root, x + 6, 6, z, 1, 0.35, 0.4, 0x363b39);
    box(root, x + 6, 6.04, z, 0.94, 0.24, 0.43, 0xffffff, stripes);
    box(root, x + 1.8, 13.2, z, 2.25, 1.32, 1.5, 0xd28941);
    box(root, x + 1.8, 13.39, z, 2.32, 0.65, 1.54, 0x2e424d);
    for (const side of [-1, 1]) {
      box(
        root,
        x + side * 5,
        15.81,
        z,
        10.4,
        0.058,
        0.06,
        0x49403c,
        null,
        -side * 0.24,
      );
      for (let j = 0; j < 5; j++)
        box(
          root,
          x,
          1.45 + j * 2.7,
          z,
          0.15,
          3.45,
          0.14,
          0xa44f28,
          null,
          j % 2 ? 0.65 : -0.65,
        );
    }
    box(root, x, 15.5, z, 0.37, 3.13, 0.39, 0xb55a2d);
  }
}
for (let i = 0; i < 2; i++) container(base, -6, -5, 0, i, i * 3);
container(base, 6, -3, 1, 2);
container(base, 5, -9, 0, 0);
for (let s of [-1, 1]) box(base, s * 1.64, 0.006, 0, 0.075, 0.01, 22, 0xeaa342);
for (let b of blocks)
  if (b.h === 1.25) {
    for (let y of [0.08, 1.17])
      box(yard, b.x, y, b.z, 2.08, 0.14, 2.09, 0x956e4c);
    for (let s of [-1, 1]) {
      box(yard, b.x + s * 0.96, 0.62, b.z, 0.16, 1.16, 2.08, 0x735237);
      for (let f of [-1, 1])
        for (let y of [0.09, 1.17]) {
          box(
            yard,
            b.x + 0.927 * f,
            y,
            b.z + s * 1.05,
            0.242,
            0.146,
            0.033,
            0x3b4141,
          );
          box(
            yard,
            b.x + 0.91 * f,
            y,
            b.z + s * 1.07,
            0.032,
            0.032,
            0.019,
            0xc4b39f,
          );
        }
      box(
        yard,
        b.x,
        0.62,
        b.z + s * 1.01,
        2.03,
        0.13,
        0.06,
        0x745337,
        null,
        s * 0.47,
      );
    }
  }
box(base, -1.88, 2, -4, 0.045, 4, 0.045, 0x48484a);
let flagMap = texture(512, 256, (c) => {
  c.fillStyle = "#213542";
  c.fillRect(0, 0, 512, 256);
  c.fillStyle = "#ffaf2d";
  c.fillRect(0, 232, 512, 14);
  c.font = "bold italic 112px Arial";
  c.fillText("FOB 07", 46, 159);
});
const flag = new T.Mesh(
  new T.PlaneGeometry(1.94, 1, 28, 6),
  new T.MeshStandardMaterial({ map: flagMap, side: T.DoubleSide }),
);
flag.position.set(-0.91, 2.95, -4);
base.add(flag);
let shadowMap = texture(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#080709b8");
  g.addColorStop(1, "#0000");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
const shadowGeo = new T.PlaneGeometry(1.32, 0.87),
  shadowMat = new T.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    depthWrite: false,
  });
// A single baked contact layer ties the stacks to the concrete even on Low.
const contactMap = texture(1024, 1024, (c, w, h) => {
  c.translate(w / 2, h / 2);
  c.scale(w / 40, h / 54);
  c.fillStyle = "#100e0c";
  c.shadowColor = "#100e0c";
  c.shadowBlur = 24;
  for (const b of blocks) c.fillRect(b.x - b.w, b.z - b.d, b.w * 2, b.d * 2);
  c.shadowBlur = 7;
  for (const b of blocks) c.fillRect(b.x - b.w, b.z - b.d, b.w * 2, b.d * 2);
});
const contact = new T.Mesh(
  new T.PlaneGeometry(40, 54),
  new T.MeshBasicMaterial({
    map: contactMap,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
  }),
);
contact.rotation.x = -pi / 2;
contact.position.y = 0.005;
yard.add(contact);
for (let s of [-1, 1]) {
  for (let j = -6; j <= 6; j++) {
    box(yard, s * 18, 2.53, j * 4, 0.23, 5.14, 0.26, 0x4c5457);
    box(yard, j * 2.94, 2.53, s * 25, 0.2, 5.14, 0.2, 0x4c5457);
  }
  const panel = texture(768, 192, (c, w, h) => {
    c.fillStyle = "#18252b";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffbc3b";
    c.fillRect(0, 0, 190, h);
    c.fillStyle = "#202628";
    c.font = "bold 125px Arial";
    c.fillText(s > 0 ? "01" : "02", 23, 140);
    c.fillStyle = "#fff7e1";
    c.font = "bold 70px Arial";
    c.fillText("FREIGHT  07", 229, 104);
    c.fillStyle = "#ffbc3b";
    c.font = "bold 26px monospace";
    c.fillText(
      s > 0 ? "SOUTH GATE   //   MERIDIAN" : "NORTH GATE   //   MERIDIAN",
      234,
      150,
    );
    grit(c, w, h, 10000);
    grime(c, w, h);
  });
  box(yard, 0, 3.62, s * 24.77, 8, 2, 0.11, 0xffffff, panel);
  for (let j of [-1, 1]) {
    box(yard, j * 10, 0.014, s * 20.4, 6.5, 0.01, 0.086, 0xffb83c);
    box(yard, j * 13.25, 0.014, s * 21.92, 0.085, 0.01, 3.1, 0xffb83c);
  }
}
batch(yard);
const freight = { root: new T.Group(), solids: blocks };
freight.root.add(...yard.children);
yard.add(freight.root);
batch(base);
let dust = new T.Points(
  new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 2100 }, () => rand() * 12 - 6),
      3,
    ),
  ),
  new T.PointsMaterial({
    color: 0xffdd8a,
    size: 0.014,
    transparent: true,
    opacity: 0.65,
  }),
);
base.add(dust);
const free = (x, z, r = 0.36, h = 0) =>
  Math.abs(x) < 18 - r &&
  Math.abs(z) < 25 - r &&
  !blocks.some(
    (b) =>
      b.h > h && Math.abs(x - b.x) < b.w + r && Math.abs(z - b.z) < b.d + r,
  );
function move(a, x, z) {
  if (free(a.x + x, a.z, 0.34, a.y)) a.x += x;
  if (free(a.x, a.z + z, 0.34, a.y)) a.z += z;
}
let yaw = 0,
  pitch = 0,
  stance = 0,
  ads = 0,
  bob = 0,
  sprint = false,
  sprintBlend = 0;
let stride = 0,
  lean = 0,
  settle = 0,
  lookX = 0,
  lookY = 0,
  breath = 0;
function surfaceAt(a) {
  if (!cfg.map || a.y > 0) return "deck";
  return Math.abs(Math.abs(a.x) - 6) < 1.45 ? "rail" : "snow";
}
function footstep(a, side) {
  const pitch = side === 1 ? 0.957 : 1.045;
  if (a === player)
    mix.play(surfaceAt(a), {
      gain: stance === 2 ? 0.17 : stance ? 0.36 : sprint ? 0.88 : 0.64,
      pitch,
      pan: side * 0.12,
    });
  else if (distance(a, player) < 17) spatial(surfaceAt(a), a, 0.63, pitch);
}
function walk(dt) {
  let a = player,
    x = +!!keys.KeyD - !!keys.KeyA,
    z = +!!keys.KeyS - !!keys.KeyW;
  sprint = !!(keys.ShiftLeft && z < 0 && !stance && !keys.aim && !keys.fire);
  sprintBlend = T.MathUtils.damp(
    sprintBlend,
    sprint && a.grounded ? 1 : 0,
    12,
    dt,
  );
  let speed =
    (sprint ? 7 : stance === 1 ? 2.8 : stance === 2 ? 1.35 : 4.6) *
    (cfg.mod === 3 ? 1.35 : 1) *
    (1 - ads * 0.42);
  // Capture world-space velocity on takeoff. Looking around never steers a jump.
  if (a.grounded) {
    let m = speed / Math.max(1, Math.hypot(x, z));
    a.vx = (x * Math.cos(yaw) - z * Math.sin(yaw)) * m;
    a.vz = (x * Math.sin(yaw) + z * Math.cos(yaw)) * m;
    if (keys.Space && !stance) {
      a.vy = 7.65;
      a.grounded = false;
      mix.play("cloth");
    }
  }
  const oldX = a.x,
    oldZ = a.z;
  move(a, a.vx * dt, a.vz * dt);
  if (!a.grounded && dt > 0) {
    if (a.x === oldX) a.vx = 0;
    if (a.z === oldZ) a.vz = 0;
  }
  a.eye += ([1.68, 1.13, 0.47][stance] - a.eye) * Math.min(1, dt * 13);
  let floor = 0;
  for (let b of blocks)
    if (Math.abs(a.x - b.x) < b.w + 0.34 && Math.abs(a.z - b.z) < b.d + 0.34)
      floor = b.h;
  a.vy -= 21 * dt;
  a.y += a.vy * dt;
  const airborne = !a.grounded;
  a.grounded = a.y <= floor && a.vy <= 0;
  settle *= Math.exp(-dt * 11);
  if (a.grounded) {
    if (airborne && a.vy < -2) {
      settle = Math.min(1, -a.vy / 8);
      mix.play("land", { gain: settle });
      mix.play(surfaceAt({ ...a, y: floor }), {
        gain: settle * 0.83,
        pitch: 0.82,
      });
    }
    a.y = floor;
    a.vy = 0;
  }
  const travel = Math.hypot(a.x - oldX, a.z - oldZ);
  const moving = a.grounded && travel > 0.00001;
  if (moving) {
    const old = Math.floor(bob / pi);
    bob += (pi * travel) / (sprint ? 1.73 : stance ? 0.94 : 1.42);
    if (Math.floor(bob / pi) !== old) footstep(a, old % 2 ? 1 : -1);
  }
  stride = T.MathUtils.damp(
    stride,
    moving ? (sprint ? 1.32 : stance ? 0.51 : 1) : 0,
    13,
    dt,
  );
  lean = T.MathUtils.damp(lean, moving ? x : 0, 10, dt);
  breath += dt * (sprint ? 3.5 : 1.94);
  const bounce =
    (-Math.cos(bob * 2) * stride * 0.014 - settle * 0.028) * cfg.motion * 0.01;
  cam.position.set(a.x, a.y + a.eye + bounce * (1 - ads), a.z);
  cam.rotation.set(pitch, -yaw, 0, "YXZ");
  cam.fov = cfg.fov - ads * 21;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}
const gear = [
  ["Vanguard", "Rifle", 1, 0, 30, 0.106, 31, 1.8],
  ["Jackal", "Rifle", 5, 750, 26, 0.134, 38, 2],
  ["Relay", "SMG", 1, 0, 32, 0.081, 24, 1.55],
  ["Kite", "SMG", 3, 450, 25, 0.067, 22, 1.48],
  ["Slate", "Sidearm", 1, 0, 14, 0.19, 34, 1.22],
  ["Vesper", "Sidearm", 4, 540, 18, 0.155, 30, 1.36],
  ["Standard", "Mod", 1, 0],
  ["Quick change", "Mod", 2, 300],
  ["Focus", "Mod", 6, 880],
].map(([name, type, l, c, cap, delay, power, reload]) => ({
  name,
  type,
  l,
  c,
  cap,
  delay,
  power,
  reload,
}));
const models = {},
  view = new T.Scene(),
  eyeCam = new T.PerspectiveCamera(63, 1, 0.015, 5),
  rig = new T.Group(),
  spark = new T.PointLight(0xff9222, 0, 1.4);
view.add(rig, spark, new T.HemisphereLight(0xf1efff, 0xbcb2a5, 1.8));
let keyLight = new T.DirectionalLight(0xffe6ca, 2.1);
keyLight.position.set(-1, 3, 1);
view.add(keyLight);
// Two small tiling textures shared across the entire cast and first-person view.
const finishMap = texture(512, 512, (c, w, h) => {
  c.fillStyle = "#c6c6c6";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 480; i++) {
    c.fillStyle = i % 2 ? "#080d1410" : "#fff1";
    c.fillRect(rand() * w, rand() * h, rand() * 94, rand() * 6);
  }
  for (let i = 0; i < 1550; i++) {
    let x = rand() * w,
      y = rand() * h;
    c.strokeStyle = i % 3 ? "#10192144" : "#ffffffa8";
    c.lineWidth = rand() * 0.9;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + rand() ** 4 * 30, y + rand() * 7 - 3);
    c.stroke();
  }
  grit(c, w, h, 46000);
});
const fabricMap = texture(512, 512, (c, w, h) => {
  c.fillStyle = "#bababa";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 190; i++) {
    let x = rand() * w,
      y = rand() * h;
    c.fillStyle = ["#16161675", "#fff7", "#5f5f5fa6", "#3636367f"][i % 4];
    c.beginPath();
    for (let k = 0; k < 16; k++) {
      let u = Math.round(x / 6) * 6,
        v = Math.round(y / 6) * 6;
      for (let dx of [0, -512, 512])
        for (let dy of [0, -512, 512]) c.rect(u + dx, v + dy, 15, 10);
      x += (rand() - 0.48) * 26;
      y += (rand() - 0.5) * 17;
    }
    c.fill();
  }
  grit(c, w, h, 48000);
});
const unitMaterial = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.74,
});
unitMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.wearTex = { value: finishMap };
  shader.uniforms.weaveTex = { value: fabricMap };
  const shared = "varying vec3 localPoint; varying vec2 finishStyle;\n";
  shader.vertexShader =
    shared +
    "attribute vec2 surface;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n localPoint=position; finishStyle=surface;",
    );
  shader.fragmentShader =
    shared +
    "uniform sampler2D wearTex; uniform sampler2D weaveTex;\n" +
    shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `
    #include <color_fragment>
    vec2 detailUV=localPoint.xy+localPoint.z*vec2(.63,-.87);
    float fleck=texture2D(wearTex,detailUV*4.).r;
    float camo=texture2D(weaveTex,detailUV*1.85).r;
    float enamel=step(.5,finishStyle.x)*(1.-step(1.5,finishStyle.x));
    float lens=step(2.5,finishStyle.x);
    float pattern=step(1.5,finishStyle.x)*(1.-lens);
    diffuseColor.rgb*=mix(.69+.56*fleck,.52+1.23*camo,pattern);
    diffuseColor.rgb+=enamel*(finishStyle.y*.045+max(fleck-.72,0.)*.12);
    float heightBand=localPoint.y-1.70-abs(localPoint.x)*.10;
    float horizon=smoothstep(-.007,.004,heightBand);
    float glint=exp(-abs(heightBand-.003)*460.);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(.28+1.6*horizon)+vec3(.45,.38,.25)*glint,lens);
    `,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `
    #include <roughnessmap_fragment>
    roughnessFactor=mix(.82,.50+.12*fleck,enamel);
    roughnessFactor=mix(roughnessFactor,.22,lens);
    `,
      );
};
const labels = gear.slice(0, 6).map(({ name }, i) => {
  const map = texture(512, 128, (c, w, h) => {
    c.fillStyle = "#171e22";
    c.fillRect(0, 0, w, h);
    c.fillStyle = [
      "#f0bc64",
      "#fa9656",
      "#86dccc",
      "#ffc14a",
      "#dfc188",
      "#f49570",
    ][i];
    c.fillRect(27, 26, 12, 76);
    c.font = "bold 50px Arial";
    c.fillText(name.toUpperCase(), 61, 65);
    c.fillStyle = "#a8b0ae";
    c.font = "bold 24px monospace";
    c.fillText("GFA   /   SERIES   0" + (i + 1), 63, 101);
    for (let x = 383; x < 483; x += 4 + rand() * 8)
      c.fillRect(x, 32, 2 + rand() * 4, 66);
    grit(c, w, h, 2300);
  });
  const plate = new T.Mesh(
    new T.PlaneGeometry(i < 4 ? 0.065 : 0.051, i < 4 ? 0.016 : 0.013),
    new T.MeshStandardMaterial({ map, roughness: 0.59 }),
  );
  plate.rotation.y = -pi / 2;
  plate.position.set(i < 4 ? -0.0767 : -0.0252, i < 4 ? 0.069 : 0.011, 0);
  return plate;
});
function prep(root) {
  for (let obj of root.children) {
    const prop = gear.slice(0, 6).some((g) => g.name === obj.name);
    let chunks = [];
    obj.updateMatrixWorld(true);
    obj.traverse((o) => {
      if (o.isMesh) {
        let g = o.geometry.clone().applyMatrix4(o.matrixWorld);
        for (let attr of Object.keys(g.attributes))
          if (!["position", "normal"].includes(attr)) g.deleteAttribute(attr);
        let n = g.attributes.position.count,
          col = new Float32Array(n * 3);
        let tint = new T.Color("#" + o.material.name);
        const surface = new Float32Array(n * 2),
          normal = g.attributes.normal;
        const style = prop
          ? 1
          : ["97896C", "58677B", "635F50"].includes(o.material.name)
            ? 2
            : ["BD6321", "477B93"].includes(o.material.name)
              ? 3
              : 0;
        for (let j = 0; j < n; j++) {
          const facing = Math.max(
            Math.abs(normal.getX(j)),
            Math.abs(normal.getY(j)),
            Math.abs(normal.getZ(j)),
          );
          surface[j * 2] = style;
          surface[j * 2 + 1] = facing < 0.93 ? 1 : 0;
          tint.toArray(col, 3 * j);
        }
        g.setAttribute("surface", new T.BufferAttribute(surface, 2));
        g.setAttribute("color", new T.BufferAttribute(col, 3));
        chunks.push(g);
      }
    });
    let mesh = new T.Mesh(mergeGeometries(chunks), unitMaterial);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.geometry.computeBoundingBox();
    models[obj.name] = mesh;
    // Cache both sleeve palettes once. Gloves keep their neutral colors.
    if (obj.name.startsWith("Hand")) {
      const variant = mesh.clone();
      variant.geometry = mesh.geometry.clone();
      const { color, surface } = variant.geometry.attributes;
      const cloth = new T.Color(0x58677b);
      for (let j = 0; j < color.count; j++)
        if (surface.getX(j) === 2) color.setXYZ(j, cloth.r, cloth.g, cloth.b);
      models["Volk" + obj.name] = variant;
    }
  }
}
let slot = 0,
  ammo = [],
  cool = 0,
  reload = 0,
  kick = 0,
  swap = 0,
  flash = 0;
const gun = () => gear[kit()[slot]];
function equip(s) {
  if (cfg.mod === 2) s = 1;
  slot = s;
  swap = 0.26;
  reload = 0;
  flash = 0;
  mix.play("draw", { pitch: slot ? 1.14 : 0.93, gain: 0.82 });
  rig.clear();
  let m = models[gun().name].clone();
  m.add(labels[kit()[slot]]);
  m.rotation.y = pi / 2;
  rig.add(m);
  for (let l of ["L", "R"]) {
    let h = models[(cfg.team ? "VolkHand" : "Hand") + l].clone();
    h.position.set(
      l === "L" ? -0.03 : 0.015,
      l === "L" ? -0.014 : slot ? -0.046 : 0,
      l === "L" ? (slot ? -0.065 : -0.246) : 0.012,
    );
    h.userData.rest = h.position.clone();
    rig.add(h);
  }
}
function refill() {
  if (ammo[slot] < gun().cap && !reload && !swap) {
    reload = gun().reload * (kit()[2] === 7 ? 0.72 : 1);
    mix.play("cloth");
  }
}
function hands(dt) {
  let g = gun(),
    a = player;
  cool -= dt;
  swap = Math.max(0, swap - dt);
  flash -= dt;
  kick *= Math.exp(-dt * 18);
  const duration = g.reload * (kit()[2] === 7 ? 0.72 : 1);
  if (reload) {
    const prev = reload;
    reload = Math.max(0, reload - dt);
    if (prev > duration * 0.78 && reload <= duration * 0.78)
      mix.play("clack", { pitch: 0.82 });
    if (prev > duration * 0.38 && reload <= duration * 0.38) mix.play("snap");
    if (prev > duration * 0.19 && reload <= duration * 0.19)
      mix.play("clack", { pitch: 1.28, gain: 0.66 });
    if (!reload) {
      ammo[slot] = g.cap;
    }
  }
  ads += ((keys.aim && !reload && !swap ? 1 : 0) - ads) * Math.min(1, dt * 16);
  if ((keys.fire || keys.tap) && cool <= 0 && !reload && !swap) {
    keys.tap = false;
    if (!ammo[slot]) refill();
    else {
      ammo[slot]--;
      cool = Math.max(-dt, cool) + g.delay;
      flash = 0.05;
      kick = 0.065;
      mix.play("fire" + kit()[slot], { gain: 0.84 });
      let spread = (1 - ads) * (0.013 + (sprint ? 0.02 : 0)) + 0.0004;
      let dir = cam.getWorldDirection(V());
      dir.x += (rand() - 0.5) * spread;
      dir.y += (rand() - 0.5) * spread;
      dir.z += (rand() - 0.5) * spread;
      shoot(a, cam.position, dir.normalize(), g.power);
      pitch = clamp(pitch + 0.008 * (kit()[2] === 8 ? 0.55 : 1), -1.48, 1.48);
      if (slot) keys.fire = false;
    }
  }
  const progress = 1 - reload / duration,
    smooth = T.MathUtils.smoothstep;
  const turn = smooth(progress, 0, 0.24) * (1 - smooth(progress, 0.69, 1));
  const reach =
    smooth(progress, 0.13, 0.38) * (1 - smooth(progress, 0.48, 0.675));
  const draw = smooth(swap, 0, 0.26);
  const hand = rig.children[1];
  hand.position.copy(hand.userData.rest);
  hand.position.y -= reach * 0.31;
  hand.position.x -= reach * 0.066;
  hand.position.z += reach * 0.11;
  hand.rotation.set(reach * 0.62, reach * 0.19, -reach * 0.47);
  const motion = cfg.motion * 0.01 * (1 - ads);
  lookX *= Math.exp(-dt * 13);
  lookY *= Math.exp(-dt * 13);
  const swing = Math.sin(bob) * stride;
  const lift = -Math.cos(bob * 2) * stride;
  const drop = settle * 0.058 + clamp(a.vy * 0.004, -0.025, 0.028);
  rig.position.set(
    (1 - ads) * 0.201 +
      motion * (swing * 0.015 - lean * 0.013 - lookX * 0.28) -
      turn * 0.055 +
      draw * 0.06,
    -0.19 +
      ads * (slot ? 0.105 : 0.074) -
      draw * 0.31 -
      turn * 0.052 +
      motion * (lift * 0.009 + Math.sin(breath) * 0.0035 - drop + lookY * 0.2),
    -(slot ? 0.47 : 0.38) +
      ads * 0.084 +
      kick * 0.47 +
      turn * 0.032 +
      draw * 0.055,
  );
  rig.rotation.set(
    kick -
      draw * 0.37 +
      turn * 0.18 -
      sprintBlend * 0.32 +
      motion * (lift * 0.011 - drop + lookY),
    0.07 * (1 - ads) + motion * (lookX + swing * 0.015) - turn * 0.26,
    turn * 0.69 -
      draw * 0.5 -
      sprintBlend * 0.27 +
      motion * (lean * 0.094 + swing * 0.027),
  );
  spark.position.copy(tip(rig.children[0]));
  spark.intensity = Math.max(0, flash * 10.4);
  eyeCam.aspect = cam.aspect;
  eyeCam.updateProjectionMatrix();
}
// All six exported props point along local +X.
function tip(mesh) {
  return mesh.localToWorld(V(mesh.geometry.boundingBox.max.x, 0.006, 0));
}
const upAxis = V(0, 1, 0);
function armSection(mesh, start, end) {
  const delta = end.clone().sub(start);
  const length = delta.length();
  const bind = new T.Matrix4()
    .compose(
      start,
      new T.Quaternion().setFromUnitVectors(upAxis, delta.normalize()),
      V(1, length, 1),
    )
    .invert();
  mesh.matrixAutoUpdate = false;
  return (from, to) => {
    delta.subVectors(to, from);
    mesh.scale.y = delta.length();
    mesh.quaternion.setFromUnitVectors(upAxis, delta.normalize());
    mesh.matrix.compose(from, mesh.quaternion, mesh.scale).multiply(bind);
    mesh.matrixWorldNeedsUpdate = true;
  };
}
function attachArms(root, name, item, id) {
  const arms = [];
  for (const s of [-1, 1]) {
    const prefix = name + (s < 0 ? "L" : "R");
    const [upper, lower, glove] = ["Upper", "Lower", "Glove"].map((part) =>
      models[prefix + part].clone(),
    );
    root.add(upper, lower, glove);
    const shoulder = V(s * 0.218, 1.438, 0),
      elbow = V(s * 0.352, 1.074, 0.082);
    const hand = s < 0 ? V(-0.074, 1.156, 0.328) : V(0.211, 1.119, 0.322);
    const upperPose = armSection(upper, shoulder, elbow),
      lowerPose = armSection(lower, elbow, hand);
    const grip =
      s < 0
        ? V(0, -0.101, 0.023)
        : id >= 4
          ? V(0.046, -0.105, -0.03)
          : V(
              Math.min(0.28, item.geometry.boundingBox.max.x * 0.63),
              -0.067,
              -0.02,
            );
    arms.push((blend) => {
      const wrist = grip.clone().applyMatrix4(item.matrix);
      const joint = elbow.clone().lerp(V(s * 0.345, 1.19, 0.254), blend);
      upperPose(shoulder, joint);
      lowerPose(joint, wrist);
      glove.quaternion.copy(item.quaternion);
      glove.position
        .copy(wrist)
        .sub(hand.clone().applyQuaternion(glove.quaternion));
    });
  }
  root.item = item;
  root.pose = (blend, elevation, recoil) => {
    item.position.set(
      -0.077 - 0.042 * blend,
      1.261 + 0.264 * blend,
      0.303 + blend * (id >= 4 ? 0.22 : 0.064) - recoil * 0.45,
    );
    item.rotation.set(
      0,
      -pi * 0.5 * blend,
      -0.245 * (1 - blend) + blend * elevation + recoil,
      "YXZ",
    );
    item.updateMatrix();
    for (const pose of arms) pose(blend);
  };
}
// Solve the knee position between the hip and planted ankle in torso space.
function makeLeg(root, prefix, s) {
  const [thigh, shin, boot] = ["", "Shin", "Boot"].map((suffix) =>
    models[prefix + suffix].clone(),
  );
  root.add(thigh, shin, boot);
  const hip = V(0.135 * s, 0.94, 0),
    knee = V(0.189 * s, 0.492, 0.045),
    ankle = V(0.221 * s, 0.13, 0);
  const upper = armSection(thigh, hip, knee),
    lower = armSection(shin, knee, ankle);
  const foot = ankle.clone(),
    pivot = hip.clone(),
    line = V(),
    bend = V(),
    joint = V();
  return (phase, weight, side, forward, height, fall) => {
    const cycle = (phase + (s < 0 ? 0 : 0.5)) % 1;
    const swing = Math.max(0, (cycle - 0.42) / 0.58);
    const reach =
      (cycle < 0.42
        ? 0.5 - cycle / 0.42
        : T.MathUtils.smoothstep(swing, 0, 1) - 0.5) *
      weight *
      0.64;
    const lift = Math.sin(pi * swing) * weight;
    pivot.y = hip.y + height;
    foot.copy(ankle);
    foot.x += side * reach * 0.74;
    foot.z += forward * reach - 0.18 * fall;
    foot.y += lift * 0.19;
    line.subVectors(foot, pivot);
    const length = line.length();
    line.normalize();
    bend
      .set(0.13 * s, 0, 1)
      .addScaledVector(line, -line.z - 0.13 * s * line.x)
      .normalize();
    const along = clamp(
      (0.455 ** 2 - 0.369 ** 2 + length ** 2) / (2 * length),
      0,
      0.455,
    );
    joint
      .copy(pivot)
      .addScaledVector(line, along)
      .addScaledVector(bend, Math.sqrt(0.455 ** 2 - along ** 2));
    upper(pivot, joint);
    lower(joint, foot);
    boot.rotation.x = lift * 0.46 * (1 - swing);
    boot.position
      .copy(foot)
      .sub(bend.copy(ankle).applyQuaternion(boot.quaternion));
  };
}
function unit(t, id) {
  const name = t ? "Volk" : "Atlas",
    o = new T.Group();
  const legs = [makeLeg(o, name + "L", -1), makeLeg(o, name + "R", 1)];
  const waist = new T.Group(),
    body = new T.Group();
  o.add(waist);
  waist.add(body);
  body.position.y = -0.94;
  const item = models[gear[id].name].clone();
  body.add(models[name].clone(), item);
  attachArms(body, name, item, id);
  o.item = item;
  o.pose = body.pose;
  const shadow = new T.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -pi / 2;
  shadow.position.y = 0.018;
  o.add(shadow);
  o.animate = (phase, weight, side, forward, time, hit = 0, fall = 0) => {
    const step = phase * 2 * pi;
    const height = weight * (-0.049 + 0.027 * Math.cos(step * 2)) - 0.54 * fall;
    for (const leg of legs) leg(phase, weight, side, forward, height, fall);
    waist.position.set(
      0.017 * weight * Math.sin(step),
      0.94 + height + 0.005 * Math.sin(time * 2.2),
      0,
    );
    waist.rotation.set(
      0.105 * weight * forward +
        0.013 * Math.sin(time * 2) -
        0.125 * hit +
        fall * 1.43,
      0.065 * weight * Math.sin(step),
      -0.084 * side * weight + 0.038 * weight * Math.sin(step) + 0.22 * fall,
    );
    shadow.scale.set(1 + fall * 0.24, 1 + fall * 0.8, 1);
  };
  o.animate(0, 0, 0, 1, 0);
  o.pose(0, 0, 0);
  return o;
}
function showHero() {
  if (hero) base.remove(hero);
  hero = unit(cfg.team, kit()[0]);
  base.add(hero);
  hero.rotation.y = -0.34;
  lighting(false);
}
function lobby(t) {
  let dist = 2.32,
    aspect = cam.aspect;
  cam.fov = 47;
  cam.updateProjectionMatrix();
  cam.position.set(-0.024, 1.06, dist);
  cam.lookAt(0, 1.022, 0);
  hero.position.x = Math.min(0.94, aspect * 0.347);
  hero.rotation.y = -0.23 + Math.sin(t * 0.45) * 0.035 + mouseX * 0.09;
  hero.animate(0, 0, 0, 1, t);
  hero.pose(0.025 + 0.024 * Math.sin(t * 0.95), 0, 0.01 * Math.sin(t * 2));
  let attr = flag.geometry.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    let x = attr.getX(i) + 0.97;
    attr.setZ(i, 0.13 * x * Math.sin(x * 6 - t * 4 + attr.getY(i)));
  }
  attr.needsUpdate = true;
  flag.geometry.computeVertexNormals();
  dust.rotation.y = t * 0.032;
  dust.position.y = Math.sin(t * 0.18);
}
function line(o, d, max = 100) {
  for (let b of blocks) {
    let x = (b.x - o.x) / (d.x || 1e-9),
      z = (b.z - o.z) / (d.z || 1e-9),
      w = b.w / Math.abs(d.x || 1e-9),
      h = b.d / Math.abs(d.z || 1e-9);
    let a = Math.max(x - w, z - h, 0),
      end = Math.min(x + w, z + h, max);
    if (a > end) continue;
    if (o.y + d.y * a > b.h) {
      if (d.y >= 0) continue;
      a = (b.h - o.y) / d.y;
    }
    if (a <= end && o.y + d.y * a >= 0) max = a;
  }
  return max;
}
const origin = (a) => V(a.x, a.y + a.eye, a.z),
  center = (a) => V(a.x, a.y + a.eye * 0.74, a.z);
function clear(p, q) {
  let v = q.clone().sub(p),
    l = v.length();
  return line(p, v.normalize(), l) >= l - 0.01;
}
function shoot(a, o, d, power) {
  let max = line(o, d),
    victim,
    head = false;
  for (let b of actors)
    if (b.team !== a.team && b.hp > 0 && b.shield <= 0) {
      let dx = b.x - o.x,
        dz = b.z - o.z,
        t = (dx * d.x + dz * d.z) / (d.x * d.x + d.z * d.z);
      if (t < 0 || t > max) continue;
      let y = o.y + t * d.y - b.y,
        r = Math.hypot(dx - d.x * t, dz - d.z * t);
      if (y < 0 || y > b.eye + 0.21 || r > (y > b.eye - 0.13 ? 0.185 : 0.32))
        continue;
      max = t;
      victim = b;
      head = y > b.eye - 0.13;
    }
  if (victim) damage(victim, a, power * (head ? 2 : 1), head);
  const beam = beams[beamIndex++ % beams.length];
  beam.owner = a;
  const groundHit = d.y < 0 ? -o.y / d.y : Infinity;
  beam.end = o
    .clone()
    .addScaledVector(d, victim ? max : Math.min(max, groundHit));
  if (!victim && (max < 100 || groundHit < 100))
    impact(beam.end, d, groundHit < max);
  beam.life = 0.055;
  beam.visible = true;
}
function updateTracers() {
  for (const beam of beams) {
    if (!beam.visible) continue;
    const a = beam.owner;
    if (!a.hp) {
      beam.visible = false;
      continue;
    }
    let p;
    if (a === player) {
      // The hands use a separate projection. Match their screen coordinates
      // at the same view depth before converting to the arena's world space.
      p = tip(rig.children[0]);
      const scale =
        eyeCam.projectionMatrix.elements[5] / cam.projectionMatrix.elements[5];
      p.x *= scale;
      p.y *= scale;
      cam.localToWorld(p);
    } else p = tip(a.model.item);
    const q = beam.end;
    beam.position.lerpVectors(p, q, 0.5);
    beam.scale.set(0.012, 0.012, p.distanceTo(q));
    beam.lookAt(q);
  }
}
let beams = Array.from({ length: 24 }, () => {
    let m = new T.Mesh(
      cube,
      new T.MeshBasicMaterial({
        color: 0xffcc71,
        transparent: true,
        opacity: 0.68,
      }),
    );
    yard.add(m);
    m.visible = false;
    return m;
  }),
  beamIndex = 0;
// A shared pool for short-lived chips and dust. Impacts are visual only.
const fragments = Array.from({ length: 96 }, () => ({
  p: V(),
  v: V(),
  life: 0,
  color: new T.Color(),
}));
const debris = new T.InstancedMesh(
  cube,
  new T.MeshBasicMaterial(),
  fragments.length,
);
const poseChip = new T.Object3D();
debris.count = 0;
debris.frustumCulled = false;
yard.add(debris);
let chip = 0;
function impact(p, d, ground) {
  if (distance(player, p) > 24) return;
  const woodHit =
    !ground &&
    blocks.some(
      (b) =>
        b.h === 1.25 &&
        Math.abs(p.x - b.x) < b.w + 0.02 &&
        Math.abs(p.z - b.z) < b.d + 0.02 &&
        p.y < 1.28,
    );
  const soft = ground || woodHit;
  spatial(
    soft ? "thump" : "ping",
    { x: p.x, y: p.y, z: p.z, eye: 0 },
    0.48,
    0.96 + (chip % 7) * 0.023,
  );
  if (!cfg.motion) return;
  for (let j = 0; j < (cfg.quality === 0 ? 3 : 5); j++) {
    const bit = fragments[chip++ % fragments.length];
    const theta = chip * 2.39996;
    bit.p.copy(p).addScaledVector(d, -0.04);
    bit.v
      .set(
        Math.sin(theta) * 1.1,
        0.55 + (chip % 5) * 0.32,
        Math.cos(theta) * 1.1,
      )
      .addScaledVector(d, -1.16);
    bit.life = 0.15 + 0.026 * (chip % 5);
    bit.color.setHex(
      woodHit
        ? 0xc29565
        : ground
          ? cfg.map
            ? 0xe1f4ff
            : 0xb9b0a0
          : j < 2
            ? 0xffcf75
            : 0x8f949b,
    );
  }
}
function updateChips(dt) {
  let count = 0;
  for (let bit of fragments) {
    if (bit.life <= 0) continue;
    bit.life -= dt;
    bit.v.y -= dt * 12;
    bit.p.addScaledVector(bit.v, dt);
    if (bit.life <= 0 || bit.p.y < 0) continue;
    poseChip.position.copy(bit.p);
    poseChip.rotation.set(bit.life * 16, bit.v.x, bit.life * 8);
    const size = Math.min(0.022, bit.life * 0.2);
    poseChip.scale.set(size * 0.68, size * 1.9, size);
    poseChip.updateMatrix();
    debris.setMatrixAt(count, poseChip.matrix);
    debris.setColorAt(count++, bit.color);
  }
  debris.count = count;
  debris.visible = count > 0;
  if (count)
    debris.instanceMatrix.needsUpdate = debris.instanceColor.needsUpdate = true;
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
let nodes = [];
function setArena() {
  const selected = cfg.map ? depot : freight;
  freight.root.visible = !cfg.map;
  depot.root.visible = !!cfg.map;
  blocks = selected.solids;
  if (!selected.nodes) {
    const grid = new Map();
    for (let x = -17.5; x < 18; x++)
      for (let z = -24.5; z < 25; z++) {
        if (!free(x, z, 0.42)) continue;
        let key = x * 100 + z,
          n = { x, z, next: [] };
        grid.set(key, n);
        for (let offset of [-100, -1]) {
          let neighbor = grid.get(key + offset);
          if (neighbor) {
            n.next.push(neighbor);
            neighbor.next.push(n);
          }
        }
      }
    selected.nodes = [...grid.values()];
  }
  nodes = selected.nodes;
}
function preview(t) {
  cam.fov = 58;
  cam.updateProjectionMatrix();
  cam.position.set(
    12 + Math.sin(t * 0.18) * 2.2,
    6.9 + Math.sin(t * 0.24) * 0.6,
    20.5,
  );
  cam.lookAt(-5.5, 1.45, 1);
}
function nearest(a) {
  let n,
    d = Infinity;
  for (let b of nodes) {
    let l = (b.x - a.x) ** 2 + (b.z - a.z) ** 2;
    if (l < d) {
      d = l;
      n = b;
    }
  }
  return n;
}
function route(a, b) {
  let start = nearest(a),
    end = nearest(b),
    q = [start],
    parents = new Map([[start, null]]);
  for (let p of q) {
    if (p === end) break;
    for (let v of p.next)
      if (!parents.has(v)) {
        parents.set(v, p);
        q.push(v);
      }
  }
  let path = [];
  for (let p = end; p && p !== start; p = parents.get(p)) path.push(p);
  return path;
}
const zones = [
  [
    [8.5, 0],
    [0, 6],
    [-8.5, 0],
    [0, -6],
  ],
  [
    [0, 0],
    [-10.5, 0],
    [0, 0],
    [10.5, 0],
  ],
];
const radius = 2.68;
const ring = new T.Group();
const markerMat = new T.MeshBasicMaterial({
  color: 0xffbf46,
  transparent: true,
  opacity: 0.89,
  side: T.DoubleSide,
  depthWrite: false,
});
const border = new T.Mesh(
  new T.RingGeometry(radius - 0.15, radius, 72),
  markerMat,
);
border.rotation.x = -pi / 2;
ring.add(border);
const curtain = new T.Mesh(
  new T.CylinderGeometry(radius, radius, 0.42, 72, 1, true),
  markerMat.clone(),
);
curtain.material.opacity = 0.18;
curtain.position.y = 0.21;
ring.add(curtain);
for (let i = 0; i < 12; i++) {
  const bar = new T.Mesh(cube, markerMat);
  bar.scale.set(0.052, 0.61, 0.052);
  bar.position.set(
    Math.sin((i * pi) / 6) * radius,
    0.305,
    Math.cos((i * pi) / 6) * radius,
  );
  ring.add(bar);
}
yard.add(ring);
let zone, rotationTime, zoneIndex, owner, hold;
function nextZone() {
  zoneIndex = (zoneIndex + 1) % zones[cfg.map].length;
  const [x, z] = zones[cfg.map][zoneIndex];
  zone = { x, z };
  ring.position.set(x, 0.066, z);
  rotationTime = 35;
  owner = -1;
  hold = [0, 0];
  for (const a of actors) {
    a.plan = 0;
    a.think = 0;
    a.path = [];
  }
}
function updateControl(dt) {
  rotationTime -= dt;
  if (rotationTime <= 0) {
    nextZone();
    mix.cue("rotate");
  }
  const previous = owner;
  let occupants = actors.filter((a) => a.hp > 0 && distance(a, zone) <= radius);
  const teams = new Set(occupants.map((a) => a.team));
  owner = teams.size === 2 ? -2 : teams.size ? occupants[0].team : -1;
  if (previous !== owner && owner >= 0 && zoneCue <= 0) {
    mix.cue(owner === cfg.team ? "held" : "lost");
    zoneCue = 2;
  }
  markerMat.color.setHex(
    owner === -2
      ? 0xffd44d
      : owner < 0
        ? 0xeeeeeb
        : owner === cfg.team
          ? 0x6dd6ff
          : 0xff7254,
  );
  curtain.material.color.copy(markerMat.color);
  if (owner < 0) return;
  hold[owner] += dt;
  if (hold[owner] >= 1) {
    hold[owner] -= 1;
    score[owner]++;
    for (let a of occupants) {
      a.captures++;
      if (a === player) bonus += 10;
    }
    if (score[owner] >= target()) end();
  }
}
function bot(a, dt, t) {
  const lastX = a.x,
    lastZ = a.z;
  a.reloading = Math.max(0, a.reloading - dt);
  a.flinch *= Math.exp(-dt * 15);
  a.think -= dt;
  a.wait -= dt;
  a.plan -= dt;
  let skill = cfg.skill;
  if (a.think <= 0) {
    a.think = 0.13 + rand() * 0.09;
    let near = null,
      dist = 38;
    for (let b of actors)
      if (b.team !== a.team && b.hp > 0 && b.shield <= 0) {
        let d = distance(a, b);
        if (d < dist && clear(origin(a), center(b))) {
          near = b;
          dist = d;
        }
      }
    if (near !== a.target) {
      a.target = near;
      a.wait = [0.62, 0.39, 0.21][skill] + rand() * 0.18;
    }
    if (cfg.mode) {
      if (a.plan <= 0 || !a.path.length) {
        let angle = a.id * 2.4 + a.team * pi;
        a.goal = {
          x: zone.x + 1.26 * Math.cos(angle),
          z: zone.z + 1.26 * Math.sin(angle),
        };
        a.path = distance(a, zone) > 1.94 ? route(a, a.goal) : [];
        a.plan = 1.3;
      }
    } else if (near) {
      a.goal = { x: near.x, z: near.z };
      a.plan = 0;
    } else if (a.plan <= 0 || !a.path.length) {
      if (!a.goal || distance(a, a.goal) < 2 || !a.path.length) {
        let enemies = actors.filter((b) => b.team !== a.team && b.hp > 0),
          e = enemies[Math.floor(rand() * enemies.length)];
        a.goal = e
          ? { x: e.x + rand() * 7 - 3.5, z: e.z + rand() * 7 - 3.5 }
          : nodes[Math.floor(rand() * nodes.length)];
      }
      a.path = route(a, a.goal);
      a.plan = 2 + rand();
    }
  }
  let b = a.target,
    dx = 0,
    dz = 0;
  const engaged = b && b.hp > 0;
  a.raise = clamp(a.raise + (engaged ? 6 : -3.8) * dt, 0, 1);
  a.recoil *= Math.exp(-dt * 22);
  let elevation = 0;
  if (b && b.hp > 0) {
    let x = b.x - a.x,
      z = b.z - a.z,
      d = Math.hypot(x, z) || 1;
    a.facing = Math.atan2(x, z);
    elevation = clamp(Math.atan2(b.y + b.eye * 0.74 - 1.525, d), -0.65, 0.55);
    let side = Math.sin(t * 2 + a.id) * 0.74,
      forward = d > 13 ? 0.75 : d < 4 ? -0.55 : 0;
    dx = (x * forward - z * side) / d;
    dz = (z * forward + x * side) / d;
    if (a.wait <= 0 && a.raise === 1) {
      a.recoil = 0.054;
      let g = gear[a.gid];
      a.wait = g.delay * (1.35 + rand() * 0.5);
      if (--a.rounds <= 0) {
        a.rounds = g.cap;
        a.wait = g.reload;
        a.reloading = g.reload;
      }
      let p = origin(a),
        dir = center(b).sub(p),
        err = (d * 0.032 + 0.35) * [2.1, 1.32, 0.88][skill];
      dir.x += (rand() - 0.5) * err * 2;
      dir.y += (rand() - 0.5) * err * 1.6;
      dir.z += (rand() - 0.5) * err * 2;
      shoot(a, p, dir.normalize(), g.power * 0.8);
      spatial("fire" + a.gid, a, 0.66, 0.98);
    }
  } else {
    let n = a.path.at(-1);
    if (n) {
      let d = distance(a, n) || 1;
      if (d < 0.27) a.path.pop();
      else {
        dx = (n.x - a.x) / d;
        dz = (n.z - a.z) / d;
        a.facing = Math.atan2(dx, dz);
      }
    }
  }
  if (cfg.mode) {
    const d = distance(a, zone);
    if (d < 1.94) {
      dx *= 0.19;
      dz *= 0.19;
    } else if (engaged) {
      const n = a.path.at(-1) || a.goal;
      const len = distance(a, n);
      if (len < 0.27) {
        a.path.pop();
        dx = dz = 0;
      } else {
        dx = (n.x - a.x) / len;
        dz = (n.z - a.z) / len;
      }
    }
  }
  let step = dt * (b ? 2.65 : 3.95) * (cfg.mod === 3 ? 1.35 : 1);
  for (let other of actors)
    if (a !== other && other.hp > 0 && distance(a, other) < 0.72) {
      dx += (a.x - other.x) * 0.82;
      dz += (a.z - other.z) * 0.82;
    }
  move(a, dx * step, dz * step);
  a.model.position.set(a.x, 0, a.z);
  const facing = a.facing - a.model.rotation.y;
  a.model.rotation.y +=
    Math.atan2(Math.sin(facing), Math.cos(facing)) *
    (1 - Math.exp(-dt * (engaged ? 29 : 14)));
  const phase = a.phase,
    travel = Math.hypot(a.x - lastX, a.z - lastZ);
  const weight = clamp(travel / Math.max(dt * 3.3, 0.0001), 0, 1);
  a.phase = (phase + travel / (1.54 * Math.max(0.6, weight))) % 1;
  if (Math.floor(a.phase * 2) !== Math.floor(phase * 2))
    footstep(a, a.phase < 0.5 ? -1 : 1);
  a.stride = T.MathUtils.damp(a.stride, weight, 14, dt);
  if (travel > 0.00001) {
    const angle = Math.atan2(a.x - lastX, a.z - lastZ) - a.model.rotation.y;
    a.side = T.MathUtils.damp(a.side, Math.sin(angle), 16, dt);
    a.forward = T.MathUtils.damp(a.forward, Math.cos(angle), 16, dt);
  }
  const lower = Math.sin((pi * a.reloading) / gear[a.gid].reload);
  a.model.pose(
    a.raise * a.raise * (3 - 2 * a.raise) * (1 - 0.87 * lower),
    elevation,
    a.recoil,
  );
  a.model.animate(a.phase, a.stride, a.side, a.forward, t + a.id, a.flinch);
}
let score, clock, feed, hit, hurt, notice, bonus, earned, result, lastHit;
function spawn(a) {
  Object.assign(a, {
    x: [-5.6, 5.6, -8, 8, -14, 14, -2, 2][a.id],
    z: a.team ? -22.7 : 22.7,
    y: 0,
    grounded: true,
    vx: 0,
    vz: 0,
    raise: 0,
    recoil: 0,
    flinch: 0,
    phase: 0,
    stride: 0,
    side: 0,
    forward: 1,
    reloading: 0,
    facing: a.team ? 0 : pi,
    vy: 0,
    eye: 1.68,
    hp: cfg.mod === 1 ? 200 : 100,
    shield: 2,
    streak: 0,
    wait: 0.5,
    think: 0,
    plan: 0,
    path: [],
    target: null,
    goal: null,
    regen: 0,
    rounds: gear[a.gid].cap,
  });
  if (a === player) {
    a.x = cfg.map ? (a.team ? 1 : -1) : -5.6;
    yaw = a.team ? pi : 0;
    pitch = stance = ads = bob = kick = cool = hurt = sprintBlend = flash = 0;
    stride = lean = settle = lookX = lookY = breath = 0;
    if (a.deaths) mix.cue("respawn");
    keys = {};
    ammo = kit()
      .slice(0, 2)
      .map((i) => gear[i].cap);
    equip(0);
    walk(0);
  } else {
    a.model.visible = true;
    a.model.rotation.set(0, a.facing, 0);
    a.model.animate(0, 0, 0, 1, 0);
    a.model.pose(0, 0, 0);
    a.model.position.set(a.x, 0, a.z);
  }
}
function damage(b, a, n, head) {
  b.flinch = 1;
  b.hp -= n;
  b.regen = 4;
  if (b === player) {
    hurt = 0.43;
    lastHit = Math.atan2(a.x - b.x, b.z - a.z);
    mix.play("hurt");
  } else if (!b.target) {
    b.goal = { x: a.x, z: a.z };
    b.plan = 0;
  }
  if (a === player) {
    hit = 0.16;
    mix.cue(b.hp <= 0 ? "out" : "hit");
  }
  if (b.hp > 0) return;
  b.deaths++;
  b.respawn = 3;
  b.hp = 0;
  if (b.model) spatial("land", b, 0.84, 0.8);
  a.kills++;
  a.streak++;
  if (!cfg.mode) score[a.team]++;
  feed.unshift({ a, b, head, ttl: 4 });
  feed.length = Math.min(feed.length, 5);
  if (a === player) {
    let gain = 100 + (head ? 50 : 0) + (a.streak % 3 === 0 ? 75 : 0);
    bonus += gain;
    cfg.kills++;
    notice = {
      text:
        (head ? "HEADSHOT" : "ELIMINATED") +
        "  /  " +
        b.name +
        "   +" +
        gain +
        " XP",
      sub: a.streak >= 3 ? a.streak + " KILL STREAK" : "",
      ttl: 2,
    };
    hit = 0.29;
  }
  if (b === player) {
    cfg.deaths++;
    keys = {};
    ui.style.display = "block";
    ui.innerHTML = "";
    notice = { text: "Eliminated by " + a.name, ttl: 3 };
  }
  if (!cfg.mode && score[a.team] >= cfg.limit) end();
}
const names = [
  "Rook",
  "Juno",
  "Flint",
  "Kodiak",
  "Hex",
  "Moss",
  "Dune",
  "Wolf",
  "Echo",
  "Vega",
  "Grey",
  "Kestrel",
  "Nova",
  "Sable",
  "Viper",
  "Ash",
];
function lock() {
  try {
    renderer.domElement.requestPointerLock()?.catch(() => pause());
  } catch {
    pause();
  }
}
let zoneCue = 0;
function start() {
  mix.unlock();
  mix.setScene("match", cfg.map);
  mix.cue("start");
  zoneCue = 0;
  setArena();
  for (const beam of beams) beam.visible = false;
  for (const bit of fragments) bit.life = 0;
  debris.visible = false;
  active = true;
  finished = paused = false;
  lock();
  lighting(true);
  ui.style.display = shade.style.display = "none";
  score = [0, 0];
  clock = cfg.time * 60;
  bonus = hit = hurt = 0;
  notice = null;
  feed = [];
  for (let a of actors) if (a.model) yard.remove(a.model);
  actors = [];
  ring.visible = !!cfg.mode;
  zoneIndex = -1;
  if (cfg.mode) nextZone();
  for (let i = 0; i < cfg.size * 2; i++) {
    let team = i % 2 ? 1 - cfg.team : cfg.team,
      gid = cfg.mod === 2 ? 4 + (i % 2) : Math.floor(rand() * 4);
    let a = {
      team,
      id: Math.floor(i / 2),
      name: i ? names[i - 1] : "You",
      kills: 0,
      captures: 0,
      deaths: 0,
      gid,
    };
    if (i) {
      a.model = unit(team, gid);
      yard.add(a.model);
    } else player = a;
    actors.push(a);
    spawn(a);
  }
}
function end() {
  if (!active) return;
  active = false;
  finished = true;
  paused = false;
  document.exitPointerLock();
  let diff = score[cfg.team] - score[1 - cfg.team];
  result = diff > 0 ? "Victory" : diff < 0 ? "Defeat" : "Draw";
  mix.cue(result);
  cfg.games++;
  if (diff > 0) cfg.wins++;
  bonus += diff > 0 ? 300 : 150;
  earned = 60 + player.kills * 20 + (diff > 0 ? 80 : 0);
  cfg.xp += bonus;
  cfg.cash += earned;
  save();
  menu("Results");
}
function pause() {
  if (active && !paused) {
    paused = true;
    document.exitPointerLock();
    menu("Paused");
  }
}
function resume() {
  mix.setScene("match", cfg.map);
  paused = false;
  ui.style.display = shade.style.display = "none";
  keys = {};
  lock();
}
function leave() {
  finished = active = paused = false;
  document.exitPointerLock();
  save();
  menu();
}
function overlay(p) {
  let body = "";
  if (finished) {
    body =
      "<h2>" +
      result +
      " &nbsp; " +
      score[cfg.team] +
      " – " +
      score[1 - cfg.team] +
      "</h2><b>+" +
      bonus +
      " XP &nbsp; &nbsp; +" +
      earned +
      " CR &nbsp; / &nbsp; LV " +
      level() +
      "</b><p class=roundStats>" +
      player.kills +
      " eliminations &nbsp; / &nbsp; " +
      player.deaths +
      " deaths" +
      (cfg.mode
        ? " &nbsp; / &nbsp; " +
          player.captures +
          "s scoring &nbsp; +" +
          player.captures * 10 +
          " XP included"
        : "") +
      "</p>" +
      scores() +
      button("Play again", start, "hot") +
      button("Change map or mode", () => {
        finished = false;
        menu("Play match");
      });
  } else
    body =
      "<h2>Paused</h2><small>" +
      matchTitle() +
      "</small>" +
      button("Resume", resume, "hot") +
      settings() +
      "<p>Leaving early forfeits match XP and credits.</p>";
  ui.innerHTML =
    "<section class=center>" + body + button("Main menu", leave) + "</section>";
}
function scores() {
  return (
    "<div class=scoreTitle><small>" +
    matchTitle() +
    "</small></div><div class=row>" +
    [cfg.team, 1 - cfg.team]
      .map(
        (t) =>
          "<table><tr><td><b>" +
          factions[t] +
          "</b></td><td>K</td><td>D</td>" +
          (cfg.mode ? "<td>Zone</td>" : "") +
          "</tr>" +
          actors
            .filter((a) => a.team === t)
            .sort(
              (a, b) =>
                (cfg.mode && b.captures - a.captures) || b.kills - a.kills,
            )
            .map(
              (a) =>
                "<tr><td>" +
                a.name +
                "</td><td>" +
                a.kills +
                "</td><td>" +
                a.deaths +
                "</td>" +
                (cfg.mode ? "<td>" + a.captures + "s</td>" : "") +
                "</tr>",
            )
            .join("") +
          "</table>",
      )
      .join("") +
    "</div>"
  );
}
document.onpointerlockchange = () => {
  if (!document.pointerLockElement) pause();
};
window.onblur = pause;
window.oncontextmenu = (e) => e.preventDefault();
window.onmousemove = (e) => {
  mouseX = e.clientX / innerWidth - 0.5;
  if (active && !paused && player.hp > 0 && document.pointerLockElement) {
    let m = cfg.sens * 0.00005 * (1 - 0.42 * ads);
    lookX = clamp(lookX + e.movementX * m * 0.27, -0.056, 0.056);
    lookY = clamp(lookY + e.movementY * m * 0.23, -0.046, 0.046);
    yaw += e.movementX * m;
    pitch = clamp(pitch - e.movementY * m, -1.48, 1.48);
  }
};
window.onmousedown = (e) => {
  if (active && !paused && document.pointerLockElement && player.hp) {
    keys[e.button === 2 ? "aim" : "fire"] = true;
    if (e.button === 0) keys.tap = true;
  }
};
window.onmouseup = (e) => (keys[e.button === 2 ? "aim" : "fire"] = false);
window.onkeydown = (e) => {
  let k = e.code;
  if (k === "Escape") {
    if (active) pause();
    else if (!finished) menu();
    return;
  }
  if (!active || paused || e.repeat) return;
  if (k === "Tab") {
    e.preventDefault();
    ui.style.display = "block";
    ui.innerHTML = "<section class=center>" + scores() + "</section>";
  }
  keys[k] = true;
  if (!player.hp) {
    if (/^Digit[1-5]$/.test(k)) {
      cfg.slot = +k.at(-1) - 1;
      save();
    }
    return;
  }
  if (k === "KeyC") stance = stance === 1 ? 0 : 1;
  if (k === "KeyZ") stance = stance === 2 ? 0 : 2;
  if (k === "KeyC" || k === "KeyZ") mix.play("cloth", { gain: 0.72 });
  if (k === "KeyR") refill();
  if (k === "Digit1" || k === "Digit2") equip(+k.at(-1) - 1);
};
window.onkeyup = (e) => {
  keys[e.code] = false;
  if (e.code === "Tab" && active && !paused) ui.style.display = "none";
};
function tick(dt, t) {
  if (clock > 10 && clock - dt <= 10) mix.cue("warning");
  zoneCue -= dt;
  clock -= dt;
  if (clock <= 0) return end();
  if (cfg.mode) updateControl(dt);
  if (!active) return;
  hit -= dt;
  hurt -= dt;
  if (notice) notice.ttl -= dt;
  feed = feed.filter((f) => (f.ttl -= dt) > 0);
  for (let m of beams) if (m.visible && (m.life -= dt) <= 0) m.visible = false;
  for (let a of actors) {
    if (!active) return;
    if (!a.hp) {
      if (a.model && a.model.visible) {
        const elapsed = 3 - a.respawn,
          fall = T.MathUtils.smoothstep(elapsed, 0, 0.54);
        a.model.pose(a.raise * (1 - fall), 0, 0);
        a.model.animate(
          a.phase,
          a.stride * (1 - fall),
          a.side,
          a.forward,
          t,
          0,
          fall,
        );
        a.model.position.y =
          -0.98 * T.MathUtils.smoothstep(elapsed, 0.78, 1.18);
        if (elapsed >= 1.18) a.model.visible = false;
      }
      if ((a.respawn -= dt) <= 0) spawn(a);
      continue;
    }
    a.shield -= dt;
    if ((a.regen -= dt) < 0)
      a.hp = Math.min(cfg.mod === 1 ? 200 : 100, a.hp + dt * 19);
    if (a === player) {
      walk(dt);
      hands(dt);
    } else bot(a, dt, t);
  }
}
function draw() {
  let c = ctx,
    w = hud.width,
    h = hud.height,
    u = h / 800,
    x = w / 2,
    y = h / 2,
    a = player,
    g = gun(),
    blue = "#6dd6ff",
    red = "#ff7254",
    gold = "#ffb332";
  function label(s, X, Y, n = 20, color = "white", align = "center") {
    c.font = n * u + "px Barlow, Arial";
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(s, X, Y);
  }
  function rect(X, Y, W, H, col = "#0b1016c9") {
    c.fillStyle = col;
    c.fillRect(X, Y, W, H);
  }
  c.shadowColor = "#0009";
  c.shadowBlur = 3;
  if (hurt > 0) {
    let v = c.createRadialGradient(x, y, h * 0.2, x, y, h * 0.77);
    v.addColorStop(0, "transparent");
    v.addColorStop(1, "rgba(190,29,4," + hurt * 1.65 + ")");
    rect(0, 0, w, h, v);
    c.beginPath();
    c.strokeStyle = red;
    c.lineWidth = 5 * u;
    c.arc(
      x,
      y,
      88 * u,
      lastHit - yaw - pi / 2 - 0.36,
      lastHit - yaw - pi / 2 + 0.36,
    );
    c.stroke();
  }
  let secs = Math.ceil(clock);
  rect(x - 114 * u, 14 * u, 228 * u, 49 * u);
  label(score[cfg.team], x - 78 * u, 49 * u, 32, blue);
  label(score[1 - cfg.team], x + 78 * u, 49 * u, 32, red);
  label(
    Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0"),
    x,
    40 * u,
    22,
  );
  label((cfg.mode ? "ZONE" : "TDM") + "  /  " + target(), x, 56 * u, 13, gold);
  if (cfg.mode) {
    const color =
      owner === -2 ? gold : owner < 0 ? "#fff" : owner === a.team ? blue : red;
    const status =
      owner === -2
        ? "CONTESTED"
        : owner < 0
          ? "CAPTURE"
          : owner === a.team
            ? "HOLDING"
            : "ENEMY HELD";
    rect(x - 114 * u, 65 * u, 228 * u, 31 * u);
    label(
      status + "    /    " + Math.ceil(rotationTime) + "s",
      x,
      87 * u,
      19,
      color,
    );
    const angle = Math.atan2(zone.x - a.x, a.z - zone.z) - yaw;
    const d = distance(a, zone);
    if (d > radius) {
      const offset = clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), -1, 1);
      let px = x + offset * w * 0.37;
      rect(px - 39 * u, 115 * u, 78 * u, 25 * u);
      label(
        (offset < -0.1 ? "‹ " : "") +
          "◆ " +
          Math.ceil(d) +
          "m" +
          (offset > 0.1 ? " ›" : ""),
        px,
        134 * u,
        18,
        color,
      );
    }
  }
  let scale = u * 3.2;
  c.save();
  c.translate(96 * u, 115 * u);
  c.scale(scale, scale);
  rect(-19, -26, 38, 52);
  c.shadowBlur = 0;
  for (let b of blocks) rect(b.x - b.w, b.z - b.d, b.w * 2, b.d * 2, "#80898a");
  if (cfg.mode) {
    c.beginPath();
    c.arc(zone.x, zone.z, radius, 0, 2 * pi);
    c.strokeStyle = gold;
    c.lineWidth = 0.65;
    c.fillStyle = "#ffbb3355";
    c.fill();
    c.stroke();
  }
  for (let b of actors)
    if (b.hp && b !== a && (b.team === a.team || clear(origin(a), center(b))))
      rect(b.x - 0.85, b.z - 0.85, 1.7, 1.7, b.team === a.team ? blue : red);
  c.translate(a.x, a.z);
  c.rotate(yaw);
  c.fillStyle = gold;
  c.beginPath();
  c.moveTo(0, -2);
  c.lineTo(1.6, 1.4);
  c.lineTo(-1.6, 1.4);
  c.fill();
  c.restore();
  feed.forEach((f, i) =>
    label(
      f.a.name + (f.head ? "  ◆  " : "  ›  ") + f.b.name,
      w - 25 * u,
      (39 + i * 25) * u,
      19,
      f.a.team === a.team ? blue : red,
      "right",
    ),
  );
  if (notice?.ttl > 0) {
    label(notice.text, x, y + 96 * u, 23, gold);
    label(notice.sub || "", x, y + 125 * u, 22);
  }
  if (!a.hp) {
    rect(0, 0, w, h, "#0007");
    label("REDEPLOY  /  " + Math.ceil(a.respawn), x, y, 38);
    label(
      "1 – 5   SELECT LOADOUT     /     0" +
        (cfg.slot + 1) +
        "   " +
        gear[kit()[0]].name,
      x,
      y + 46 * u,
      21,
      gold,
    );
    return;
  }
  for (let b of actors)
    if (b !== a && b.team === a.team && b.hp) {
      let p = origin(b);
      p.y += 0.48;
      p.project(cam);
      if (p.z < 1 && p.z > 0)
        label("◆ " + b.name, (1 + p.x) * x, (1 - p.y) * y, 15, blue);
    }
  rect(x - 1.6 * u, y - 1.6 * u, 3.2 * u, 3.2 * u, gold);
  c.save();
  c.translate(x, y);
  for (let i = 0; i < 4; i++) {
    c.rotate(pi / 2);
    if (ads < 0.6) rect((7 + kick * 110) * u, -u, 7 * u, 2 * u, "white");
    if (hit > 0) {
      c.save();
      c.rotate(pi / 4);
      rect(8 * u, -u, 10 * u, 2 * u, hit > 0.16 ? red : "white");
      c.restore();
    }
  }
  c.restore();
  rect(32 * u, h - 88 * u, 177 * u, 59 * u);
  label(
    "+ " + Math.ceil(a.hp),
    47 * u,
    h - 48 * u,
    34,
    a.hp < 35 ? red : "white",
    "left",
  );
  label(["UP", "LOW", "PRONE"][stance], 189 * u, h - 50 * u, 18, gold, "right");
  rect(w - 232 * u, h - 88 * u, 202 * u, 59 * u);
  label(g.name.toUpperCase(), w - 216 * u, h - 51 * u, 23, "white", "left");
  if (reload) {
    rect(x - 58 * u, h - 57 * u, 116 * u, 3 * u);
    rect(
      x - 58 * u,
      h - 57 * u,
      116 * u * (1 - reload / (g.reload * (kit()[2] === 7 ? 0.72 : 1))),
      3 * u,
      gold,
    );
  }
  label(ammo[slot] + " / " + g.cap, w - 45 * u, h - 50 * u, 25, gold, "right");
  label(
    reload
      ? "RELOADING"
      : a.shield > 0
        ? "SPAWN PROTECTION"
        : ammo[slot] < 5
          ? "R   RELOAD"
          : "",
    x,
    h - 64 * u,
    20,
    gold,
  );
}
const owns = (i) => gear[i].l <= level() || cfg.bought.includes(i);
function profile(p) {
  if (p === "Career")
    return (
      "<small>Operator &nbsp; / &nbsp; Level " +
      level() +
      "</small><p>" +
      cfg.xp +
      " total XP &nbsp; • &nbsp; " +
      (600 - (cfg.xp % 600)) +
      " XP to next level</p>" +
      ["games", "wins", "kills", "deaths"]
        .map((k) => "<label>" + k + "<i></i><b>" + cfg[k] + "</b></label>")
        .join("") +
      "<label>K / D <i></i>" +
      (cfg.kills / Math.max(1, cfg.deaths)).toFixed(2) +
      "</label>"
    );
  if (p === "Armory")
    return (
      "<small>Level up or spend credits to skip</small>" +
      gear
        .map((g, i) =>
          button(
            g.name +
              "<i></i>" +
              (owns(i) ? "Owned" : "LV " + g.l + " &nbsp; ◆ " + g.c),
            !owns(i) && cfg.cash >= g.c
              ? () => {
                  cfg.cash -= g.c;
                  cfg.bought.push(i);
                  save();
                  menu(p);
                }
              : null,
          ),
        )
        .join("")
    );
  return (
    "<div class=row>" +
    cfg.kits
      .map((k, i) =>
        button(
          "0" + (i + 1),
          () => {
            cfg.slot = i;
            save();
            menu(p);
          },
          cfg.slot === i ? "on" : "",
        ),
      )
      .join("") +
    "</div>" +
    ["Primary", "Sidearm", "Mod"]
      .map((name, j) => {
        let list = gear
          .map((g, i) => i)
          .filter((i) => owns(i) && (i < 4 ? 0 : i < 6 ? 1 : 2) === j);
        return pick(
          name,
          "kit" + j,
          list.map((i) => gear[i].name),
          list,
        ).replace(
          'value="' + kit()[j] + '" ',
          'value="' + kit()[j] + '" selected ',
        );
      })
      .join("") +
    "<p>Quick change speeds up reloads. Focus reduces recoil. Mods apply to both slots.</p>" +
    button("Browse armory ›", () => menu("Armory"))
  );
}
ui.addEventListener(
  "input",
  (e) => {
    if (e.target.id.startsWith("kit")) {
      e.stopImmediatePropagation();
      kit()[+e.target.id.at(-1)] = +e.target.value;
      save();
      menu(page);
    }
  },
  true,
);
let last = performance.now();
function frame(ms) {
  let dt = Math.min(0.07, (ms - last) / 1000);
  const frameTime = dt;
  last = ms;
  ctx.clearRect(0, 0, hud.width, hud.height);
  if (active && !paused) {
    while (dt > 0 && active) {
      let step = Math.min(dt, 0.016);
      tick(step, ms * 0.001);
      dt -= step;
    }
  } else if (!active && !finished) {
    if (page === "Play match") preview(ms * 0.001);
    else lobby(ms * 0.001);
  }
  if (cfg.map && yard.visible && !paused)
    depot.animate(Math.min(0.07, frameTime), ms * 0.001);
  if (active && !paused) {
    updateTracers();
    updateChips(frameTime);
  }
  renderer.clear();
  renderer.render(scene, cam);
  if (active && !paused) {
    if (player.hp) {
      renderer.clearDepth();
      renderer.render(view, eyeCam);
    }
    draw();
  }
  requestAnimationFrame(frame);
}
const loader = new GLTFLoader();
Promise.all([
  loader.loadAsync(window.embeddedModel || "assets/unit.glb?v=040"),
  loader.loadAsync(window.embeddedRail || "assets/rail.glb?v=030"),
])
  .then(([g, rail]) => {
    prep(g.scene);
    prep(rail.scene);
    depot = buildDepot({
      box,
      batch,
      texture,
      grit,
      wood,
      concrete,
      stripes,
      models,
      cube,
    });
    yard.add(depot.root);
    setArena();
    menu();
    requestAnimationFrame(frame);
  })
  .catch((e) => {
    ui.textContent = "Could not load models. Serve this folder over HTTP.";
    console.error(e);
  });
