// Emberwing — Skyharbor Dawn: flight model, missions and game states.
// Fly the dawn courier route: eight rings over the valley, then land.
// Throttle discipline matters — fuel burns, slow flight stalls, and a
// heavy arrival bends the airframe.
import { VIEW, PLANE, RINGS, RUNWAY, clamp, lerp, wrapAngle } from "./config.js";
import { drawSky, drawTerrain, drawRings, terrainHeight, makeCamera, project } from "./world.js";
import { drawAircraft, drawGroundShadow } from "./aircraft.js";
import {
  drawCompass, drawTapes, drawHorizon, drawSystems, drawMission,
  drawMinimap, drawReticle, drawWarnings, drawControlsHint,
} from "./hud.js";
import { FlightAudio } from "./audio.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
if (!ctx) document.body.classList.add("no-canvas");
const audio = new FlightAudio();
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

function freshPlane() {
  return {
    x: PLANE.start.x, z: PLANE.start.z, alt: PLANE.start.alt,
    heading: PLANE.start.heading, speed: PLANE.start.speed,
    throttle: PLANE.start.throttle, bank: 0, pitch: 0.04, vspeed: 0,
    fuel: 100, damage: 0, gear: false, stalled: false, boost: false,
  };
}

const game = {
  state: "title", plane: freshPlane(), ringIndex: 0, score: 0,
  time: 0, toast: "", toastUntil: 0, endTitle: "", endLines: [],
  keys: new Set(), mouse: null, warnAt: 0,
};

function reset(state = "flying") {
  game.plane = freshPlane();
  game.ringIndex = 0; game.score = 0; game.time = 0;
  game.state = state; game.toast = ""; game.endTitle = ""; game.endLines = [];
}

function toast(msg, t) { game.toast = msg; game.toastUntil = t + 3.4; }

function targetPoint() {
  return RINGS[game.ringIndex] || { x: 0, z: -60, alt: 12, label: "Skyharbor runway" };
}
function targetBearing() {
  const tp = targetPoint();
  return Math.atan2(tp.x - game.plane.x, -(tp.z - game.plane.z));
}

function step(dt, t) {
  const p = game.plane, k = game.keys;
  game.time += dt;
  // Controls: bank, pitch, throttle; mouse drag adds gentle steering.
  const bankIn = (k.has("arrowleft") || k.has("a") ? -1 : 0) + (k.has("arrowright") || k.has("d") ? 1 : 0);
  const pitchIn = (k.has("arrowup") ? 1 : 0) + (k.has("arrowdown") ? -1 : 0);
  let bankTarget = bankIn * PLANE.maxBank;
  let pitchTarget = pitchIn * PLANE.maxPitch;
  if (game.mouse) {
    bankTarget = clamp(game.mouse.dx * 0.004, -PLANE.maxBank, PLANE.maxBank);
    pitchTarget = clamp(-game.mouse.dy * 0.0026, -PLANE.maxPitch, PLANE.maxPitch);
  }
  p.bank = lerp(p.bank, bankTarget, 1 - Math.exp(-dt * 3.4));
  p.pitch = lerp(p.pitch, pitchTarget + (p.stalled ? -0.34 : 0), 1 - Math.exp(-dt * 2.8));
  if (k.has("w")) p.throttle = clamp(p.throttle + dt * 0.55, 0, 1);
  if (k.has("s")) p.throttle = clamp(p.throttle - dt * 0.55, 0, 1);
  p.boost = k.has(" ") && p.fuel > 1;

  // Airspeed: thrust against drag, gravity along the flight path, gear drag.
  const thrust = (p.fuel > 0 ? p.throttle : 0) * 34 + (p.boost ? 17 : 0);
  const drag = 0.00165 * p.speed * p.speed + (p.gear ? 2.6 : 0);
  p.speed = clamp(p.speed + (thrust - drag - Math.sin(p.pitch) * 26) * dt, 0, PLANE.maxSpeed);
  p.stalled = p.speed < PLANE.stallSpeed && p.alt > terrainHeight(p.x, p.z) + 6;
  if (p.stalled && t - game.warnAt > 1.1) { audio.warn(); game.warnAt = t; }

  // Turn rate grows with bank and fades at low speed; wind nudges the nose.
  const authority = clamp(p.speed / PLANE.cruiseSpeed, 0.25, 1.25);
  p.heading = wrapAngle(p.heading + Math.tan(p.bank) * 0.42 * authority * dt
    + Math.sin(t * 0.37) * 0.0035 * dt * 8);

  const climb = Math.sin(p.pitch) * p.speed * 0.51 - (p.stalled ? 13 : 0)
    - Math.max(0, PLANE.stallSpeed - p.speed) * 0.22;
  p.vspeed = lerp(p.vspeed, climb, 1 - Math.exp(-dt * 2.2));
  p.alt += p.vspeed * dt;
  const groundSpeed = p.speed * 0.514 * Math.cos(p.pitch);
  p.x += Math.sin(p.heading) * groundSpeed * dt;
  p.z += -Math.cos(p.heading) * groundSpeed * dt;
  p.x = clamp(p.x, -2400, 2400); p.z = clamp(p.z, -2400, 1600);
  p.alt = Math.min(p.alt, 620);
  p.fuel = clamp(p.fuel - dt * PLANE.fuelBurn * (0.35 + p.throttle * 1.5) * (p.boost ? 2.3 : 1), 0, 100);

  // Ring capture: generous sphere, checked only for the next ring.
  const ring = RINGS[game.ringIndex];
  if (ring) {
    const d = Math.hypot(p.x - ring.x, p.z - ring.z, (p.alt - ring.alt) * 1.15);
    if (d < 34) {
      game.ringIndex += 1;
      const centred = clamp(1 - d / 34, 0, 1);
      const gained = 250 + Math.round(centred * 250);
      game.score += gained;
      audio.ring();
      toast(game.ringIndex >= RINGS.length
        ? `Last ring +${gained} — gear down (G), land at Skyharbor`
        : `${ring.label} threaded +${gained}`, t);
    }
  }
  checkGround(dt, t);
  audio.update(p, game.state === "flying");
}

function finish(title, lines, won) {
  game.state = won ? "landed" : "crashed";
  game.endTitle = title; game.endLines = lines;
  if (won) audio.fanfare(); else audio.thump(true);
  audio.update(game.plane, false);
}

function checkGround(dt, t) {
  const p = game.plane;
  const ground = terrainHeight(p.x, p.z);
  if (p.alt > ground + 2.2) return;
  const onRunway = Math.abs(p.x) < RUNWAY.halfWidth + 4
    && p.z < RUNWAY.nearZ && p.z > RUNWAY.farZ;
  const aligned = Math.abs(wrapAngle(p.heading)) < 0.34 || Math.abs(wrapAngle(p.heading - Math.PI)) < 0.34;
  const gentle = p.vspeed > -7.5, slowEnough = p.speed < 104;
  if (onRunway && p.gear && aligned && gentle && slowEnough) {
    p.alt = ground + 2.2;
    const fuelBonus = Math.round(p.fuel * 6);
    const hullBonus = Math.round((100 - p.damage) * 4);
    const timeBonus = Math.max(0, 900 - Math.round(game.time * 2));
    game.score += 600 + fuelBonus + hullBonus + timeBonus;
    finish("Dawn delivery complete", [
      `Rings ${game.ringIndex}/8 · time ${Math.floor(game.time / 60)}:${String(Math.floor(game.time % 60)).padStart(2, "0")}`,
      `Fuel bonus +${fuelBonus} · airframe +${hullBonus} · time +${timeBonus}`,
      `Final score ${game.score}`,
      "Press R to fly the route again.",
    ], true);
    return;
  }
  if (onRunway && p.gear && gentle && p.speed >= 104) {
    // Fast arrival: bounce, bend something, keep rolling airborne briefly.
    p.damage = clamp(p.damage + 22, 0, 100);
    p.alt = ground + 9; p.vspeed = 5; p.speed *= 0.82;
    audio.thump(true);
    toast("Too fast — bounced! Slow below 104 kt and come round again.", t);
    if (p.damage >= 100) finish("Airframe written off", ["The bounce was one too many.", `Score ${game.score} · Press R to retry.`], false);
    return;
  }
  if (!onRunway && gentle && p.gear && p.speed < 72 && ground < 30) {
    p.damage = clamp(p.damage + 30, 0, 100);
    p.alt = ground + 7; p.vspeed = 3.5; p.speed *= 0.7;
    audio.thump(true);
    toast("Rough field scrape — get back to the runway.", t);
    if (p.damage >= 100) finish("Down in the meadow", ["The courier route ends in the grass.", `Score ${game.score} · Press R to retry.`], false);
    return;
  }
  const why = !p.gear ? "Gear-up arrival: the belly met the ground first."
    : !onRunway ? "Terrain does not forgive a heavy arrival."
    : !aligned ? "Sideways on the runway is still a crash."
    : "That descent rate was a controlled fall, briefly.";
  finish("The dawn route ends early", [
    why, `Rings ${game.ringIndex}/8 · score ${game.score}`,
    "Press R to fly again — throttle, bank and patience.",
  ], false);
}

function panel(x, y, w, h) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18);
  ctx.fillStyle = "rgba(9,24,31,.78)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,217,138,.5)"; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(s, x, y, size, col = "#fff3d9", align = "left", weight = 700) {
  ctx.font = `${weight} ${size}px "Avenir Next","Segoe UI",system-ui,sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillStyle = col;
  ctx.fillText(s, x, y);
}

function drawTitle() {
  panel(54, 120, 470, 438);
  text("EMBERWING", 88, 176, 54, "#ffb040", "left", 900);
  text("Skyharbor Dawn", 90, 222, 30, "#fff3d9", "left", 800);
  const lines = [
    "Thread eight gold rings over the valley,",
    "then land the courier plane at Skyharbor.",
    "",
    "A/D or ←/→  bank      W/S  throttle",
    "↑/↓  pitch               G  landing gear",
    "Mouse drag steers · Space boost · M mute",
    "",
    "Fuel burns. Slow flight stalls.",
    "A gentle arrival keeps the airframe whole.",
  ];
  lines.forEach((s, i) => text(s, 90, 272 + i * 27, 17, "rgba(255,243,217,.88)", "left", 650));
  ctx.beginPath(); ctx.roundRect(90, 492, 250, 46, 12);
  ctx.fillStyle = "#e8763a"; ctx.fill();
  text("ENTER — TAKE OFF", 215, 516, 18, "#fff7e8", "center", 900);
}

function drawEnd() {
  panel(VIEW.width / 2 - 320, 168, 640, 300);
  text(game.endTitle, VIEW.width / 2, 228, 38,
       game.state === "landed" ? "#8fe388" : "#ff8a70", "center", 900);
  game.endLines.forEach((s, i) =>
    text(s, VIEW.width / 2, 292 + i * 38, 20, "#fff3d9", "center", 700));
}

function draw(t) {
  const p = game.plane;
  drawSky(ctx, p, t);
  drawTerrain(ctx, p);
  drawGroundShadow(ctx, p, terrainHeight(p.x, p.z), project, makeCamera(p));
  drawRings(ctx, p, game.ringIndex, t);
  drawAircraft(ctx, p, t);
  if (game.state !== "title") {
    drawMission(ctx, game);
    drawCompass(ctx, p, targetBearing());
    drawTapes(ctx, p);
    drawHorizon(ctx, p);
    drawSystems(ctx, p);
    drawMinimap(ctx, game);
    drawReticle(ctx, p);
    drawWarnings(ctx, game, t);
    drawControlsHint(ctx);
  } else {
    drawCompass(ctx, p, targetBearing());
    drawTapes(ctx, p);
    drawTitle();
  }
  if (game.state === "landed" || game.state === "crashed") drawEnd();
  if (game.state === "paused") {
    panel(VIEW.width / 2 - 190, 292, 380, 116);
    text("PAUSED", VIEW.width / 2, 332, 34, "#ffb040", "center", 900);
    text("P to resume · R to restart", VIEW.width / 2, 374, 17, "#fff3d9", "center", 700);
  }
}

// Deterministic poses for the hand-in screenshots (?shot=start|play|end).
function applyShot() {
  if (!shot) return false;
  if (shot === "title") {
    reset("title");
    Object.assign(game.plane, { x: 0, z: 470, alt: 58, heading: 0.05, speed: 104,
      throttle: 0.68, bank: -0.14, pitch: 0.05, gear: true, fuel: 96 });
  } else if (shot === "start") {
    reset("flying");
    game.time = 9;
    Object.assign(game.plane, { x: -16, z: 90, alt: 84, heading: 0.04, speed: 110,
      throttle: 0.72, bank: -0.18, pitch: 0.07, vspeed: 640 / 197, gear: false, fuel: 94 });
    toast("Dawn sortie — thread the Harbor Gate ring", 10); game.toastUntil = 999;
  } else if (shot === "play") {
    reset("flying");
    game.ringIndex = 2; game.score = 940; game.time = 74;
    Object.assign(game.plane, { x: 350, z: -980, alt: 146, heading: 1.02, speed: 126,
      throttle: 0.74, bank: 0.42, pitch: 0.08, vspeed: 420 / 197, fuel: 71, damage: 0 });
    toast("Pine Shoulder threaded +460", 10); game.toastUntil = 999;
  } else if (shot === "end") {
    reset("flying");
    game.ringIndex = 8; game.score = 3860; game.time = 231;
    Object.assign(game.plane, { x: 4, z: 560, alt: 44, heading: 0.02, speed: 88,
      throttle: 0.38, bank: -0.05, pitch: -0.03, vspeed: -520 / 197, gear: true, fuel: 34 });
    toast("Final ring clear — gear down, runway ahead", 10); game.toastUntil = 999;
  } else return false;
  draw(shot === "play" ? 10.2 : 4.6);
  return true;
}

addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) e.preventDefault();
  audio.ensure();
  if (key === "enter" && game.state === "title") reset("flying");
  else if (key === "r") reset("flying");
  else if (key === "p" && (game.state === "flying" || game.state === "paused"))
    game.state = game.state === "flying" ? "paused" : "flying";
  else if (key === "g" && game.state === "flying") {
    game.plane.gear = !game.plane.gear;
    toast(game.plane.gear ? "Gear down and locked" : "Gear up", performance.now() / 1000);
  } else if (key === "m") toast(audio.toggleMute() ? "Sound muted" : "Sound on", performance.now() / 1000);
  game.keys.add(key);
});
addEventListener("keyup", (e) => game.keys.delete(e.key.toLowerCase()));
canvas.addEventListener("pointerdown", (e) => {
  audio.ensure();
  if (game.state === "title") { reset("flying"); return; }
  game.mouse = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
});
addEventListener("pointermove", (e) => {
  if (!game.mouse) return;
  game.mouse.dx = e.clientX - game.mouse.x;
  game.mouse.dy = e.clientY - game.mouse.y;
});
addEventListener("pointerup", () => { game.mouse = null; });

if (!applyShot()) {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    if (game.state === "flying") step(dt, t);
    else if (game.state === "title") {
      // Gentle attract flight behind the title panel.
      game.plane.bank = Math.sin(t * 0.4) * 0.16;
      game.plane.pitch = 0.04 + Math.sin(t * 0.55) * 0.02;
    }
    draw(t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
