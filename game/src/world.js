// Skyharbor valley: terrain height, pseudo-3D projection and scenery.
// The camera sits behind and above the aircraft; every world point is
// rotated into camera space (right / forward / up) and perspective-divided.
import { VIEW, RUNWAY, RINGS, clamp, hash2 } from "./config.js";

export function terrainHeight(x, z) {
  const distRunway = Math.max(0, Math.abs(x) - 90);
  const valley = clamp(distRunway / 620, 0, 1);
  let h = valley * valley * 118;
  h += Math.max(0, Math.abs(x) - 760) * 0.17;
  h += Math.max(0, -z - 1250) * 0.16 + Math.max(0, z - 900) * 0.12;
  h += (Math.sin(x * 0.0042) * Math.cos(z * 0.0036) * 0.5 + 0.5) * 34 * valley;
  h += hash2(Math.floor(x / 90), Math.floor(z / 90)) * 9 * valley;
  // The river carves a soft channel east of the field.
  const riverX = 430 + Math.sin(z * 0.0016) * 150;
  const rd = Math.abs(x - riverX);
  if (rd < 70) h = Math.min(h, 2 + rd * 0.05);
  if (Math.abs(x) < 120 && z > RUNWAY.farZ - 160 && z < RUNWAY.nearZ + 220) h = Math.min(h, 1.5);
  return h;
}

export function makeCamera(plane) {
  const fx = Math.sin(plane.heading), fz = -Math.cos(plane.heading);
  return {
    x: plane.x - fx * 30, z: plane.z - fz * 30, y: plane.alt + 8,
    fx, fz, rx: Math.cos(plane.heading), rz: Math.sin(plane.heading),
    horizon: VIEW.height * 0.455 + plane.pitch * 330,
  };
}

export function project(cam, x, y, z) {
  const dx = x - cam.x, dz = z - cam.z;
  const fwd = dx * cam.fx + dz * cam.fz;
  const right = dx * cam.rx + dz * cam.rz;
  if (fwd < 6) return null;
  const s = VIEW.focal / fwd;
  return { x: VIEW.width / 2 + right * s, y: cam.horizon - (y - cam.y) * s, s, fwd };
}

function poly(ctx, pts, fill) {
  if (pts.some((p) => !p)) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

export function drawSky(ctx, plane, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, "#2e5f86"); g.addColorStop(0.42, "#7fb2c4");
  g.addColorStop(0.68, "#f4c98b"); g.addColorStop(1, "#f7dfae");
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Dawn sun, fixed to the north-east so it sweeps as the pilot turns.
  const sunBearing = 0.7 - plane.heading;
  const sx = VIEW.width / 2 + Math.sin(sunBearing) * 620;
  const sy = VIEW.height * 0.40 - Math.cos(sunBearing) * 26;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 260);
  glow.addColorStop(0, "rgba(255,236,190,.95)");
  glow.addColorStop(0.25, "rgba(255,196,120,.55)");
  glow.addColorStop(1, "rgba(255,180,110,0)");
  ctx.fillStyle = glow; ctx.fillRect(sx - 270, sy - 270, 540, 540);
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fillStyle = "#fff3cf"; ctx.fill();
  // Far ridge silhouettes, two parallax layers.
  for (const [base, amp, col, par] of [[352, 62, "rgba(74,105,128,.55)", 90],
                                        [386, 44, "rgba(58,92,96,.65)", 150]]) {
    ctx.beginPath(); ctx.moveTo(0, VIEW.height);
    for (let x = 0; x <= VIEW.width; x += 32) {
      const n = hash2(Math.floor((x + plane.heading * par) / 64), par);
      ctx.lineTo(x, base - n * amp - Math.sin(x * 0.006 + plane.heading * 2) * 14);
    }
    ctx.lineTo(VIEW.width, VIEW.height); ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
  }
  drawClouds(ctx, plane, t);
}

const CLOUDS = Array.from({ length: 26 }, (_, i) => ({
  x: (hash2(i, 7) - 0.5) * 2600, z: (hash2(i, 13) - 0.5) * 2600,
  y: 235 + hash2(i, 21) * 130, r: 60 + hash2(i, 31) * 90,
}));

function drawClouds(ctx, plane, t) {
  const cam = makeCamera(plane);
  const sorted = CLOUDS.map((c) => ({ c, p: project(cam, c.x + t * 2.2, c.y, c.z) }))
    .filter((o) => o.p && o.p.fwd < 2400).sort((a, b) => b.p.fwd - a.p.fwd);
  for (const { c, p } of sorted) {
    const r = c.r * p.s * 0.55;
    if (r < 4) continue;
    ctx.fillStyle = "rgba(255,248,238,.82)";
    for (const [ox, oy, rr] of [[0, 0, 1], [-0.8, 0.16, 0.68], [0.85, 0.14, 0.72], [0.2, -0.3, 0.6]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + ox * r, p.y + oy * r * 0.5, r * rr, r * rr * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(244,190,140,.35)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y + r * 0.22, r * 0.95, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function tileColor(x, z, h) {
  const riverX = 430 + Math.sin(z * 0.0016) * 150;
  if (Math.abs(x - riverX) < 34) return "#3f7f96";
  if (Math.abs(x - riverX) < 52) return "#8fae7d";
  const n = hash2(Math.floor(x / 50), Math.floor(z / 50));
  if (h > 205) return n > 0.5 ? "#8b979c" : "#9aa5a8";
  if (h > 140) return n > 0.5 ? "#5f7f63" : "#6b8a68";
  if (h > 92) return n > 0.5 ? "#5d7d5a" : "#68855f";
  if (h > 38) return n > 0.5 ? "#6f9455" : "#7da05c";
  // Valley floor: a patchwork of dawn-lit fields.
  const field = hash2(Math.floor(x / 150), Math.floor(z / 150));
  if (field > 0.78) return "#c9a95e";
  if (field > 0.58) return "#93ad5e";
  return n > 0.5 ? "#7fae62" : "#8ab86a";
}

export function drawTerrain(ctx, plane) {
  const cam = makeCamera(plane);
  const step = 50, range = 1150;
  const tiles = [];
  const x0 = Math.floor((plane.x - range) / step) * step;
  const z0 = Math.floor((plane.z - range) / step) * step;
  for (let x = x0; x < plane.x + range; x += step) {
    for (let z = z0; z < plane.z + range; z += step) {
      const cx = x + step / 2, cz = z + step / 2;
      const dx = cx - cam.x, dz = cz - cam.z;
      const fwd = dx * cam.fx + dz * cam.fz;
      if (fwd < 8 || fwd > range) continue;
      const right = dx * cam.rx + dz * cam.rz;
      if (Math.abs(right) > fwd * 1.25 + 120) continue;
      tiles.push({ x, z, fwd });
    }
  }
  tiles.sort((a, b) => b.fwd - a.fwd);
  for (const { x, z } of tiles) {
    const corners = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]]
      .map(([px, pz]) => project(cam, px, terrainHeight(px, pz), pz));
    const h = terrainHeight(x + step / 2, z + step / 2);
    poly(ctx, corners, tileColor(x + step / 2, z + step / 2, h));
  }
  drawRunway(ctx, cam);
  drawTrees(ctx, cam, plane);
  drawBuildings(ctx, cam);
}

function drawRunway(ctx, cam) {
  const hw = RUNWAY.halfWidth;
  const strip = [[-hw, RUNWAY.nearZ], [hw, RUNWAY.nearZ], [hw, RUNWAY.farZ], [-hw, RUNWAY.farZ]]
    .map(([x, z]) => project(cam, x, 0.4, z));
  poly(ctx, strip, "#3c4147");
  // Threshold bars and centreline dashes.
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const bx = i * 4.6;
    poly(ctx, [[bx - 1.4, RUNWAY.nearZ - 6], [bx + 1.4, RUNWAY.nearZ - 6],
               [bx + 1.4, RUNWAY.nearZ - 34], [bx - 1.4, RUNWAY.nearZ - 34]]
      .map(([x, z]) => project(cam, x, 0.7, z)), "#f4efe2");
  }
  for (let z = RUNWAY.nearZ - 70; z > RUNWAY.farZ + 30; z -= 52) {
    poly(ctx, [[-1.1, z], [1.1, z], [1.1, z - 26], [-1.1, z - 26]]
      .map(([x, zz]) => project(cam, x, 0.7, zz)), "#f7e9bd");
  }
  // Edge lights, lit for the dawn arrival.
  for (let z = RUNWAY.nearZ; z >= RUNWAY.farZ; z -= 44) {
    for (const x of [-hw - 3, hw + 3]) {
      const p = project(cam, x, 1.6, z);
      if (!p) continue;
      const r = clamp(2.6 * p.s, 1.2, 7);
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.4);
      glow.addColorStop(0, "rgba(255,214,130,.95)");
      glow.addColorStop(1, "rgba(255,190,90,0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawTrees(ctx, cam, plane) {
  const step = 64, range = 820;
  const x0 = Math.floor((plane.x - range) / step) * step;
  const z0 = Math.floor((plane.z - range) / step) * step;
  const trees = [];
  for (let x = x0; x < plane.x + range; x += step) {
    for (let z = z0; z < plane.z + range; z += step) {
      const n = hash2(x / step, z / step);
      if (n < 0.52) continue;
      const tx = x + n * 40, tz = z + hash2(z / step, x / step) * 40;
      if (Math.abs(tx) < 90 && tz > RUNWAY.farZ - 80 && tz < RUNWAY.nearZ + 120) continue;
      const h = terrainHeight(tx, tz);
      if (h > 170) continue;
      const p = project(cam, tx, h, tz);
      if (p && p.fwd < range) trees.push({ p, h, n });
    }
  }
  trees.sort((a, b) => b.p.fwd - a.p.fwd);
  for (const { p, n } of trees.slice(0, 260)) {
    const size = clamp(15 * p.s, 1.5, 46);
    ctx.fillStyle = n > 0.8 ? "#2e5d3a" : "#38684a";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - size * 1.7);
    ctx.lineTo(p.x - size * 0.42, p.y);
    ctx.lineTo(p.x + size * 0.42, p.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,205,140,.28)";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - size * 1.7);
    ctx.lineTo(p.x, p.y);
    ctx.lineTo(p.x + size * 0.42, p.y);
    ctx.closePath(); ctx.fill();
  }
}

const BUILDINGS = [
  { x: -95, z: 190, w: 34, d: 58, h: 13, roof: "#8a4f3d", wall: "#e8dcc4" }, // hangar
  { x: -92, z: 90, w: 22, d: 30, h: 10, roof: "#5d6d7a", wall: "#f0e6cf" },
  { x: 88, z: 150, w: 20, d: 26, h: 9, roof: "#7a4a3a", wall: "#e6d3ae" },
  { x: 96, z: 40, w: 16, d: 20, h: 22, roof: "#43525e", wall: "#dfe5e2" }, // tower
  { x: -150, z: -40, w: 26, d: 26, h: 8, roof: "#96604a", wall: "#efe0c2" },
  { x: 160, z: -120, w: 24, d: 34, h: 8, roof: "#6d7f63", wall: "#e9dcbd" },
];

function drawBuildings(ctx, cam) {
  const items = BUILDINGS.map((b) => ({ b, p: project(cam, b.x, 0, b.z) }))
    .filter((o) => o.p).sort((a, b) => b.p.fwd - a.p.fwd);
  for (const { b } of items) {
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
    const base = terrainHeight(b.x, b.z);
    const top = base + b.h;
    // Two visible walls plus the roof, enough to read as a building at speed.
    poly(ctx, [[x0, base, z1], [x1, base, z1], [x1, top, z1], [x0, top, z1]]
      .map(([x, y, z]) => project(cam, x, y, z)), b.wall);
    poly(ctx, [[x1, base, z1], [x1, base, z0], [x1, top, z0], [x1, top, z1]]
      .map(([x, y, z]) => project(cam, x, y, z)), "#cdbb98");
    poly(ctx, [[x0 - 2, top, z1 + 2], [x1 + 2, top, z1 + 2], [x1 + 2, top + 3, z0 - 2], [x0 - 2, top + 3, z0 - 2]]
      .map(([x, y, z]) => project(cam, x, y, z)), b.roof);
    // Lit windows.
    const p = project(cam, b.x, base + b.h * 0.55, z1);
    if (p && p.fwd < 700) {
      ctx.fillStyle = "rgba(255,214,130,.95)";
      const s = clamp(2.2 * p.s, 1, 6);
      for (let i = -1; i <= 1; i++) ctx.fillRect(p.x + i * s * 3.4 - s / 2, p.y - s / 2, s, s * 1.3);
    }
  }
}

export function drawRings(ctx, plane, nextIndex, t) {
  const cam = makeCamera(plane);
  const order = RINGS.map((r, i) => ({ r, i, d: Math.hypot(r.x - plane.x, r.z - plane.z) }))
    .sort((a, b) => b.d - a.d);
  for (const { r, i } of order) {
    const isNext = i === nextIndex, done = i < nextIndex;
    const radius = 27;
    const pts = [];
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      // Circle in the plane facing the course direction through the ring.
      const rx = Math.cos(r.yaw), rz = Math.sin(r.yaw);
      const px = r.x + Math.cos(a) * radius * rx;
      const pz = r.z + Math.cos(a) * radius * rz;
      const py = r.alt + Math.sin(a) * radius;
      pts.push(project(cam, px, py, pz));
    }
    if (pts.some((p) => !p)) continue;
    const centre = project(cam, r.x, r.alt, r.z);
    const width = clamp(1.5 * (centre ? centre.s : 1), 2, 15);
    ctx.beginPath();
    pts.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    if (isNext) {
      ctx.strokeStyle = "rgba(255,176,64,.38)"; ctx.lineWidth = width * 3.1; ctx.stroke();
      ctx.strokeStyle = "#ffb040"; ctx.lineWidth = width; ctx.stroke();
      ctx.strokeStyle = "rgba(255,244,214,.95)"; ctx.lineWidth = Math.max(1.4, width * 0.34); ctx.stroke();
      // Pulsing chevrons point the way through.
      if (centre && centre.fwd < 900) {
        const s = clamp(9 * centre.s, 5, 30) * (1 + Math.sin(t * 5) * 0.14);
        ctx.fillStyle = "#ffd98a";
        ctx.beginPath();
        ctx.moveTo(centre.x, centre.y - s);
        ctx.lineTo(centre.x + s * 0.62, centre.y + s * 0.4);
        ctx.lineTo(centre.x - s * 0.62, centre.y + s * 0.4);
        ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.strokeStyle = done ? "rgba(120,220,150,.5)" : "rgba(110,220,215,.55)";
      ctx.lineWidth = Math.max(1.6, width * 0.62); ctx.stroke();
    }
  }
}
