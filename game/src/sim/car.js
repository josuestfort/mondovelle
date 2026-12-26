// The racing car as a real body: weight, four springs, four tyres that grip until they slide, drag, downforce. Units: metres, kilograms, seconds.
import { clamp, smooth } from './math.js';
export const G = 9.81, CAR = { mass: 1300, ix: 1900, iy: 2150, iz: 640, com: .45, wheel: .384, front: 1.485, rear: 1.314, track: .86, rest: .37, k: 46000, c: 4100, half: 1.0, nose: 2.28, tail: 2.24 };
const { mass: M, ix: IX, iy: IY, iz: IZ, com: COM, wheel: RW, front: ZF, rear: ZR, track: TX, rest: REST, k: KS, c: CS } = CAR, HP = REST - .07 - COM + RW, BASE = ZF + ZR, GRIP = 2.02;
const PX = [-TX, TX, -TX, TX], PZ = [-ZF, -ZF, ZR, ZR], SURF = [1, .95, .97, 1, .62]; // grip by what the wheel stands on; the last one is grass and gravel
const POWER = 430e3, PUSH = 11800, DRAG = .9, LIFT = 1.15, BRAKE = 23000, NITRO = 7800;

export function makeCar(o = {}) {
  return { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, R: new Float64Array(9), i: 0, lat: 0, h: 0,
    steer: 0, gas: 0, brake: 0, drift: 0, nitro: false, tank: 35, power: 1, grip: 1, draft: 0, // what the driver does, and what the race adds
    comp: new Float64Array(4), spin: new Float64Array(4), slip: new Float64Array(4), load: new Float64Array(4), on: new Uint8Array(4), surf: new Uint8Array(4), angle: 0, speed: 0, fwd: 0, side: 0, beta: 0, air: 0, sliding: 0, ax: 0, ay: 0, az: 0, hit: 0, flip: 0, stuck: 0, off: 0, ...o };
}
/** Turns the car's position in space into three directions: right, up and back. */
export function frame(c) { const { qx: x, qy: y, qz: z, qw: w, R } = c; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); }
/** Puts the car on the road, facing along it. */
export function place(c, route, i, lat, speed = 0) {
  const s = route.spot(i, lat), g = route.ground(s.x, s.z, i, {}), h = s.h; c.x = s.x; c.z = s.z; c.i = i; c.lat = lat; c.h = h;
  const fx = Math.sin(h), fz = -Math.cos(h), d = fx * g.nx + fz * g.nz; let bx = -(fx - g.nx * d), by = g.ny * d, bz = -(fz - g.nz * d); const bl = Math.hypot(bx, by, bz); bx /= bl; by /= bl; bz /= bl; // back
  const ux = g.nx, uy = g.ny, uz = g.nz, rx = uy * bz - uz * by, ry = uz * bx - ux * bz, rz = ux * by - uy * bx, t = rx + uy + bz; // right = up x back
  if (t > 0) { const s4 = Math.sqrt(t + 1) * 2; c.qw = s4 / 4; c.qx = (uz - by) / s4; c.qy = (bx - rz) / s4; c.qz = (ry - ux) / s4; } else if (rx > uy && rx > bz) { const s4 = Math.sqrt(1 + rx - uy - bz) * 2; c.qw = (uz - by) / s4; c.qx = s4 / 4; c.qy = (ux + ry) / s4; c.qz = (bx + rz) / s4; } else if (uy > bz) { const s4 = Math.sqrt(1 + uy - rx - bz) * 2; c.qw = (bx - rz) / s4; c.qx = (ux + ry) / s4; c.qy = s4 / 4; c.qz = (by + uz) / s4; } else { const s4 = Math.sqrt(1 + bz - rx - uy) * 2; c.qw = (ry - ux) / s4; c.qx = (bx + rz) / s4; c.qy = (by + uz) / s4; c.qz = s4 / 4; }
  c.x += ux * COM; c.y = g.y + uy * COM; c.z += uz * COM; c.vx = fx * speed; c.vy = 0; c.vz = fz * speed; c.wx = c.wy = c.wz = 0; c.spin.fill(speed / RW); c.flip = c.stuck = c.off = 0; frame(c);
}
/** The widest useful angle of the front wheels: large when slow, small when fast. */
export const lock = v => Math.min(.54, Math.atan(BASE * GRIP * G * 1.06 / Math.max(16, v * v)) + .072);

const g = { i: 0, lat: 0, h: 0, y: 0, nx: 0, ny: 1, nz: 0, surf: 0, on: true };
/** One small step in time. */
export function drive(c, route, dt) {
  const R = c.R; frame(c); const rx = R[0], ry = R[3], rz = R[6], ux = R[1], uy = R[4], uz = R[7], bx = R[2], by = R[5], bz = R[8];
  const v2 = c.vx * c.vx + c.vy * c.vy + c.vz * c.vz, v = Math.sqrt(v2), fwd = -(c.vx * bx + c.vy * by + c.vz * bz), side = c.vx * rx + c.vy * ry + c.vz * rz; c.speed = v; c.fwd = fwd; c.side = side; c.beta = v > 3 ? Math.atan2(side, Math.abs(fwd)) : 0;
  let fx = 0, fy = -M * G, fz = 0, tx = 0, ty = 0, tz = 0; const force = (Fx, Fy, Fz, ox, oy, oz) => { fx += Fx; fy += Fy; fz += Fz; tx += oy * Fz - oz * Fy; ty += oz * Fx - ox * Fz; tz += ox * Fy - oy * Fx; };
  const wind = DRAG * (1 - .42 * c.draft) * v + 190 / Math.max(1, v); fx -= c.vx * wind; fy -= c.vy * wind; fz -= c.vz * wind;
  const max = lock(v), want = clamp(c.steer, -1, 1) * max; c.angle += clamp(want - c.angle, -4.2 * dt, 4.2 * dt); // positive: to the right
  const nitro = c.nitro && c.tank > 0 && c.gas > .1 ? 1 : 0, push = (c.gas * Math.min(PUSH, POWER / Math.max(8, fwd)) + nitro * NITRO) * c.power, down = LIFT * v2 / 4; let wheels = 0, slides = 0, gx = 0, gy = 0, gz = 0, off = 0;
  for (let w = 0; w < 4; w++) {
    const px = PX[w], pz = PZ[w], ox = rx * px + ux * HP + bx * pz, oy = ry * px + uy * HP + by * pz, oz = rz * px + uz * HP + bz * pz, X = c.x + ox, Y = c.y + oy, Z = c.z + oz; route.ground(X, Z, c.i, g);
    const un = ux * g.nx + uy * g.ny + uz * g.nz, t = un > .25 ? (Y - g.y) * g.ny / un : 9; let q = REST - (t - RW); c.surf[w] = g.surf; if (w === 0) { c.off = 0; } if (g.surf === 4) off++;
    if (q <= 0) { c.comp[w] += (0 - c.comp[w]) * Math.min(1, dt * 12); c.on[w] = 0; c.load[w] = 0; c.slip[w] *= .9; c.spin[w] += (c.gas * 170 - c.spin[w]) * Math.min(1, dt * (w > 1 ? 2.5 : .3)); continue; }
    const cx = ox - ux * t, cy = oy - uy * t, cz = oz - uz * t, vx = c.vx + c.wy * cz - c.wz * cy, vy = c.vy + c.wz * cx - c.wx * cz, vz = c.vz + c.wx * cy - c.wy * cx, vn = vx * g.nx + vy * g.ny + vz * g.nz;
    let F = KS * q - CS * (vn > 0 ? 1.25 : 1) * vn; if (q > .17) F += (q - .17) * 260000 - Math.min(0, vn) * 5200; F = clamp(F, 0, 46000); wheels++; c.comp[w] = Math.min(q, .2); c.on[w] = 1; c.load[w] = F; gx += g.nx; gy += g.ny; gz += g.nz;
    force(g.nx * F, g.ny * F, g.nz * F, cx, cy, cz);
    // the tyre: how fast does it move forward and sideways over the ground?
    const a = w < 2 ? c.angle : 0, ca = Math.cos(a), sa = Math.sin(a); let hx = -bx * ca + rx * sa, hy = -by * ca + ry * sa, hz = -bz * ca + rz * sa; const hn = hx * g.nx + hy * g.ny + hz * g.nz; hx -= g.nx * hn; hy -= g.ny * hn; hz -= g.nz * hn; const hl = 1 / Math.hypot(hx, hy, hz); hx *= hl; hy *= hl; hz *= hl; const sx = hy * g.nz - hz * g.ny, sy = hz * g.nx - hx * g.nz, sz = hx * g.ny - hy * g.nx;
    const vf = vx * hx + vy * hy + vz * hz, vs = vx * sx + vy * sy + vz * sz, N = Math.max(0, F + down), loose = w > 1 ? 1 - .26 * c.drift : 1, mu = GRIP * c.grip * SURF[g.surf] * loose, s = vs / (.098 * Math.abs(vf) + .85), as = Math.abs(s), curve = as < 1 ? s * (1.5 - .5 * s * s) : Math.sign(s) * (1 - Math.min(.2, (as - 1) * .09)), lim = mu * N; let Fs = -lim * curve;
    let Ff = push * (w > 1 ? .31 : .19); if (c.brake > 0) Ff -= Math.sign(vf) * Math.min(BRAKE * c.brake * (w > 1 ? .2 : .3), Math.abs(vf) * M / 4 / dt * .4); if (c.gas < .05 && c.brake < .05) Ff -= v < 1.5 && c.gas > -.05 ? clamp(vf * M / 4 / dt * .4, -BRAKE * .2, BRAKE * .2) : clamp(vf * 60, -420, 420); // rolls out, then stands still, on a slope too
    const room = Math.sqrt(Math.max(0, lim * lim - Fs * Fs * .86)), wild = Math.abs(Ff) > room; if (wild) Ff = Math.sign(Ff) * room; c.slip[w] = Math.max(as > 1.05 ? Math.min(1, (as - 1) * .6) : 0, wild && Math.abs(vf) < 22 ? .5 : 0) * Math.min(1, v / 7); slides += c.slip[w]; c.spin[w] = vf / RW + (wild && c.gas > .5 && w > 1 ? 14 : 0) - (c.drift > .3 && c.brake > .2 && w > 1 ? vf / RW * .75 : 0);
    const lift = COM * .66, Hx = cx + ux * lift, Hy = cy + uy * lift, Hz = cz + uz * lift; force(hx * Ff + sx * Fs, hy * Ff + sy * Fs, hz * Ff + sz * Fs, Hx, Hy, Hz); // a little above the ground: the car leans, but does not tip over
  }
  if (wheels) { // help for the hands: the nose goes where the wheels point, and a slide does not become a spin
    const l = 1 / Math.hypot(gx, gy, gz); gx *= l; gy *= l; gz *= l; const yaw = c.wx * gx + c.wy * gy + c.wz * gz, turn = -clamp(fwd * Math.tan(c.angle) / BASE, -GRIP * G * 1.1 / Math.max(6, v), GRIP * G * 1.1 / Math.max(6, v)); let T = (turn - yaw) * IY * (2.6 - 1.5 * c.drift) * wheels / 4; const over = Math.abs(c.beta) - (c.drift > .2 ? .66 : .30); if (over > 0) T += -Math.sign(c.beta) * over * IY * 16 * Math.min(1, v / 12) * wheels / 4; tx += gx * T; ty += gy * T; tz += gz * T;
    if (c.drift > .2 && v > 9) { const want = -clamp(c.steer * 1.15, -1, 1) * .50 * Math.min(1, c.drift * 1.5), path = (c.ax * rx + (c.ay) * ry + c.az * rz) / v, T2 = IY * (17 * (want - c.beta) - 5.5 * (yaw + path)) * Math.min(1, c.drift * 1.6); tx += gx * T2; ty += gy * T2; tz += gz * T2; } /* a slide with a chosen angle */ const damp = 420 * wheels / 4; tx -= c.wx * damp; tz -= c.wz * damp; }
  if (wheels < 2) { const e = 5200 * (1 - wheels / 2), up = route.ground(c.x, c.z, c.i, g), ax = uy * up.nz - uz * up.ny, ay = uz * up.nx - ux * up.nz, az = ux * up.ny - uy * up.nx; tx += ax * e - c.wx * 900; ty += ay * e - c.wy * 500; tz += az * e - c.wz * 900; } // in the air it turns its wheels to the ground
  c.air = wheels ? 0 : c.air + dt; c.sliding += ((slides > .5 ? Math.min(1, slides / 2) : 0) - c.sliding) * Math.min(1, dt * 12); c.off = off / 4;
  const ix = 1 / M; c.ax += (fx * ix - c.ax) * .2; c.ay += (fy * ix - c.ay) * .2; c.az += (fz * ix - c.az) * .2; c.vx += fx * ix * dt; c.vy += fy * ix * dt; c.vz += fz * ix * dt;
  const a = rx * tx + ry * ty + rz * tz, b = ux * tx + uy * ty + uz * tz, d = bx * tx + by * ty + bz * tz, p = rx * c.wx + ry * c.wy + rz * c.wz, q = ux * c.wx + uy * c.wy + uz * c.wz, r = bx * c.wx + by * c.wy + bz * c.wz, dp = (a - q * r * (IZ - IY)) / IX * dt, dq = (b - r * p * (IX - IZ)) / IY * dt, dr = (d - p * q * (IY - IX)) / IZ * dt;
  c.wx += rx * dp + ux * dq + bx * dr; c.wy += ry * dp + uy * dq + by * dr; c.wz += rz * dp + uz * dq + bz * dr;
  c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const h = dt / 2, { qx, qy, qz, qw } = c; c.qx += h * (c.wx * qw + c.wy * qz - c.wz * qy); c.qy += h * (c.wy * qw + c.wz * qx - c.wx * qz); c.qz += h * (c.wz * qw + c.wx * qy - c.wy * qx); c.qw += h * (-c.wx * qx - c.wy * qy - c.wz * qz); const ql = 1 / Math.hypot(c.qx, c.qy, c.qz, c.qw); c.qx *= ql; c.qy *= ql; c.qz *= ql; c.qw *= ql;
  route.locate(c.x, c.z, c.i, g); c.i = g.i; c.lat = g.lat; c.h = g.h; if (nitro) c.tank = Math.max(0, c.tank - 30 * dt);
}

/** A push at one point of the car. */
export function shove(c, jx, jy, jz, ox, oy, oz) { const R = c.R; c.vx += jx / M; c.vy += jy / M; c.vz += jz / M; const tx = oy * jz - oz * jy, ty = oz * jx - ox * jz, tz = ox * jy - oy * jx, a = (R[0] * tx + R[3] * ty + R[6] * tz) / IX, b = (R[1] * tx + R[4] * ty + R[7] * tz) / IY, d = (R[2] * tx + R[5] * ty + R[8] * tz) / IZ; c.wx += R[0] * a + R[1] * b + R[2] * d; c.wy += R[3] * a + R[4] * b + R[5] * d; c.wz += R[6] * a + R[7] * b + R[8] * d; }

const BODY = [[-.9, -.26, -2.2], [.9, -.26, -2.2], [-.9, -.26, 2.15], [.9, -.26, 2.15], [-.66, .74, -.5], [.66, .74, -.5], [-.66, .74, .9], [.66, .74, .9]];
/** Floor and roof on the ground: after a jump, or upside down. Returns how hard it was. */
export function scrape(c, route) {
  const R = c.R; let hard = 0; for (const [a, b, d] of BODY) { const ox = R[0] * a + R[1] * b + R[2] * d, oy = R[3] * a + R[4] * b + R[5] * d, oz = R[6] * a + R[7] * b + R[8] * d; if (c.y + oy > c.y + 2) continue; route.ground(c.x + ox, c.z + oz, c.i, g); const deep = (g.y - c.y - oy) * g.ny; if (deep <= 0) continue;
    const vx = c.vx + c.wy * oz - c.wz * oy, vy = c.vy + c.wz * ox - c.wx * oz, vz = c.vz + c.wx * oy - c.wy * ox, vn = vx * g.nx + vy * g.ny + vz * g.nz; c.x += g.nx * deep * .3; c.y += g.ny * deep * .3; c.z += g.nz * deep * .3; if (vn < 0) { const j = -vn * M * .34, tx = vx - vn * g.nx, ty = vy - vn * g.ny, tz = vz - vn * g.nz, tl = Math.hypot(tx, ty, tz) || 1, f = Math.min(j * .3, tl * M * .1); shove(c, g.nx * j - tx / tl * f, g.ny * j - ty / tl * f, g.nz * j - tz / tl * f, ox, oy, oz); hard = Math.max(hard, -vn); } } return hard;
}
const EDGE = [[-1.0, -2.2], [1.0, -2.2], [-1.0, 2.15], [1.0, 2.15]], w2 = { i: 0, lat: 0, h: 0 };
/** The barriers on both sides. Returns how hard it was, and leaves the place in c.touch. */
export function barrier(c, route) {
  const R = c.R; let hard = 0; for (const [a, d] of EDGE) { const ox = R[0] * a + R[2] * d, oz = R[6] * a + R[8] * d; route.locate(c.x + ox, c.z + oz, c.i, w2); const right = w2.lat > 0, edge = route.get(right ? route.WR : route.WL, w2.i), deep = Math.abs(w2.lat) - edge; if (deep <= 0) continue;
    const s = right ? -1 : 1, nx = Math.cos(w2.h) * s, nz = Math.sin(w2.h) * s, oy = -.1, vx = c.vx + c.wy * oz - c.wz * oy, vz = c.vz + c.wx * oy - c.wy * ox, vn = vx * nx + vz * nz; c.x += nx * deep * .7; c.z += nz * deep * .7; if (vn >= 0) continue;
    const arm = ox * nz - oz * nx, j = -vn * 1.22 / (1 / M + arm * arm / (IY * 2.2)), tx = -nz, tz = nx, vt = vx * tx + vz * tz, f = clamp(-vt * M * .2, -j * .16, j * .16); shove(c, nx * j + tx * f, 0, nz * j + tz * f, ox * .62, 0, oz * .62); hard = Math.max(hard, -vn); c.touch = { x: c.x + ox, y: c.y + .1, z: c.z + oz, side: right ? 1 : -1, along: vt }; } return hard;
}
const BALLS = [-1.45, 0, 1.4], BR = .98;
/** Two cars that touch. Returns how hard it was. */
export function bump(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; if (dx * dx + dz * dz > 30 || Math.abs(dy) > 1.3) return 0; let hard = 0;
  for (const p of BALLS) for (const q of BALLS) { const ax = a.R[2] * p, az = a.R[8] * p, bx = b.R[2] * q, bz = b.R[8] * q; let nx = dx + bx - ax, nz = dz + bz - az; const d = Math.hypot(nx, nz) || .01, deep = 2 * BR - d; if (deep <= 0) continue; nx /= d; nz /= d; a.x -= nx * deep * .26; a.z -= nz * deep * .26; b.x += nx * deep * .26; b.z += nz * deep * .26;
    const aox = ax + nx * BR, aoz = az + nz * BR, box = bx - nx * BR, boz = bz - nz * BR, vx = b.vx + b.wy * boz - a.vx - a.wy * aoz, vz = b.vz - b.wy * box - a.vz + a.wy * aox, vn = vx * nx + vz * nz; if (vn >= 0) continue; const ka = aox * nz - aoz * nx, kb = box * nz - boz * nx, j = -vn * 1.25 / (2 / M + (ka * ka + kb * kb) / (IY * 3)); shove(a, -nx * j, 0, -nz * j, aox * .5, 0, aoz * .5); shove(b, nx * j, 0, nz * j, box * .5, 0, boz * .5); if (-vn > hard) { hard = -vn; a.touch = b.touch = { x: a.x + aox, y: a.y + .1, z: a.z + aoz, side: 0, along: 0 }; } } return hard;
}
