// The Emberwing courier: a hand-drawn chase-view aircraft with lit
// instruments visible in the open cockpit, nav lights and a blurred prop.
import { VIEW, clamp } from "./config.js";

function shape(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

export function drawAircraft(ctx, plane, t) {
  const cx = VIEW.width / 2;
  const cy = VIEW.height * 0.66 - plane.pitch * 120 + Math.sin(t * 2.1) * 2.2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.bank * 0.86);
  const gear = plane.gear ? 1 : 0;

  // Soft shadow blob is drawn on the ground by the caller; here: prop blur.
  const propR = 74;
  ctx.save(); ctx.translate(0, -34); ctx.scale(1, 0.92);
  const blur = ctx.createRadialGradient(0, 0, 10, 0, 0, propR);
  blur.addColorStop(0, "rgba(240,240,235,0)");
  blur.addColorStop(0.78, "rgba(235,232,222,.10)");
  blur.addColorStop(0.96, "rgba(235,232,222,.34)");
  blur.addColorStop(1, "rgba(235,232,222,0)");
  ctx.fillStyle = blur;
  ctx.beginPath(); ctx.arc(0, 0, propR, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(t * 46);
  ctx.fillStyle = "rgba(46,42,40,.55)";
  for (const a of [0, Math.PI]) {
    ctx.save(); ctx.rotate(a);
    ctx.beginPath(); ctx.ellipse(0, -propR * 0.55, 7, propR * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Tailplane and fin (behind the fuselage from this angle).
  shape(ctx, [[-96, 66], [-18, 44], [18, 44], [96, 66], [88, 82], [-88, 82]], "#175e63");
  shape(ctx, [[-88, 76], [88, 76], [88, 82], [-88, 82]], "#e8763a");
  shape(ctx, [[-9, 58], [0, -6], [11, 58], [6, 74], [-6, 74]], "#1b6a70");
  shape(ctx, [[-3, 40], [0, 2], [5, 40], [3, 58], [-3, 58]], "#f2a541");

  // Main wing with dihedral, aileron lines and ember tips.
  shape(ctx, [[-252, -6], [-52, -34], [52, -34], [252, -6], [238, 22], [58, 2], [-58, 2], [-238, 22]], "#1d767c");
  shape(ctx, [[-252, -6], [-196, -14], [-190, 14], [-238, 22]], "#e8763a");
  shape(ctx, [[252, -6], [196, -14], [190, 14], [238, 22]], "#e8763a");
  shape(ctx, [[-190, -13], [-58, -30], [-58, 0], [-190, 13]], "#23858c");
  shape(ctx, [[190, -13], [58, -30], [58, 0], [190, 13]], "#23858c");
  ctx.strokeStyle = "rgba(8,44,48,.5)"; ctx.lineWidth = 2;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * 78, -27); ctx.lineTo(s * 76, 1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 150, -20); ctx.lineTo(s * 148, 8); ctx.stroke();
    // Roundel on each wing.
    ctx.beginPath(); ctx.arc(s * 128, -8, 17, 0, Math.PI * 2);
    ctx.fillStyle = "#f6ead2"; ctx.fill();
    ctx.beginPath(); ctx.arc(s * 128, -8, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#e8763a"; ctx.fill();
    ctx.beginPath(); ctx.arc(s * 128, -8, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#175e63"; ctx.fill();
  }

  // Landing gear struts and wheels when down.
  if (gear) {
    ctx.strokeStyle = "#2c3438"; ctx.lineWidth = 6; ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 44, 16); ctx.lineTo(s * 58, 58); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(s * 60, 66, 11, 15, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#20262a"; ctx.fill();
      ctx.beginPath(); ctx.ellipse(s * 60, 66, 4.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#cfd6d2"; ctx.fill();
    }
  }

  // Fuselage: cream spine over a teal belly, panel lines and exhausts.
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, "#15555b"); body.addColorStop(0.32, "#2b8a90");
  body.addColorStop(0.5, "#f6ead2"); body.addColorStop(0.68, "#2b8a90");
  body.addColorStop(1, "#15555b");
  ctx.beginPath();
  ctx.moveTo(0, -86);
  ctx.bezierCurveTo(30, -80, 44, -46, 42, -6);
  ctx.bezierCurveTo(40, 34, 24, 66, 10, 84);
  ctx.lineTo(-10, 84);
  ctx.bezierCurveTo(-24, 66, -40, 34, -42, -6);
  ctx.bezierCurveTo(-44, -46, -30, -80, 0, -86);
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = "rgba(10,50,54,.45)"; ctx.lineWidth = 2;
  for (const y of [-52, -18, 22, 52]) {
    ctx.beginPath(); ctx.ellipse(0, y, 40 - Math.abs(y) * 0.22, 7, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  }
  shape(ctx, [[-42, 6], [42, 6], [36, 20], [-36, 20]], "#e8763a");

  // Open cockpit: rim, pilot helmet and a lit instrument panel.
  ctx.beginPath(); ctx.ellipse(0, -16, 27, 40, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#12333a"; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = "#f2a541"; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -34, 21, 17, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#24424e"; ctx.fill();
  // Gauges with amber backlight.
  for (const [gx, gy] of [[-12, -38], [0, -42], [12, -38], [-7, -27], [7, -27]]) {
    ctx.beginPath(); ctx.arc(gx, gy, 4.6, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd98a"; ctx.fill();
    ctx.strokeStyle = "#7a4a1e"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.sin(t * 1.7 + gx) * 3.2, gy - 3); ctx.stroke();
  }
  // Pilot: helmet, goggles strap, scarf streaming in the slipstream.
  ctx.beginPath(); ctx.arc(0, -6, 15, 0, Math.PI * 2);
  ctx.fillStyle = "#8a5a3b"; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -9, 15, Math.PI * 1.02, Math.PI * 1.98);
  ctx.lineTo(15, -6); ctx.lineTo(-15, -6); ctx.closePath();
  ctx.fillStyle = "#5d3d28"; ctx.fill();
  ctx.fillStyle = "#2c3438"; ctx.fillRect(-15, -12, 30, 5);
  const scarf = Math.sin(t * 9) * 6;
  shape(ctx, [[-8, 4], [8, 4], [16 + scarf, 34], [4, 40], [-4 + scarf * 0.5, 30]], "#e8763a");
  // Windscreen glass glint.
  ctx.beginPath(); ctx.ellipse(0, -52, 20, 12, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.strokeStyle = "rgba(210,240,248,.85)"; ctx.lineWidth = 4; ctx.stroke();

  // Spinner and hub.
  ctx.beginPath(); ctx.ellipse(0, -80, 13, 17, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#e8763a"; ctx.fill();
  ctx.beginPath(); ctx.ellipse(-4, -86, 5, 8, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,226,190,.8)"; ctx.fill();

  // Navigation lights: red port, green starboard, white tail strobe.
  const blink = (t % 1.4) < 0.12;
  const lights = [[-250, 6, "#ff4b3e", true], [250, 6, "#3eff7a", true], [0, 86, "#ffffff", blink]];
  for (const [lx, ly, col, on] of lights) {
    if (!on) continue;
    const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, 26);
    glow.addColorStop(0, col); glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalAlpha = 0.75; ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, 26, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
  }
  ctx.restore();
}

export function drawGroundShadow(ctx, plane, groundAlt, projectFn, cam) {
  const p = projectFn(cam, plane.x, groundAlt + 0.5, plane.z);
  if (!p) return;
  const h = clamp(plane.alt - groundAlt, 0, 320);
  const w = clamp(150 * p.s * (1 - h / 700), 8, 190);
  ctx.save();
  ctx.translate(p.x, p.y); ctx.rotate(-plane.heading * 0 + plane.bank * 0.2);
  ctx.fillStyle = `rgba(20,34,30,${clamp(0.34 - h / 1100, 0.05, 0.34)})`;
  ctx.beginPath(); ctx.ellipse(0, 0, w, w * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.2, w * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
