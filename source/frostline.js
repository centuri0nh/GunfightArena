import * as T from "three";

// All distances use the same world units as Freight. Scenery beyond the
// perimeter is visual only. The same solids drive navigation and the radar.
export function buildDepot({
  box,
  batch,
  texture,
  grit,
  wood,
  concrete,
  stripes,
  models,
  cube,
}) {
  const root = new T.Group(),
    solids = [],
    lights = new T.Group();
  const add = (...args) => box(root, ...args);
  const solid = (x, z, w, d, h) => solids.push({ x, z, w: w / 2, d: d / 2, h });
  const steel = 0x33485e,
    iron = 0x182c42,
    snow = 0xe4f4ff,
    orange = 0xcc5031;
  const sky = texture(2048, 1024, (c, w, h) => {
    const g = c.createLinearGradient(0, 230, 0, 550);
    ["#08152f", "#193566", "#4476a0", "#acacbf", "#ffc795"].forEach((col, i) =>
      g.addColorStop(i / 4, col),
    );
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = "#fff8";
      c.fillRect(Math.random() * w, Math.random() * 398, 1, 1);
    }
    for (let k = 0; k < 3; k++) {
      c.fillStyle = ["#748ca6", "#546f90", "#344865"][k];
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w; x += 4)
        c.lineTo(
          x,
          454 +
            k * 21 +
            Math.sin(x * 0.034 + k) * 14 +
            Math.cos(x * 0.018) * 17 +
            Math.random() * 7,
        );
      c.lineTo(w, h);
      c.fill();
    }
  });
  const lightMap = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.12, "#fffa");
    g.addColorStop(0.37, "#fff3");
    g.addColorStop(1, "#fff0");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const lit = new T.MeshBasicMaterial({ color: 0xffedbc }),
    ice = new T.MeshBasicMaterial({ color: 0x9ef5ff });
  const litGeo = cube;
  const halo = new T.SpriteMaterial({
    map: lightMap,
    color: 0xffac55,
    transparent: true,
    opacity: 0.73,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  function lamp(x, y, z, w, h, d, blue = false, glow = false) {
    const m = new T.Mesh(litGeo, blue ? ice : lit);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    lights.add(m);
    if (glow) {
      let s = new T.Sprite(halo);
      s.scale.setScalar(2.4);
      s.position.set(x, y, z);
      root.add(s);
    }
  }
  const ground = texture(1536, 2048, (c, w, h) => {
    c.fillStyle = "#cddce6";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4400; i++) {
      c.fillStyle = i % 2 ? "#5165820c" : "#fff2";
      c.beginPath();
      c.ellipse(
        Math.random() * w,
        Math.random() * h,
        Math.random() * 47,
        Math.random() * 20,
        0,
        0,
        7,
      );
      c.fill();
    }
    for (let s of [-1, 1]) {
      let x = w / 2 + (s * 6 * w) / 36;
      c.fillStyle = "#647584";
      c.fillRect(x - 77, 0, 154, h);
      for (let j = 0; j < h; j += 21) {
        c.fillStyle = "#465062";
        c.fillRect(x - 64, j, 128, 9);
      }
      for (let j of [-1, 1]) {
        let y = w / 2 + (j * 11 * w) / 36;
        c.fillStyle = "#44547544";
        c.fillRect(y - 9, 0, 18, h);
        for (let k = 0; k < h; k += 11) c.fillRect(y - 8, k, 16, 4);
      }
    }
    grit(c, w, h, 340000);
  });
  add(0, -0.12, 0, 36, 0.24, 50, 0xffffff, ground);
  for (let s of [-1, 1]) {
    for (let k of [-1, 1])
      add(s * 6 + k * 0.92, 0.02, 0, 0.121, 0.05, 50, steel);
    solid(18.5 * s, 0, 1, 50, 5);
    solid(0, 25.5 * s, 38, 1, 5);
    add(18.5 * s, 2.5, 0, 1, 5, 50, 0x7d929f, concrete);
    add(0, 2.5, 25.5 * s, 38, 5, 1, 0x768593, concrete);
    add(18.5 * s, 5.01, 0, 1.17, 0.18, 50, snow);
    add(0, 5.01, 25.5 * s, 38, 0.18, 1.2, snow);
    for (let i = -2; i <= 2; i++) {
      const z = i * 10;
      add(s * 21, 4, z, 6, 8, 9.84, steel);
      add(s * 21, 8.13, z, 6.6, 0.28, 9.91, snow);
      for (let j = -3; j <= 3; j++)
        lamp(
          s * 17.97,
          6.62,
          z + j * 1.26,
          0.08,
          1.24,
          1.04,
          (i + j) % 3 === 0,
        );
      add(s * 17.97, 2.35, z - 4.85, 0.2, 5, 0.24, iron);
      add(s * 17.96, 2.15, z, 0.08, 4.12, 6.38, 0x445779);
      for (let j = 0; j < 12; j++)
        add(s * 17.88, 0.28 + j * 0.334, z, 0.08, 0.052, 6.38, iron);
      lamp(s * 17.77, 4.66, z, 0.18, 0.11, 2.7, false, true);
      add(s * 17.9, 0.58, z, 0.14, 0.13, 6.5, orange);
    }
    add(0, 4.41, 27 * s, 24, 8.82, 4, steel);
    add(0, 8.89, 27 * s, 24.42, 0.22, 4.8, snow);
    for (let x = -10; x <= 10; x += 2)
      lamp(x, 7.74, s * 24.96, 1.73, 0.88, 0.08, x % 4 === 0);
    const sign = texture(768, 192, (c, w, h) => {
      c.fillStyle = "#102437";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#f65021";
      c.fillRect(0, 0, 181, h);
      c.fillStyle = "white";
      c.font = "bold 132px Arial";
      c.fillText(s > 0 ? "A" : "B", 39, 145);
      c.font = "bold italic 78px Arial";
      c.fillText("FROSTLINE", 230, 100);
      c.font = "bold 25px monospace";
      c.fillStyle = "#96dcef";
      c.fillText("NORTHLINK    /    RAIL DEPOT", 235, 148);
      grit(c, w, h, 4000);
    });
    add(0, 5.78, s * 24.8, 10.4, 2.6, 0.16, 0xffffff, sign);
    add(0, 2, s * 24.92, 10, 4, 0.1, iron);
    for (let j = -4; j <= 4; j++) add(j, 2, s * 24.85, 0.06, 4, 0.14, steel);
    for (let j of [-1, 1]) {
      lamp(j * 5, 3.38, s * 24.6, 0.085, 2, 0.12, true);
      const x = j * 14;
      add(x, 6, s * 29, 3, 12, 3, iron);
      for (let k = 0; k < 3; k++)
        add(x, 12 + k * 2, s * 29, 1.3, 2, 1.34, k % 2 ? snow : orange);
      lamp(x, 17.98, s * 29, 0.21, 0.23, 0.23, false, true);
    }
    // Two locomotives, angled loading routes and a clear central crossing.
    let loco = models.Switcher.clone();
    loco.position.set(s * 6, 0.026, s * 6.5);
    loco.rotation.y = s > 0 ? 0 : Math.PI;
    root.add(loco);
    solid(s * 6, s * 6.5, 3.07, 10.27, 3.88);
    for (let side of [-1, 1])
      for (let x of [-0.86, 0.86])
        lamp(
          s * 6 + x,
          2.29,
          s * 6.5 + side * 5.04,
          0.24,
          0.21,
          0.051,
          false,
          true,
        );
    for (let [x, z, w, d, h] of [
      [-5.7, 16, 7, 3, 3.25],
      [2, 17, 4, 2, 1.25],
      [13, 13, 4, 6, 3.25],
      [-12, 6, 5, 3, 2.65],
      [-13, 18, 3, 2, 1.25],
      [1.5, 9, 2, 2, 1.25],
      [12, -4, 2, 2, 1.25],
      [15, 0, 2, 4, 2.6],
    ]) {
      x *= s;
      z *= s;
      solid(x, z, w, d, h);
      if (h < 2) {
        add(x, 0.61, z, w, 1.21, d, 0xe9d2c5, wood);
        for (let j of [-1, 1])
          add(x + j * w * 0.38, 0.61, z, 0.11, 1.24, d + 0.03, iron);
      } else {
        add(x, h / 2, z, w, h, d, 0x647c95, concrete);
        for (let j of [-1, 1]) {
          add(x, h * 0.72, z + (j * d) / 2, w, 0.39, 0.044, orange);
          add(x + (j * w) / 2, h * 0.72, z, 0.047, 0.39, d, orange);
          for (let k of [-1, 1])
            add(
              x + j * (w / 2 - 0.082),
              h / 2,
              z + k * (d / 2 - 0.082),
              0.2,
              h,
              0.2,
              iron,
            );
        }
        add(x, 0.31, z, w + 0.06, 0.16, d + 0.06, 0xffffff, stripes);
        lamp(x, h - 0.27, z, w + 0.08, 0.057, d + 0.08, true);
      }
      add(x, h - 0.026, z, w + 0.057, 0.102, d + 0.04, snow);
    }
  }
  for (let z of [-13.3, 0, 13.3]) {
    for (let s of [-1, 1]) {
      add(s * 17.68, 4, z, 0.35, 8, 0.35, steel);
      add(s * 17.68, 1, z, 0.44, 2, 0.44, orange);
      for (let k of [-1, 1])
        lamp(s * 6 + k * 0.5, 7.1, z, 0.74, 0.13, 0.33, false, k === 1);
      add(s * 6, 7.3, z, 2.22, 0.25, 0.49, iron);
    }
    for (let y of [7.5, 8.58]) add(0, y, z, 36, 0.16, 0.36, iron);
    for (let i = -17; i <= 17; i++)
      add(i, 8, z, 0.105, 1.51, 0.19, steel, null, i % 2 ? 0.75 : -0.75);
    add(0, 8.71, z, 36, 0.1, 0.45, snow);
    for (let s of [-1, 1]) add(6 * s, 6.9, 0, 0.038, 0.038, 50, iron);
  }
  // Soft footprints under large geometry and pools of warm light in the snow.
  const ao = texture(1024, 1024, (c, w, h) => {
    c.translate(w / 2, h / 2);
    c.scale(w / 36, h / 50);
    c.fillStyle = "#0b1429";
    c.shadowBlur = 24;
    c.shadowColor = "#10192d";
    for (let b of solids) c.fillRect(b.x - b.w, b.z - b.d, b.w * 2, b.d * 2);
  });
  let shadow = new T.Mesh(
    new T.PlaneGeometry(36, 50),
    new T.MeshBasicMaterial({
      map: ao,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  root.add(shadow);
  for (let s of [-1, 1])
    for (let j of [-1, 1]) {
      const light = new T.PointLight(0xffb358, 58, 13, 1.8);
      light.position.set(s * 6, 5.8, j * 13.3);
      root.add(light);
    }
  batch(root);
  // Merge the illuminated panes without putting them in the shadow pass.
  batch(lights);
  for (const child of lights.children) child.castShadow = false;
  root.add(lights);
  const flakes = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(
        Array.from({ length: 2400 }, () => [
          Math.random() * 40 - 20,
          Math.random() * 16,
          Math.random() * 56 - 28,
        ]).flat(),
        3,
      ),
    ),
    new T.PointsMaterial({
      color: 0xe6f9ff,
      size: 0.036,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    }),
  );
  root.add(flakes);
  function animate(dt, t) {
    const a = flakes.geometry.attributes.position;
    for (let i = 0; i < a.count; i++)
      a.setY(i, (a.getY(i) + 16 - dt * (1.18 + 0.21 * (i % 6))) % 16);
    a.needsUpdate = true;
    flakes.position.x = Math.sin(t * 0.5) * 1.8;
  }
  return { root, solids, sky, animate };
}
