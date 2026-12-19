// Emberwing — Skyharbor Dawn: shared constants, course and mission data.
// One dawn sortie: thread eight sky-rings over the valley, then bring the
// little courier plane home to Skyharbor's runway before the fuel runs dry.

export const VIEW = { width: 1280, height: 720, focal: 760 };

export const PLANE = {
  start: { x: 0, z: 430, alt: 64, heading: 0, speed: 96, throttle: 0.62 },
  minSpeed: 0, maxSpeed: 186, stallSpeed: 57, cruiseSpeed: 118,
  maxBank: 0.92, maxPitch: 0.46, fuelBurn: 0.34,
};

export const RUNWAY = { halfWidth: 19, nearZ: 300, farZ: -360, heading: 0 };

// Rings are flown in order. yaw is the course direction through the ring.
export const RINGS = [
  { x: 0,    z: -520,  alt: 92,  yaw: 0.00, label: "Harbor Gate" },
  { x: 260,  z: -900,  alt: 128, yaw: 0.55, label: "Pine Shoulder" },
  { x: 620,  z: -1080, alt: 168, yaw: 1.25, label: "Ember Ridge" },
  { x: 860,  z: -620,  alt: 205, yaw: 2.35, label: "Cloud Shelf" },
  { x: 620,  z: -180,  alt: 176, yaw: 2.95, label: "River Bend" },
  { x: 240,  z: 60,    alt: 138, yaw: 3.65, label: "Old Mill" },
  { x: -260, z: -80,   alt: 112, yaw: 4.55, label: "West Meadow" },
  { x: -180, z: -560,  alt: 96,  yaw: 5.55, label: "Final Approach" },
];

export const MISSIONS = [
  "Thread the gold ring — follow the compass diamond.",
  "Bank with A/D or drag the mouse; throttle with W/S.",
  "Watch fuel and airspeed: slow flight stalls.",
  "After the last ring, lower gear (G) and land on the runway.",
];

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
export function headingDeg(rad) {
  const d = Math.round(((rad * 180 / Math.PI) % 360 + 360) % 360);
  return d === 0 ? 360 : d;
}
// Deterministic hash noise so every seed of the valley is the same valley.
export function hash2(x, z) {
  let n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
