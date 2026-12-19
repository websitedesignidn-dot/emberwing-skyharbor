// Cockpit HUD: compass strip, speed and altitude tapes, artificial
// horizon, fuel / damage / throttle bars, mission card and minimap.
import { VIEW, RINGS, RUNWAY, clamp, headingDeg, wrapAngle } from "./config.js";

const INK = "#fff3d9", DIM = "rgba(255,243,217,.72)", PANEL = "rgba(10,26,32,.62)";
const GOLD = "#ffb040", TEAL = "#6ee7d8", RED = "#ff6a55";

function panel(ctx, x, y, w, h, r = 12) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PANEL; ctx.fill();
  ctx.strokeStyle = "rgba(255,217,138,.35)"; ctx.lineWidth = 1.4; ctx.stroke();
}
function text(ctx, s, x, y, size, col = INK, align = "left", weight = 700) {
  ctx.font = `${weight} ${size}px "Avenir Next","Segoe UI",system-ui,sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}

export function drawCompass(ctx, plane, targetBearing) {
  const w = 460, x = VIEW.width / 2 - w / 2, y = 16;
  panel(ctx, x, y, w, 44, 12);
  const deg = headingDeg(plane.heading);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 6, y + 4, w - 12, 36, 9); ctx.clip();
  for (let hd = Math.floor((deg - 60) / 5) * 5; hd <= deg + 60; hd += 5) {
    const d = hd - deg;
    const heading = ((hd % 360) + 360) % 360;
    const px = VIEW.width / 2 + d * 3.6;
    const major = heading % 30 === 0;
    ctx.strokeStyle = major ? INK : DIM; ctx.lineWidth = major ? 2.2 : 1.2;
    ctx.beginPath(); ctx.moveTo(px, y + 30); ctx.lineTo(px, y + (major ? 16 : 23)); ctx.stroke();
    if (major) {
      const label = { 0: "N", 90: "E", 180: "S", 270: "W", 360: "N" }[heading] || String(heading / 10).padStart(2, "0");
      text(ctx, label, px, y + 11, 13, label.length === 1 ? GOLD : INK, "center", 800);
    }
  }
  if (targetBearing !== null) {
    const rel = wrapAngle(targetBearing - plane.heading) * 180 / Math.PI;
    if (Math.abs(rel) < 62) {
      const px = VIEW.width / 2 + rel * 3.6;
      ctx.save(); ctx.translate(px, y + 34); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = GOLD; ctx.fillRect(-5, -5, 10, 10); ctx.restore();
    }
  }
  ctx.restore();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(VIEW.width / 2 - 7, y + 2); ctx.lineTo(VIEW.width / 2 + 7, y + 2);
  ctx.lineTo(VIEW.width / 2, y + 12); ctx.closePath(); ctx.fill();
  text(ctx, `${String(deg).padStart(3, "0")}°`, VIEW.width / 2, y + 56, 17, INK, "center", 800);
}

function tape(ctx, x, y, h, value, step, unit, label, format) {
  panel(ctx, x, y, 86, h, 12);
  text(ctx, label, x + 43, y + 16, 11, DIM, "center", 800);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 4, y + 26, 78, h - 58, 8); ctx.clip();
  const mid = y + h / 2;
  for (let v = Math.floor((value - step * 4) / step) * step; v < value + step * 4.5; v += step) {
    if (v < 0) continue;
    const py = mid - (v - value) * (h / (step * 7));
    ctx.strokeStyle = DIM; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 10, py); ctx.lineTo(x + 26, py); ctx.stroke();
    text(ctx, format(v), x + 30, py, 13, INK, "left", 700);
  }
  ctx.restore();
  ctx.fillStyle = "rgba(255,176,64,.92)";
  ctx.beginPath(); ctx.roundRect(x + 8, mid - 15, 70, 30, 7); ctx.fill();
  text(ctx, format(Math.round(value)), x + 43, mid + 1, 19, "#241708", "center", 900);
  text(ctx, unit, x + 43, y + h - 14, 11, DIM, "center", 800);
}

export function drawTapes(ctx, plane) {
  tape(ctx, 22, 190, 300, plane.speed, 20, "KNOTS", "AIRSPEED", (v) => String(v));
  tape(ctx, VIEW.width - 108, 190, 300, plane.alt * 3.281, 200, "FEET", "ALTITUDE",
       (v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v));
}

export function drawHorizon(ctx, plane) {
  const x = 66, y = VIEW.height - 96, r = 44;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y); ctx.rotate(plane.bank);
  const off = plane.pitch * 90;
  ctx.fillStyle = "#4d84a8"; ctx.fillRect(-r - 8, -r - 8 + off, (r + 8) * 2, r + 8);
  ctx.fillStyle = "#7a5a38"; ctx.fillRect(-r - 8, off, (r + 8) * 2, r + 8);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-r, off); ctx.lineTo(r, off); ctx.stroke();
  ctx.lineWidth = 1.4; ctx.strokeStyle = DIM;
  for (const d of [-24, -12, 12, 24]) {
    ctx.beginPath(); ctx.moveTo(-16, off + d); ctx.lineTo(16, off + d); ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,217,138,.6)"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 30, y); ctx.lineTo(x - 10, y); ctx.lineTo(x, y + 7);
  ctx.lineTo(x + 10, y); ctx.lineTo(x + 30, y); ctx.stroke();
  text(ctx, "ATTITUDE", x, y + r + 13, 10, DIM, "center", 800);
}

function bar(ctx, x, y, w, label, frac, col) {
  text(ctx, label, x, y, 11, DIM, "left", 800);
  ctx.beginPath(); ctx.roundRect(x + 62, y - 6, w, 12, 6);
  ctx.fillStyle = "rgba(255,243,217,.18)"; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x + 62, y - 6, Math.max(0, w * clamp(frac, 0, 1)), 12, 6);
  ctx.fillStyle = col; ctx.fill();
}

export function drawSystems(ctx, plane) {
  const x = 132, y = VIEW.height - 146;
  panel(ctx, x, y, 252, 104, 12);
  bar(ctx, x + 14, y + 22, 100, "THROTTLE", plane.throttle, TEAL);
  bar(ctx, x + 14, y + 48, 100, "FUEL", plane.fuel / 100, plane.fuel < 22 ? RED : GOLD);
  bar(ctx, x + 14, y + 74, 100, "AIRFRAME", 1 - plane.damage / 100, plane.damage > 55 ? RED : "#8fe388");
  text(ctx, plane.gear ? "GEAR DOWN" : "GEAR UP", x + 226, y + 22, 12,
       plane.gear ? "#8fe388" : DIM, "right", 900);
  text(ctx, `${Math.round(plane.vspeed * 197)} FT/MIN`, x + 226, y + 48, 12, INK, "right", 800);
  text(ctx, plane.stalled ? "STALL" : "FLYING", x + 226, y + 74, 12,
       plane.stalled ? RED : TEAL, "right", 900);
}

export function drawMission(ctx, game) {
  const x = 22, y = 18;
  panel(ctx, x, y, 330, 118, 14);
  text(ctx, "SKYHARBOR DAWN SORTIE", x + 16, y + 20, 12, GOLD, "left", 900);
  const next = RINGS[game.ringIndex];
  const objective = next
    ? `Ring ${game.ringIndex + 1}/8 — ${next.label}`
    : "All rings flown — land at Skyharbor";
  text(ctx, objective, x + 16, y + 46, 19, INK, "left", 850);
  const target = next || { x: 0, z: -40 };
  const dist = Math.hypot(target.x - game.plane.x, target.z - game.plane.z);
  text(ctx, `${(dist / 1000).toFixed(2)} km · score ${game.score}`, x + 16, y + 72, 14, DIM, "left", 700);
  const mm = String(Math.floor(game.time / 60)).padStart(2, "0");
  const ss = String(Math.floor(game.time % 60)).padStart(2, "0");
  text(ctx, `TIME ${mm}:${ss}`, x + 16, y + 96, 13, TEAL, "left", 850);
  // Ring pips.
  for (let i = 0; i < RINGS.length; i++) {
    ctx.beginPath(); ctx.arc(x + 196 + i * 16, y + 96, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = i < game.ringIndex ? "#8fe388" : i === game.ringIndex ? GOLD : "rgba(255,243,217,.28)";
    ctx.fill();
  }
}

export function drawMinimap(ctx, game) {
  const w = 196, h = 196, x = VIEW.width - w - 22, y = VIEW.height - h - 22;
  panel(ctx, x, y, w, h, 14);
  text(ctx, "VALLEY CHART", x + 14, y + 17, 11, GOLD, "left", 900);
  const sx = (wx) => x + w / 2 + wx * 0.07;
  const sz = (wz) => y + h / 2 + wz * 0.07;
  // River and runway.
  ctx.strokeStyle = "rgba(110,200,225,.8)"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath();
  for (let z = -1300; z <= 700; z += 90) {
    const rx = 430 + Math.sin(z * 0.0016) * 150;
    z === -1300 ? ctx.moveTo(sx(rx), sz(z)) : ctx.lineTo(sx(rx), sz(z));
  }
  ctx.stroke();
  ctx.strokeStyle = "#f4efe2"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(sx(0), sz(RUNWAY.nearZ)); ctx.lineTo(sx(0), sz(RUNWAY.farZ)); ctx.stroke();
  RINGS.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(sx(r.x), sz(r.z), i === game.ringIndex ? 8 : 5.5, 0, Math.PI * 2);
    ctx.strokeStyle = i < game.ringIndex ? "#8fe388" : i === game.ringIndex ? GOLD : TEAL;
    ctx.lineWidth = 2.6; ctx.stroke();
  });
  // Aircraft arrow.
  const px = sx(game.plane.x), py = sz(game.plane.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(game.plane.heading);
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8);
  ctx.closePath(); ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.strokeStyle = "#17323a"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
  text(ctx, "N", x + w - 16, y + 17, 12, INK, "center", 900);
}

export function drawReticle(ctx, plane) {
  const cx = VIEW.width / 2, cy = VIEW.height * 0.46;
  ctx.strokeStyle = "rgba(255,243,217,.75)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 20, cy);
  ctx.moveTo(cx + 20, cy); ctx.lineTo(cx + 34, cy);
  ctx.moveTo(cx, cy - 30); ctx.lineTo(cx, cy - 20);
  ctx.stroke();
  // Flight-path marker drifts with pitch and bank.
  const fx = cx - plane.bank * 54, fy = cy - plane.pitch * 150;
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(fx, fy, 8, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(fx - 20, fy); ctx.lineTo(fx - 10, fy);
  ctx.moveTo(fx + 10, fy); ctx.lineTo(fx + 20, fy); ctx.stroke();
}

export function drawWarnings(ctx, game, t) {
  const msgs = [];
  if (game.plane.stalled) msgs.push("STALL — LOWER THE NOSE, ADD POWER");
  if (game.plane.fuel < 18) msgs.push("LOW FUEL — HEAD FOR SKYHARBOR");
  if (game.plane.alt < 34 && game.ringIndex >= RINGS.length && !game.plane.gear)
    msgs.push("GEAR UP — PRESS G BEFORE LANDING");
  if (game.plane.damage > 60) msgs.push("AIRFRAME DAMAGED — LAND GENTLY");
  msgs.forEach((m, i) => {
    if ((t * 2 + i) % 2 > 1.55) return;
    const w = 430, x = VIEW.width / 2 - w / 2, y = 96 + i * 40;
    panel(ctx, x, y, w, 34, 10);
    text(ctx, m, VIEW.width / 2, y + 18, 15, RED, "center", 900);
  });
  if (game.toast && game.toastUntil > t) {
    const w = 520, x = VIEW.width / 2 - w / 2, y = VIEW.height - 168;
    panel(ctx, x, y, w, 42, 12);
    text(ctx, game.toast, VIEW.width / 2, y + 22, 18, GOLD, "center", 850);
  }
}

export function drawControlsHint(ctx) {
  const s = "A/D or ←/→ bank · W/S throttle · ↑/↓ pitch · mouse drag steer · G gear · Space boost · P pause · M mute · R restart";
  const w = 880, x = VIEW.width / 2 - w / 2, y = VIEW.height - 34;
  panel(ctx, x, y, w, 26, 9);
  text(ctx, s, VIEW.width / 2, y + 14, 12.5, DIM, "center", 700);
}
