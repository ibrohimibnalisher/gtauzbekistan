import { sideHit, type Side } from '../bump';
import type { CarSpec } from './specs';

/**
 * Planar car dynamics. x = east, z = south, yaw = 0 faces east and grows clockwise
 * (seen from above). `u` is forward speed, `v` sideways speed to the right, `r` yaw rate.
 */
export interface Controls { throttle: number; brake: number; steer: number; handbrake: boolean; nitro: boolean }
export const G = 9.81;
const STEP = 1 / 240;
const RHO = 1.2;
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

export class CarBody {
  x = 0; z = 0; /** The height of the roadway under it: 0 on the ground, more on a bridge. */ y = 0; /** How steeply that roadway goes up ahead. */ tilt = 0; yaw = 0; u = 0; v = 0; r = 0;
  steer = 0; rpm = 900; gear = 1; shiftTimer = 0;
  nitro = 1; nitroOn = false;
  /** 0..1, how much the tyres slide; drives screech and marks. */
  slip = 0;
  /** Longitudinal and lateral acceleration, smoothed, for body roll and pitch. */
  ax = 0; ay = 0;
  odometer = 0;
  /** What the slope of the ground does to the speed, in m/s²: below zero uphill. */
  slope = 0;
  private acc = 0;
  private a: number; private b: number; private inertia: number;
  constructor(public spec: CarSpec) {
    this.a = spec.wheelbase * 0.47; this.b = spec.wheelbase * 0.53;
    this.inertia = spec.mass * (spec.length ** 2 + spec.width ** 2) / 12;
  }
  /** Time not simulated yet; the picture runs ahead by this much, so motion stays even. */
  get pending() { return this.acc; }
  get kmh() { return Math.abs(this.u) * 3.6; }
  get reversing() { return this.gear < 0; }
  /** How far the front wheels turn at this speed with the wheel fully over, in radians. */
  get lock() { return Math.min(0.6, 0.05 + (this.spec.wheelbase * this.spec.grip * 9.6) / Math.max(9, this.u * this.u)); }
  place(x: number, z: number, yaw: number) { Object.assign(this, { x, z, y: 0, tilt: 0, yaw, u: 0, v: 0, r: 0, steer: 0, gear: 1, rpm: 900, ax: 0, ay: 0, slip: 0, slope: 0 }); }

  /** Engine torque in N·m at full throttle: a curve through peak torque and peak power. */
  torque(rpm: number) {
    const s = this.spec, wPeak = s.redline * 0.93;
    const tPow = (s.powerHp * 745.7) / (wPeak * Math.PI / 30);
    if (rpm > s.redline) return 0;
    if (rpm < s.peakTorqueRpm) { const k = rpm / s.peakTorqueRpm; return s.peakTorque * (0.62 + 0.38 * Math.sin(k * Math.PI / 2)); }
    const k = (rpm - s.peakTorqueRpm) / (wPeak - s.peakTorqueRpm);
    const t = s.peakTorque + (tPow - s.peakTorque) * Math.min(1.25, k * k * 0.6 + k * 0.4);
    // Past the peak the curve must not promise more power than the car is sold with.
    return Math.min(t, (s.powerHp * 745.7) / (rpm * Math.PI / 30));
  }
  private ratio(g = this.gear) { return (g < 0 ? this.spec.gears[0] * 0.95 : this.spec.gears[g - 1]) * this.spec.final; }

  /** `power` is the share of the engine's force that is left, 0..1. */
  update(dt: number, c: Controls, roadGrip = 1, power = 1) {
    this.acc = Math.min(this.acc + dt, 0.1);
    while (this.acc >= STEP) { this.acc -= STEP; this.step(STEP, c, roadGrip, power); }
  }

  private step(dt: number, c: Controls, roadGrip: number, power: number) {
    const s = this.spec, L = s.wheelbase, speed = Math.abs(this.u);
    // Brake pedal doubles as reverse once the car has stopped.
    let throttle = c.throttle, brake = c.brake;
    if (this.gear > 0 && c.brake > 0 && this.u < 0.4 && !c.throttle) { this.gear = -1; }
    else if (this.gear < 0 && c.throttle > 0 && this.u > -0.4) { this.gear = 1; }
    if (this.gear < 0) { throttle = c.brake; brake = c.throttle; }

    // The wheel turns less at speed, so the keyboard stays usable.
    const target = c.steer * this.lock;
    const rate = (Math.sign(target) === Math.sign(this.steer) && Math.abs(target) > Math.abs(this.steer) ? 1.5 : 3.2) / (1 + speed * 0.02);
    this.steer += clamp(target - this.steer, -rate * dt, rate * dt);

    // Gearbox and engine.
    const wheelRpm = (speed / s.wheelRadius) * (30 / Math.PI);
    if (this.shiftTimer > 0) this.shiftTimer -= dt;
    else if (this.gear > 0) {
      const now = wheelRpm * this.ratio();
      const up = s.redline * (0.45 + 0.5 * throttle), down = s.redline * (0.2 + 0.3 * throttle);
      if (now > up && this.gear < s.gears.length) { this.gear++; this.shiftTimer = 0.22; }
      else if (this.gear > 1 && now < down && wheelRpm * this.ratio(this.gear - 1) < s.redline * 0.9) { this.gear--; this.shiftTimer = 0.18; }
    }
    const locked = wheelRpm * this.ratio();
    const slipRpm = 900 + throttle * (s.peakTorqueRpm * 0.55 - 900);
    const rpmT = this.shiftTimer > 0 ? locked * 0.94 : Math.max(locked, slipRpm);
    this.rpm += (Math.min(rpmT, s.redline) - this.rpm) * Math.min(1, dt * 14);

    this.nitroOn = c.nitro && this.nitro > 0 && throttle > 0 && this.gear > 0;
    this.nitro = clamp(this.nitro + (this.nitroOn ? -dt / 4.5 : dt / 40 + this.slip * dt / 9), 0, 1);
    let drive = this.shiftTimer > 0 ? 0 : (throttle * this.torque(Math.max(this.rpm, 900)) * this.ratio() * 0.88) / s.wheelRadius;
    if (locked > s.redline || this.u * 3.6 > s.topSpeed) drive = 0;   // rev and speed limiters
    if (this.nitroOn) drive += s.mass * 3.2;
    drive *= power;
    const engineBrake = throttle < 0.02 && this.shiftTimer <= 0 ? Math.min(speed, 1) * s.mass * 0.35 : 0;
    if (this.gear < 0) drive = speed > 9 ? 0 : -drive;

    // Loads with weight transfer.
    const h = 0.5, mu = s.grip * roadGrip;
    const shift = (s.mass * clamp(this.ax, -9, 9) * h) / L;
    const Nf = Math.max(200, (s.mass * G * this.b) / L - shift), Nr = Math.max(200, (s.mass * G * this.a) / L + shift);
    const dir = this.u >= 0 ? 1 : -1;
    let Fxf = 0, Fxr = 0;
    if (s.drive === 'front') Fxf += drive; else Fxr += drive;
    const brakeForce = brake * s.mass * G * 1.05;
    Fxf -= dir * (brakeForce * 0.64 + (s.drive === 'front' ? engineBrake : 0));
    Fxr -= dir * (brakeForce * 0.36 + (s.drive === 'front' ? 0 : engineBrake));
    if (c.handbrake) Fxr -= dir * Nr * mu * 0.8;
    const capF = mu * Nf, capR = mu * Nr;
    const spin = Math.max(0, Math.abs(Fxf) / capF - 1, Math.abs(Fxr) / capR - 1);
    Fxf = clamp(Fxf, -capF * 0.97, capF * 0.97); Fxr = clamp(Fxr, -capR * 0.97, capR * 0.97);

    // Side forces: peak near 7 degrees, then a gentle fall-off into a slide.
    const uu = Math.max(speed, 0.5);
    const af = Math.atan2(this.v + this.a * this.r, uu) - this.steer * dir, ar = Math.atan2(this.v - this.b * this.r, uu);
    const curve = (al: number) => Math.sin(1.35 * Math.atan(11 * al));
    const latR = Math.sqrt(Math.max(0.04, 1 - (Fxr / capR) ** 2)) * (c.handbrake ? 0.52 : s.drive === 'rear' ? 1.14 : 1.04);   // a driven rear axle has the load of the engine on it
    const latF = Math.sqrt(Math.max(0.12, 1 - (Fxf / capF) ** 2 * 0.8));
    // A car that stands feels no side force, however far its wheels are turned.
    const rolling = Math.min(1, Math.hypot(this.u, this.v) / 0.5), Fyf = -capF * latF * curve(af) * rolling, Fyr = -capR * latR * curve(ar) * rolling;

    const cs = Math.cos(this.steer), sn = Math.sin(this.steer);
    const drag = 0.5 * RHO * s.cda * this.u * speed + Math.sign(this.u) * Math.min(1, speed * 3) * s.mass * G * 0.012;
    const Fx = Fxf * cs - Fyf * sn + Fxr - drag, Fy = Fyf * cs + Fxf * sn + Fyr;
    const axB = Fx / s.mass, ayB = Fy / s.mass;
    const u0 = this.u;
    this.u += (axB + this.slope + this.v * this.r) * dt;
    this.v += (ayB - this.u * this.r) * dt;
    this.r += ((this.a * (Fyf * cs + Fxf * sn) - this.b * Fyr) / this.inertia) * dt;
    this.r *= 1 - 0.35 * dt;

    // Below walking pace tyre slip angles are meaningless: roll like a trolley instead.
    const k = clamp((speed - 1.5) / 2.5, 0, 1);
    if (k < 1) {
      const rk = (this.u * Math.tan(this.steer)) / L, blend = (1 - k) * Math.min(1, dt * 30);
      this.r += (rk - this.r) * blend; this.v += (rk * this.b - this.v) * blend;
    }
    const holding = brake > 0 || c.handbrake || throttle === 0;
    if (holding && ((u0 > 0 && this.u < 0) || (u0 < 0 && this.u > 0) || (Math.abs(this.u) < 0.03 && (Math.abs(this.slope) < 0.2 || brake > 0 || c.handbrake))) && Math.abs(drive) < 1) this.u = 0;

    this.ax += (axB - this.ax) * Math.min(1, dt * 9); this.ay += (ayB - this.ay) * Math.min(1, dt * 9);
    const slide = clamp((Math.max(Math.abs(af), Math.abs(ar)) - 0.13) * 5, 0, 1) * clamp(speed / 6, 0, 1);
    const locking = c.handbrake || brake > 0.95 ? clamp(speed / 14, 0, 1) * 0.55 : 0;
    this.slip += (Math.max(slide, locking, Math.min(0.7, spin) * (speed < 14 ? 1 : 0.2)) - this.slip) * Math.min(1, dt * 12);

    const c0 = Math.cos(this.yaw), s0 = Math.sin(this.yaw);
    this.x += (this.u * c0 - this.v * s0) * dt; this.z += (this.u * s0 + this.v * c0) * dt;
    this.yaw += this.r * dt;
    this.odometer += Math.abs(this.u) * dt;
  }

  /** The side of the car that something pushing along (nx,nz) touches. */
  sideHit(nx: number, nz: number): Side { return sideHit(this.yaw, nx, nz); }
  /** Another car has pushed this one there and changed its speed; the body dips as it does under hard braking. */
  shove(x: number, z: number, vx: number, vz: number, spin: number) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), u = vx * c + vz * s, v = -vx * s + vz * c; this.jerk(u - this.u, v - this.v); Object.assign(this, { x, z, u, v, r: spin });
  }
  private jerk(du: number, dv: number) { this.ax = clamp(this.ax + du * 7, -26, 26); this.ay = clamp(this.ay + dv * 5, -20, 20); }
  worldVelocity(): [number, number] {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    return [this.u * c - this.v * s, this.u * s + this.v * c];
  }
  /**
   * Push the car out along the normal (nx,nz) and exchange momentum at the contact point.
   * Returns the closing speed, for sound and shake. `ovx/ovz` is the other body's velocity.
   */
  collide(px: number, pz: number, nx: number, nz: number, depth: number, ovx = 0, ovz = 0, otherMass = Infinity): number {
    const share = otherMass === Infinity ? 1 : otherMass / (otherMass + this.spec.mass);
    this.x += nx * depth * share; this.z += nz * depth * share;
    const rx = px - this.x, rz = pz - this.z;
    let [vx, vz] = this.worldVelocity();
    const cvx = vx - this.r * rz - ovx, cvz = vz + this.r * rx - ovz;
    const vn = cvx * nx + cvz * nz;
    if (vn >= 0) return 0;
    const im = 1 / this.spec.mass, io = otherMass === Infinity ? 0 : 1 / otherMass;
    const rn = rx * nz - rz * nx;
    const j = (-(1.18) * vn) / (im + io + (rn * rn) / this.inertia);
    const tx = -nz, tz = nx, vt = cvx * tx + cvz * tz, rt = rx * tz - rz * tx;
    const jt = clamp(-vt / (im + io + (rt * rt) / this.inertia), -0.3 * j, 0.3 * j);
    const jx = nx * j + tx * jt, jz = nz * j + tz * jt;
    vx += jx * im; vz += jz * im;
    this.r = clamp(this.r + (rx * jz - rz * jx) / this.inertia, -4, 4);
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    const u = vx * c + vz * s, v = -vx * s + vz * c; this.jerk(u - this.u, v - this.v); this.u = u; this.v = v;
    return -vn;
  }
}
