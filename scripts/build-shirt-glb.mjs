// ROOK shirt model generator (v2).
//   node scripts/build-shirt-glb.mjs          → public/models/rook-shirt.glb      (desktop)
//   node scripts/build-shirt-glb.mjs --lite   → public/models/rook-shirt-lite.glb (phones)
//
// A procedural, physically-shaped dress shirt: draped torso with fold
// displacement, curved shirttail, back yoke and box pleat, placket with turned
// buttons, patch pocket, long and short sleeves with pleated cuffs, four collar
// styles, rolled hems/edges for real cloth thickness, topstitching, the official
// ROOK crown embroidery, a woven neck label, and baked ambient occlusion.
//
// Node names follow `<part>__<material>`. The app shows/hides parts per design
// and re-skins materials per fabric — see src/components/3d-viewer/ShirtModel.tsx.
import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { MeshBVH } from 'three-mesh-bvh'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, quantize } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const LITE = process.argv.includes('--lite')
const Q = LITE ? 0.5 : 1 // resolution factor
const seg = (n) => Math.max(6, Math.round(n * Q))

globalThis.FileReader = class {
  readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend?.() }) }
  readAsDataURL(b) { b.arrayBuffer().then((r) => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend?.() }) }
}

// ── maths helpers ───────────────────────────────────────────
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => a + (b - a) * t
const keys = (pts) => (v) => {
  for (let i = 0; i < pts.length - 1; i++) {
    const [v0, a0] = pts[i], [v1, a1] = pts[i + 1]
    if (v <= v1) { const t = (v - v0) / (v1 - v0); return lerp(a0, a1, t * t * (3 - 2 * t)) }
  }
  return pts[pts.length - 1][1]
}
// 3D value noise + fbm (deterministic)
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const xf = x - xi, yf = y - yi, zf = z - zi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf)
  const c = (a, b, d) => hash(xi + a, yi + b, zi + d)
  const x00 = lerp(c(0, 0, 0), c(1, 0, 0), u), x10 = lerp(c(0, 1, 0), c(1, 1, 0), u)
  const x01 = lerp(c(0, 0, 1), c(1, 0, 1), u), x11 = lerp(c(0, 1, 1), c(1, 1, 1), u)
  return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w) * 2 - 1
}
const fbm = (x, y, z, o = 3) => { let a = 0, f = 1, s = 0.5; for (let i = 0; i < o; i++) { a += s * vnoise(x * f, y * f, z * f); f *= 2.03; s *= 0.5 } return a }

/** Parametric grid → BufferGeometry. f(u,v)→[x,y,z], uv(u,v)→[s,t]. wrapU welds normals across the u seam. */
function surface(f, uv, us, vs, { wrapU = false } = {}) {
  const pos = [], uvs = [], idx = []
  for (let j = 0; j <= vs; j++) for (let i = 0; i <= us; i++) { const u = i / us, v = j / vs; pos.push(...f(u, v)); uvs.push(...uv(u, v)) }
  for (let j = 0; j < vs; j++) for (let i = 0; i < us; i++) { const a = j * (us + 1) + i, b = a + 1, c = a + us + 1, d = c + 1; idx.push(a, c, b, b, c, d) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  if (wrapU) {
    const n = g.attributes.normal
    for (let j = 0; j <= vs; j++) {
      const a = j * (us + 1), b = a + us
      const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b)
      const l = Math.hypot(x, y, z) || 1
      n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l)
    }
  }
  return g
}

/** Make faces point the way `out(p)` says is outside (flips winding + normals if needed). */
function orient(g, out) {
  const pos = g.attributes.position, nor = g.attributes.normal
  let score = 0
  const P = new THREE.Vector3(), N = new THREE.Vector3()
  for (let i = 0; i < pos.count; i += 7) { P.fromBufferAttribute(pos, i); N.fromBufferAttribute(nor, i); score += N.dot(out(P)) }
  if (score >= 0) return g
  const idx = g.index.array
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t }
  g.index.needsUpdate = true
  for (let i = 0; i < nor.count; i++) nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i))
  return g
}
const radial = (p) => new THREE.Vector3(p.x, 0, p.z * 2.5)

/** Tube along points. UV.x = arc length in "dash units" (for stitches) or fabric tiles. */
function tube(points, radius, { closed = false, radial, unit = 0.006 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal')
  const len = curve.getLength()
  const thin = radius < 0.001 // topstitching: lighter geometry
  radial ??= thin ? 3 : 5
  const tubular = Math.max(4, Math.round((len / (thin ? 0.007 : 0.005)) * Q))
  const g = new THREE.TubeGeometry(curve, tubular, radius, radial, closed)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * len) / unit)
  return g
}

const TILE = 0.064 // fabric texture tile in model units (~4.8 cm)

// ── TORSO ───────────────────────────────────────────────────
// Pattern landmarks in model units (1 unit ≈ 80 cm): hem −0.50 at centre front/back
// and −0.41 at the side seams (curved shirttail), waist −0.15, chest 0.05, armpit 0.11,
// shoulder point 0.30, neck 0.335 (front), 0.40 (side) and 0.405 (back).
// Cross-sections are superellipses: flatter across the chest and back, rounder at the sides.
const SE = 2.5
const VS = 0.82 // v where the shoulder slope starts
const Y0 = -0.5, YS = 0.3
const yAtV = (v) => Y0 + (YS - Y0) * (v / VS)
const vAtY = (y) => ((y - Y0) / (YS - Y0)) * VS

/** Monotone cubic (Fritsch–Carlson) through [x, y] pairs — smooth, no overshoot. */
function spline(pts) {
  const n = pts.length, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  const d = [], m = []
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]))
  m[0] = d[0]; m[n - 1] = d[n - 2]
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i] }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0]
    if (x >= xs[n - 1]) return ys[n - 1]
    let i = 0
    while (x > xs[i + 1]) i++
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]
  }
}
// Half-width, front half-depth and back half-depth by height.
const HX = spline([[-0.5, 0.29], [-0.32, 0.281], [-0.15, 0.274], [0.02, 0.284], [0.12, 0.286], [0.22, 0.279], [0.3, 0.27]])
const HZF = spline([[-0.5, 0.152], [-0.15, 0.146], [0.03, 0.16], [0.16, 0.152], [0.3, 0.118]])
const HZB = spline([[-0.5, 0.15], [-0.15, 0.138], [0.05, 0.146], [0.2, 0.146], [0.3, 0.124]])
const NECK = { x: 0.089, zf: 0.083, zb: 0.072, yf: 0.335, ys: 0.4, yb: 0.405 }

const polarR = (c, s, X, Z) => 1 / Math.pow(Math.abs(c / X) ** SE + Math.abs(s / Z) ** SE, 1 / SE)
/** Undisplaced torso point. u: 0..1 around (0 = wearer's left side, 0.25 = centre front), v: 0..1 hem→neck. */
function rawTorso(u, v) {
  const th = u * Math.PI * 2, c = Math.cos(th), s = Math.sin(th)
  let X, Z, y
  if (v <= VS) {
    y = yAtV(v)
    X = HX(y); Z = s > 0 ? HZF(y) : HZB(y)
  } else {
    // Shoulders slope from the shoulder point up to the neck; the chest leans back into the collar.
    const t = (v - VS) / (1 - VS)
    X = lerp(HX(YS), NECK.x, t)
    Z = s > 0 ? lerp(HZF(YS), NECK.zf, t ** 1.35) : lerp(HZB(YS), NECK.zb, t ** 1.15)
    const rise = lerp(s > 0 ? NECK.yf - YS : NECK.yb - YS, NECK.ys - YS, c * c)
    y = YS + rise * t
  }
  y += 0.09 * Math.abs(c) ** 3 * (1 - smooth(0, 0.17, v)) // shirttail: sides rise above the centre
  const r = polarR(c, s, X, Z)
  return new THREE.Vector3(r * c, y, r * s)
}
/** Torso point + outward surface normal (numerical). */
function torsoBase(u, v) {
  const h = 0.0012
  const p = rawTorso(u, v)
  const du = rawTorso(u + h, v).sub(rawTorso(u - h, v))
  const dv = rawTorso(u, Math.min(1, v + h)).sub(rawTorso(u, Math.max(0, v - h)))
  return { p, n: new THREE.Vector3().crossVectors(dv, du).normalize() }
}
const YOKE_V = vAtY(0.2)
/** Cloth fold profile: rounded crests, wide shallow valleys (mean ≈ 0). */
const ridge = (x) => Math.pow(0.5 + 0.5 * Math.cos(x), 2.4) - 0.3
/** 0..1 mask that switches individual folds on and off so they never look evenly spaced. */
const patchy = (a, b, c, lo = -0.15, hi = 0.35) => smooth(lo, hi, fbm(a, b, c, 2))
const gauss = (x, w) => Math.exp(-(x * x) / (w * w))
function torsoDisp(u, v) {
  const th = u * Math.PI * 2, c = Math.cos(th), s = Math.sin(th)
  const y = v <= VS ? yAtV(v) : YS
  const loose = 1 - smooth(vAtY(-0.3), vAtY(0.1), v)
  // broad, low-frequency drape so the panels never look flat
  const drape = fbm(c * 3.2 + 7, s * 3.2, v * 1.3, 3) * (0.007 * loose + 0.0015)
  // long drape folds that fall from the chest and shoulder blades and open up toward the hem
  const wander = fbm(c * 1.6 + 3, s * 1.6, v * 0.7, 2) * 3.2
  const fallMask = smooth(vAtY(0.2), vAtY(-0.42), v)
  const fall = (ridge(th * 5 + wander) * 0.015 + ridge(th * 11 + wander * 1.7 + 2) * 0.005) * fallMask * (0.3 + 0.7 * patchy(c * 2.4 + 11, s * 2.4, v * 1.5, -0.25, 0.3))
  // a few soft diagonal folds sweeping from the chest toward the side hem
  const sweep = ridge(th * 4 * Math.sign(c) + (y + 0.5) * 9 + wander) * 0.006 * gauss(y + 0.12, 0.2) * smooth(0.25, 0.75, Math.abs(c)) * patchy(c * 3 + 7, s * 3, y * 4)
  // horizontal bunching at the waist, strongest at the side seams
  const sideW = smooth(0.62, 0.97, Math.abs(c))
  const bunch = ridge(y * 95 + s * 14 + fbm(c * 3, s * 3, v * 2, 2) * 3) * 0.0058 * sideW * gauss(y + 0.17, 0.12) * patchy(c * 5 + 2, s * 5, y * 9)
  // drag lines fanning from the armpits across the chest and back
  const ax = 1 - Math.abs(c)
  const drag = ridge((y - 0.11) * 42 + ax * 26 + (s > 0 ? 0 : 1.4) + wander * 0.5) * 0.0052 * smooth(0.35, 0.9, Math.abs(c)) * gauss(y - 0.04, 0.1) * patchy(c * 4, s * 4 + 5, y * 6, -0.25, 0.25)
  // back: folds fanning down from the box pleat under the yoke
  const back = s < 0 ? ridge((th - Math.PI * 1.5) * 26 * (1 + (YOKE_V - v) * 2.5)) * 0.0022 * smooth(YOKE_V - 0.04, YOKE_V - 0.12, v) * (1 - smooth(YOKE_V - 0.4, YOKE_V - 0.55, v)) * gauss(th - Math.PI * 1.5, 0.55) : 0
  // a slightly wavy, flared hem
  const hem = Math.sin(th * 11 + fbm(c * 2, s * 2, 0.5, 2) * 3) * 0.0034 * (1 - smooth(0, 0.07, v))
  const ripple = fbm(c * 11, s * 11, v * 6 + 3, 2) * 0.0009
  const pleat = -0.0038 * Math.exp(-Math.pow((th - Math.PI * 1.5) / 0.035, 2)) * smooth(YOKE_V - 0.3, YOKE_V - 0.14, v) * (1 - smooth(YOKE_V - 0.012, YOKE_V, v))
  const seam = 0.0012 * (Math.exp(-Math.pow(th / 0.02, 2)) + Math.exp(-Math.pow((th - Math.PI) / 0.02, 2)) + Math.exp(-Math.pow((th - Math.PI * 2) / 0.02, 2))) * (1 - smooth(VS - 0.2, VS - 0.18, v))
  // the back blouses slightly above the hem
  const blouse = s < 0 ? 0.004 * Math.exp(-Math.pow((v - vAtY(-0.3)) / 0.08, 2)) * s * s : 0
  return drape + fall + sweep + bunch + drag + back + hem + ripple + pleat + seam + blouse
}
function torsoPoint(u, v, off = 0) {
  const b = torsoBase(u, v)
  return b.p.addScaledVector(b.n, torsoDisp(u, v) + off)
}
const CIRC = Math.round((2 * Math.PI * 0.24) / TILE)
const torso = orient(surface((u, v) => torsoPoint(u, v).toArray(), (u, v) => [u * CIRC, (yAtV(Math.min(v, VS)) + 0.5 + Math.max(0, v - VS) * 0.6) / TILE], seg(256), seg(190), { wrapU: true }), radial)
function torsoFrame(u, v, off = 0) {
  const p = torsoPoint(u, v, off)
  const du = torsoPoint(u + 0.001, v).sub(torsoPoint(u - 0.001, v))
  const dv = torsoPoint(u, Math.min(1, v + 0.001)).sub(torsoPoint(u, Math.max(0, v - 0.001)))
  const n = new THREE.Vector3().crossVectors(dv, du).normalize()
  return { p, n }
}
/** u on the front half where the torso is at horizontal position x (wearer's left is +x). */
function uAtX(x, v) {
  let lo = 0, hi = 0.5
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (rawTorso(m, v).x > x) lo = m; else hi = m }
  return (lo + hi) / 2
}
const tline = (u0, u1, v0, v1, off, n = 80) => Array.from({ length: n + 1 }, (_, i) => torsoPoint(lerp(u0, u1, i / n), lerp(v0, v1, i / n), off))

const hemPts = Array.from({ length: seg(200) }, (_, i) => torsoPoint(i / seg(200), 0.002, -0.0005))
const hemRoll = tube(hemPts, 0.0034, { closed: true, unit: TILE })
const hemStitch = tube(Array.from({ length: 200 }, (_, i) => torsoPoint(i / 200, 0.016, 0.0011)), 0.0007, { closed: true })
const yokeStitch = mergeGeometries([tube(tline(0.56, 0.94, YOKE_V, YOKE_V, 0.0012), 0.0007), tube(tline(0.56, 0.94, YOKE_V - 0.008, YOKE_V - 0.008, 0.0012), 0.0007)])
const ARMPIT_V = vAtY(0.11)
const sideStitch = mergeGeometries([tube(tline(0.0, 0.0, 0.03, ARMPIT_V, 0.0014), 0.0007), tube(tline(0.5, 0.5, 0.03, ARMPIT_V, 0.0014), 0.0007)])
// shoulder seams run along the top of the shoulder, slightly forward
const shoulderStitch = mergeGeometries([0.012, 0.488].map((u) => tube(tline(u, u, VS + 0.004, 0.992, 0.0012, 30), 0.0007)))

// ── PLACKET ─────────────────────────────────────────────────
const PU = 0.25, PW = 0.021
const PLACKET_TOP = 0.975
const placket = orient(surface((u, v) => torsoPoint(lerp(PU - PW, PU + PW, u), lerp(0.006, PLACKET_TOP, v), 0.0032).toArray(), (u, v) => [u * 0.6, v * 14], 8, seg(150)), radial)
const placketEdges = mergeGeometries([tube(tline(PU - PW, PU - PW, 0.006, PLACKET_TOP, 0.0016, 150), 0.0019, { unit: TILE }), tube(tline(PU + PW, PU + PW, 0.006, PLACKET_TOP, 0.0016, 150), 0.0019, { unit: TILE })])
const placketStitch = mergeGeometries([tube(tline(PU - PW * 0.82, PU - PW * 0.82, 0.012, PLACKET_TOP - 0.004, 0.0042, 150), 0.0006), tube(tline(PU + PW * 0.82, PU + PW * 0.82, 0.012, PLACKET_TOP - 0.004, 0.0042, 150), 0.0006)])

// ── BUTTONS (turned, with four holes and thread) ────────────
const profile = [[0, 0.0007], [0.0055, 0.0007], [0.0078, 0.0014], [0.0086, 0.0026], [0.0079, 0.0036], [0.006, 0.0033], [0.0032, 0.0023], [0, 0.0021]].map(([r, y]) => new THREE.Vector2(r, y))
function buttonAt(frame, scale = 1) {
  const g = new THREE.LatheGeometry(profile, seg(24))
  g.rotateX(Math.PI / 2)
  g.scale(scale, scale, scale)
  const thread = mergeGeometries([new THREE.BoxGeometry(0.0062, 0.0008, 0.0008), new THREE.BoxGeometry(0.0008, 0.0062, 0.0008)].map((t) => { t.translate(0, 0, 0.0026); t.scale(scale, scale, scale); return t }))
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), frame.n)
  const m = new THREE.Matrix4().compose(frame.p, q, new THREE.Vector3(1, 1, 1))
  g.applyMatrix4(m); thread.applyMatrix4(m)
  return { g, thread }
}
const placketButtons = [0.295, 0.185, 0.075, -0.035, -0.145, -0.255, -0.365].map((y) => { const f = torsoFrame(PU, vAtY(y)); f.p.addScaledVector(f.n, 0.0045); return buttonAt(f) })

// ── POCKET (wearer's left chest) ────────────────────────────
const PKV = { v0: vAtY(0.0), v1: vAtY(0.14) }
const PK = { u0: uAtX(0.188, (PKV.v0 + PKV.v1) / 2), u1: uAtX(0.068, (PKV.v0 + PKV.v1) / 2), ...PKV }
const pocket = surface((a, b) => {
  const chamfer = (1 - smooth(0, 0.14, b)) * 0.012 * (Math.abs(a - 0.5) * 2) ** 3
  const u = lerp(PK.u0 + chamfer, PK.u1 - chamfer, a)
  const v = lerp(PK.v0 + (Math.abs(a - 0.5) * 2) ** 2 * 0.006, PK.v1, b)
  const puff = 0.0024 * Math.sin(Math.PI * a) * Math.sin(Math.PI * b)
  return torsoPoint(u, v, 0.0032 + puff).toArray()
}, (a, b) => [a * 2.1, b * 2.4], seg(24), seg(28))
orient(pocket, radial)
const pocketOutline = (inset, off) => {
  const pts = []
  const U = (a) => lerp(PK.u0 + inset, PK.u1 - inset, a)
  for (let i = 0; i <= 20; i++) pts.push(torsoPoint(PK.u0 + inset, lerp(PK.v1 - inset * 0.4, PK.v0 + 0.012 + inset * 0.8, i / 20), off))
  for (let i = 1; i < 20; i++) { const a = i / 20; pts.push(torsoPoint(U(a), PK.v0 + inset * 0.8 + (Math.abs(a - 0.5) * 2) ** 2 * 0.006, off)) }
  for (let i = 0; i <= 20; i++) pts.push(torsoPoint(PK.u1 - inset, lerp(PK.v0 + 0.012 + inset * 0.8, PK.v1 - inset * 0.4, i / 20), off))
  return pts
}
const pocketEdge = mergeGeometries([tube(pocketOutline(0, 0.0034), 0.0017, { unit: TILE }), tube(tline(PK.u0, PK.u1, PK.v1, PK.v1, 0.0036, 30), 0.0021, { unit: TILE })])
const pocketStitch = mergeGeometries([tube(pocketOutline(0.0055, 0.0056), 0.0006), tube(tline(PK.u0 + 0.002, PK.u1 - 0.002, PK.v1 - 0.022, PK.v1 - 0.022, 0.0058, 30), 0.0006)])

// ── SLEEVES ─────────────────────────────────────────────────
// Each sleeve is lofted from the armhole (an oval on the torso between the armpit and
// the shoulder point) into a tapered tube, which gives a real sleeve cap and a soft
// underarm. Points that would sink into the body are laid against its side instead.
const ARM = { y: 0.205, ry: 0.095, span: 0.29 }
function sleeveFrame(side, kind = 'long') {
  const alpha = kind === 'short' ? 0.56 : 0.43
  const dir = new THREE.Vector3(side * Math.sin(alpha), -Math.cos(alpha), 0.06).normalize()
  const shoulder = new THREE.Vector3(side * 0.262, ARM.y + 0.01, 0.004)
  const s1 = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1)).normalize()
  const s2 = new THREE.Vector3().crossVectors(s1, dir).normalize()
  return { shoulder, dir, s1, s2, side }
}
/** Point on the armhole matching tube angle psi (so the loft doesn't twist). */
function armholePoint(f, psi, off = 0.003) {
  const w = f.s1.clone().multiplyScalar(Math.cos(psi)).addScaledVector(f.s2, Math.sin(psi))
  const l = Math.hypot(w.y, w.z) || 1
  const ay = w.y / l, az = w.z / l
  const th = (f.side > 0 ? 0 : Math.PI) + ARM.span * az * f.side
  return torsoPoint(th / (Math.PI * 2), vAtY(ARM.y + ARM.ry * ay * (ay > 0 ? 1 : 1.0)), off)
}
/** Keep a point at least `gap` outside the torso's side (below the shoulder). */
function outsideBody(p, side, gap = 0.004) {
  if (p.y > YS - 0.01 || p.y < Y0) return p
  const v = vAtY(p.y)
  const X = HX(p.y), Z = p.z > 0 ? HZF(p.y) : HZB(p.y)
  const k = Math.abs(p.z / Z)
  if (k >= 1) return p
  const xs = X * Math.pow(1 - k ** SE, 1 / SE) + gap + Math.max(0, torsoDisp(side > 0 ? 0 : 0.5, v))
  if (side * p.x < xs) p.x = side * xs
  return p
}
function sleeve(side, kind) {
  const f = sleeveFrame(side, kind)
  const { shoulder, dir, s1, s2 } = f
  const long = kind === 'long'
  const L = long ? 0.66 : 0.25
  const R = long
    ? keys([[0, 0.094], [0.16, 0.085], [0.45, 0.073], [0.75, 0.065], [0.9, 0.062], [0.965, 0.059], [1, 0.05]])
    : keys([[0, 0.094], [0.45, 0.09], [1, 0.088]])
  const pt = (u, v, off = 0) => {
    const psi = u * Math.PI * 2
    let r = R(v) + off
    r += fbm(Math.cos(psi) * 2.5 + side * 5, Math.sin(psi) * 2.5, v * 2.2, 3) * 0.0034 * smooth(0.14, 0.3, v)
    const d = v * L // distance down the sleeve
    const noise = fbm(Math.cos(psi) * 1.8 + side * 3, Math.sin(psi) * 1.8, v * 3, 2)
    if (long) {
      // compression folds in the crook of the elbow (inner-front side), slanting around the arm
      const crook = Math.max(0, Math.cos(psi - 0.9)) ** 1.5
      r += ridge(d * 160 + Math.cos(psi) * 3.2 + noise * 3) * 0.0068 * gauss(v - 0.5, 0.09) * (0.15 + 0.85 * crook) * (0.3 + 0.7 * patchy(Math.cos(psi) * 2, Math.sin(psi) * 2, v * 9 + side))
      // long spiral drape folds down the forearm
      r += ridge(psi * 2 + v * 9 + side + noise) * 0.003 * smooth(0.2, 0.36, v) * (1 - smooth(0.78, 0.88, v))
      // stacked gathers where the sleeve is pleated into the cuff
      r += ridge(d * 190 + Math.sin(psi * 2) * 2.4 + noise * 2.5) * 0.0058 * smooth(0.82, 0.91, v) * (1 - smooth(0.965, 0.995, v)) * (0.35 + 0.65 * patchy(Math.cos(psi) * 2 + 4, Math.sin(psi) * 2, v * 12 + side))
      r += Math.max(0, Math.sin(psi * 3 - side)) * 0.004 * smooth(0.88, 0.96, v) * (1 - smooth(0.975, 1, v))
    } else {
      // short sleeves: a couple of soft folds falling to the hem
      r += ridge(psi * 3 + side * 2 + noise * 2) * 0.0035 * smooth(0.1, 0.5, v)
    }
    // drag folds from the armpit across the upper sleeve
    r += ridge(d * 120 - psi * 1.5 * side + noise) * 0.0034 * Math.max(0, Math.cos(psi)) ** 1.5 * smooth(0.05, 0.1, d) * (1 - smooth(0.16, 0.3, d))
    const bend = 0.03 * Math.sin(v * Math.PI) * (long ? 1 : 0.3)
    const tubeP = shoulder.clone().addScaledVector(dir, v * L).addScaledVector(s2, bend)
      .addScaledVector(s1, Math.cos(psi) * r).addScaledVector(s2, Math.sin(psi) * r * 0.93)
    const w = 1 - smooth(0, 0.12, v * L)
    const p = w > 0 ? tubeP.lerp(armholePoint(f, psi, 0.0035 + off), w) : tubeP
    return outsideBody(p, side, 0.004 + off)
  }
  const C = Math.round((2 * Math.PI * 0.075) / TILE)
  const axisOut = (p) => { const a = p.clone().sub(shoulder); const along = dir.clone().multiplyScalar(a.dot(dir)); return a.sub(along) }
  const g = orient(surface((u, v) => pt(u, v).toArray(), (u, v) => [u * C, (v * L) / TILE], seg(96), seg(long ? 150 : 56), { wrapU: true }), axisOut)
  const parts = { body: g }
  const ring = (v, off, n = 48) => Array.from({ length: n }, (_, i) => pt(i / n, v, off))
  if (long) {
    const cr = 0.052
    const cuffPt = (u, t, off = 0) => {
      const th = u * Math.PI * 2
      const p = shoulder.clone().addScaledVector(dir, L * (0.99 + t * 0.12))
      return p.addScaledVector(s1, Math.cos(th) * (cr + off)).addScaledVector(s2, Math.sin(th) * (cr + off) * 0.9)
    }
    const cuffOuter = orient(surface((u, t) => cuffPt(u, t).toArray(), (u, t) => [u * 6, t * 1.6], seg(72), 8, { wrapU: true }), axisOut)
    const cuffInner = orient(surface((u, t) => cuffPt(1 - u, t, -0.003).toArray(), (u, t) => [u * 6, t * 1.6], seg(72), 4, { wrapU: true }), (p) => axisOut(p).negate())
    const rim = (t) => Array.from({ length: 64 }, (_, i) => cuffPt(i / 64, t, -0.0015))
    parts.cuff = mergeGeometries([cuffOuter, cuffInner, tube(rim(1), 0.0019, { closed: true, unit: TILE }), tube(rim(0), 0.0017, { closed: true, unit: TILE })])
    parts.stitch = mergeGeometries([tube(Array.from({ length: 64 }, (_, i) => cuffPt(i / 64, 0.12, 0.0009)), 0.0006, { closed: true }), tube(Array.from({ length: 64 }, (_, i) => cuffPt(i / 64, 0.88, 0.0009)), 0.0006, { closed: true })])
    // button on the outer side of the cuff
    const bu = side > 0 ? 0.5 : 0.0
    const bp = cuffPt(bu + 0.08 * side, 0.5, 0.0035)
    const bn = bp.clone().sub(shoulder.clone().addScaledVector(dir, L * 1.05)).normalize()
    parts.button = buttonAt({ p: bp, n: bn }, 0.9)
    parts.cuffR = cr
    parts.L = L
  } else {
    parts.cuff = mergeGeometries([tube(ring(1, -0.0005), 0.0028, { closed: true, unit: TILE }), tube(ring(0.985, -0.0012), 0.0022, { closed: true, unit: TILE })])
    parts.stitch = tube(ring(0.9, 0.0012), 0.0006, { closed: true })
  }
  return parts
}
const SL = { long: [sleeve(1, 'long'), sleeve(-1, 'long')], short: [sleeve(1, 'short'), sleeve(-1, 'short')] }
const armStitch = mergeGeometries([1, -1].map((side) => {
  const f = sleeveFrame(side)
  return tube(Array.from({ length: 72 }, (_, i) => armholePoint(f, (i / 72) * Math.PI * 2, 0.0062)), 0.0007, { closed: true })
}))

// ── COLLARS ─────────────────────────────────────────────────
const neckPt = (th) => rawTorso(th / (Math.PI * 2), 1)
const horiz = (p) => new THREE.Vector3(p.x, 0, p.z).normalize()
/** Collar band that sits on the neckline (lower in front, higher at the back). */
function stand(h, gap, { lean = 0.004, round = 0 } = {}) {
  const thOf = (u) => Math.PI / 2 + gap + u * (Math.PI * 2 - 2 * gap)
  const top = (th) => {
    const front = Math.max(0, Math.sin(th)) ** 10
    return h * (1 - round * front)
  }
  const pt = (u, v, off = 0) => {
    const th = thOf(u)
    const b = neckPt(th)
    return b.addScaledVector(horiz(b), 0.0025 + off - lean * v).setY(b.y - 0.004 + v * top(th))
  }
  const outer = orient(surface((u, v) => pt(u, v).toArray(), (u, v) => [u * 9, v * 1.2], seg(100), 6), (p) => new THREE.Vector3(p.x, 0, p.z))
  const inner = orient(surface((u, v) => pt(1 - u, v, -0.0028).toArray(), (u, v) => [u * 9, v * 1.2], seg(100), 3), (p) => new THREE.Vector3(-p.x, 0, -p.z))
  const topEdge = tube(Array.from({ length: 90 }, (_, i) => pt(i / 89, 1, -0.0014)), 0.0016, { unit: TILE })
  const ends = mergeGeometries([0, 1].map((u) => tube(Array.from({ length: 10 }, (_, i) => pt(u, i / 9, -0.0014)), 0.0016, { unit: TILE })))
  const stitch = tube(Array.from({ length: 90 }, (_, i) => pt(i / 89, 0.8, 0.0009)), 0.0006)
  // the band buttons at the front, on the wearer's right end
  const bp = pt(0.004, 0.5, 0.0032)
  const button = buttonAt({ p: bp, n: horiz(bp) }, 0.72)
  return { fabric: mergeGeometries([outer, inner, topEdge, ends]), stitch, button, h, lean, thOf }
}
const collarStand = stand(0.042, 0.07)
const collarMandarin = stand(0.046, 0.075, { lean: 0.006, round: 0.3 })

/**
 * Turn-down collar: rolls over the top of the band, then lies on the shoulders and chest.
 * The points splay outward (`shift`) and reach down the chest (`reachF`).
 */
function fall({ gap, shift, reachB, reachS, reachF, spread, roll }) {
  const H = collarStand.h, lean = collarStand.lean
  const P = (u, v) => {
    const th = Math.PI / 2 + gap + u * (Math.PI * 2 - 2 * gap)
    const s = Math.sin(th), c = Math.cos(th)
    const f = Math.max(0, s) ** spread
    const b = neckPt(th)
    const d = horiz(b)
    const B0 = b.clone().addScaledVector(d, 0.0025 - lean + 0.0034).setY(b.y - 0.004 + H + 0.0022)
    const thE = th - Math.sign(c) * shift * f
    const reach = lerp(s < 0 ? lerp(reachS, reachB, s * s) : reachS, reachF, f)
    const E = torsoPoint(thE / (Math.PI * 2), 1 - reach, 0.0058)
    const C = B0.clone().addScaledVector(d, 0.02).add(new THREE.Vector3(0, roll * (1 - 0.55 * f), 0))
    const a = (1 - v) * (1 - v), m = 2 * v * (1 - v), e = v * v
    return new THREE.Vector3(a * B0.x + m * C.x + e * E.x, a * B0.y + m * C.y + e * E.y, a * B0.z + m * C.z + e * E.z)
  }
  const up = (p) => new THREE.Vector3(p.x, 0.15, p.z)
  const N = (u, v) => {
    const du = P(Math.min(1, u + 0.002), v).sub(P(Math.max(0, u - 0.002), v))
    const dv = P(u, Math.min(1, v + 0.002)).sub(P(u, Math.max(0, v - 0.002)))
    const n = new THREE.Vector3().crossVectors(du, dv).normalize()
    return n.dot(up(P(u, v))) < 0 ? n.negate() : n
  }
  const pt = (u, v, off = 0) => (off ? P(u, v).addScaledVector(N(u, v), off) : P(u, v))
  const topS = orient(surface((u, v) => pt(u, v).toArray(), (u, v) => [u * 9.5, v * 1.3], seg(120), seg(12)), up)
  const under = orient(surface((u, v) => pt(1 - u, v, -0.0026).toArray(), (u, v) => [u * 9.5, v * 1.3], seg(120), seg(7)), (p) => up(p).negate())
  const edge = mergeGeometries([
    tube(Array.from({ length: 130 }, (_, i) => pt(i / 129, 1, -0.0013)), 0.0016, { unit: TILE }),
    ...[0, 1].map((u) => tube(Array.from({ length: 16 }, (_, i) => pt(u, i / 15, -0.0013)), 0.0016, { unit: TILE })),
  ])
  const stitch = mergeGeometries([
    tube(Array.from({ length: 130 }, (_, i) => pt(i / 129, 0.9, 0.001)), 0.0006),
    ...[0.012, 0.988].map((u) => tube(Array.from({ length: 16 }, (_, i) => pt(u, (i / 15) * 0.9, 0.001)), 0.0006)),
  ])
  return { fabric: mergeGeometries([topS, under, edge]), stitch, pt, N }
}
const collarClassic = fall({ gap: 0.13, shift: 0.3, reachB: 0.035, reachS: 0.06, reachF: 0.19, spread: 5, roll: 0.016 })
const collarSpread = fall({ gap: 0.3, shift: 0.42, reachB: 0.035, reachS: 0.06, reachF: 0.13, spread: 3, roll: 0.014 })
const bdButtons = [0.016, 0.984].map((u) => {
  const n = collarClassic.N(u, 0.9)
  return buttonAt({ p: collarClassic.pt(u, 0.9, 0.0012), n }, 0.62)
})

// ── EMBROIDERY, LABEL, ANCHORS ──────────────────────────────
const pathsTs = readFileSync(resolve(root, 'src/components/brand/paths.ts'), 'utf8')
const crownD = /CROWN = \{[^}]*d: "([^"]+)"/.exec(pathsTs)[1]
const crownW = Number(/CROWN = \{ w: ([\d.]+)/.exec(pathsTs)[1])
const nums = crownD.match(/-?\d+\.?\d*/g).map(Number)
const cpts = []
for (let i = 0; i < nums.length; i += 2) cpts.push(new THREE.Vector2(nums[i], -nums[i + 1]))
cpts.pop()
const crown = new THREE.ExtrudeGeometry(new THREE.Shape(cpts), { depth: 6, bevelEnabled: true, bevelThickness: 2.5, bevelSize: 2.2, bevelSegments: 2 })
crown.center()
{
  const s = 0.042 / crownW
  crown.scale(s, s, s * 0.35)
  const v = vAtY(0.182)
  const f = torsoFrame(uAtX(0.128, v), v)
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.n)
  crown.applyMatrix4(new THREE.Matrix4().compose(f.p.clone().addScaledVector(f.n, 0.0015), q, new THREE.Vector3(1, 1, 1)))
}
// Woven neck label and size tab inside the back neck, facing into the shirt.
function insideBack(w, h, y) {
  const g = new THREE.PlaneGeometry(w, h)
  const v = VS + ((y - YS) / (NECK.yb - YS)) * (1 - VS)
  const f = torsoFrame(0.75, v)
  const nIn = f.n.clone().negate()
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nIn)
  // keep the label upright: rotate about its normal so +y stays up
  g.applyMatrix4(new THREE.Matrix4().compose(f.p.clone().addScaledVector(nIn, 0.0042), q, new THREE.Vector3(1, 1, 1)))
  return g
}
const label = insideBack(0.064, 0.027, 0.384)
const sizeTab = insideBack(0.014, 0.012, 0.364)

function anchor(name, frame) {
  const o = new THREE.Object3D()
  o.name = name
  o.position.copy(frame.p)
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), frame.n)
  return o
}
const chestAnchor = anchor('anchor_monogram_chest', torsoFrame(uAtX(-0.125, vAtY(0.11)), vAtY(0.11)))
const cSF = sleeveFrame(1)
const cuffAnchor = anchor('anchor_monogram_cuff', { p: cSF.shoulder.clone().addScaledVector(cSF.dir, SL.long[0].L * 1.05).addScaledVector(cSF.s2, SL.long[0].cuffR * 0.9), n: cSF.s2.clone() })

// ── ASSEMBLE ────────────────────────────────────────────────
const parts = []
const add = (name, g, mat) => parts.push([name, g, mat])
add('torso__fabric', mergeGeometries([torso, hemRoll]), 'fabric')
add('torso__stitch', mergeGeometries([hemStitch, yokeStitch, sideStitch, armStitch, shoulderStitch]), 'stitch')
add('placket__fabric', mergeGeometries([placket, placketEdges]), 'fabric')
add('placket__stitch', placketStitch, 'stitch')
add('placket__button', mergeGeometries(placketButtons.map((b) => b.g)), 'button')
add('placket__thread', mergeGeometries(placketButtons.map((b) => b.thread)), 'thread')
add('pocket__fabric', mergeGeometries([pocket, pocketEdge]), 'fabric')
add('pocket__stitch', pocketStitch, 'stitch')
for (const kind of ['long', 'short']) {
  const [L, R] = SL[kind]
  add(`sleeve_${kind}__fabric`, mergeGeometries([L.body, R.body, L.cuff, R.cuff]), 'fabric')
  add(`sleeve_${kind}__stitch`, mergeGeometries([L.stitch, R.stitch]), 'stitch')
  if (kind === 'long') {
    add('sleeve_long__button', mergeGeometries([L.button.g, R.button.g]), 'button')
    add('sleeve_long__thread', mergeGeometries([L.button.thread, R.button.thread]), 'thread')
  }
}
add('collar_stand__fabric', collarStand.fabric, 'fabric')
add('collar_stand__stitch', collarStand.stitch, 'stitch')
add('collar_stand__button', collarStand.button.g, 'button')
add('collar_stand__thread', collarStand.button.thread, 'thread')
add('collar_classic__fabric', collarClassic.fabric, 'fabric')
add('collar_classic__stitch', collarClassic.stitch, 'stitch')
add('collar_spread__fabric', collarSpread.fabric, 'fabric')
add('collar_spread__stitch', collarSpread.stitch, 'stitch')
add('collar_mandarin__fabric', collarMandarin.fabric, 'fabric')
add('collar_mandarin__stitch', collarMandarin.stitch, 'stitch')
add('collar_mandarin__button', collarMandarin.button.g, 'button')
add('collar_mandarin__thread', collarMandarin.button.thread, 'thread')
add('collar_buttondown__button', mergeGeometries(bdButtons.map((b) => b.g)), 'button')
add('collar_buttondown__thread', mergeGeometries(bdButtons.map((b) => b.thread)), 'thread')
add('crown__embroidery', crown.index ? crown.toNonIndexed() : crown, 'embroidery')
add('label__label', label, 'label')
add('label__sizetab', sizeTab, 'label')

for (const p of parts) {
  const g = p[1]
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
  if (!g.attributes.normal) g.computeVertexNormals()
}

// ── BAKE AMBIENT OCCLUSION into vertex colours ──────────────
// Each part is shaded against the parts that are always worn with it, plus its own
// option group. Optional parts never darken shared parts: otherwise the chest bakes a
// dark ghost of the pocket, or the shoulders a ring of the turn-down collar, whenever
// that option is switched off. Shared parts use the short sleeve and the collar band,
// which every sleeve and collar choice covers anyway.
const BASE = ['torso__fabric', 'placket__fabric', 'placket__button']
const occluderSet = (name) => {
  const set = new Set(BASE)
  if (name.startsWith('pocket')) set.add('pocket__fabric')
  set.add(name.startsWith('sleeve_long') ? 'sleeve_long__fabric' : 'sleeve_short__fabric')
  if (name.startsWith('collar_mandarin')) set.add('collar_mandarin__fabric')
  else {
    set.add('collar_stand__fabric')
    if (name.startsWith('collar_spread')) set.add('collar_spread__fabric')
    if (name.startsWith('collar_classic') || name.startsWith('collar_buttondown')) set.add('collar_classic__fabric')
  }
  set.add(name)
  return [...set].sort().join('|')
}
function strip(g) { const c = new THREE.BufferGeometry(); c.setAttribute('position', g.attributes.position); if (g.index) c.setIndex(g.index); return c.index ? c.toNonIndexed() : c }
const geomOf = new Map(parts.map(([n, g]) => [n, g]))
const bvhCache = new Map()
// MeshBVH indexes the geometry it is given, so build from fresh stripped copies.
const bvhFor = (name) => {
  const key = occluderSet(name)
  if (!bvhCache.has(key)) bvhCache.set(key, new MeshBVH(mergeGeometries(key.split('|').map((n) => strip(geomOf.get(n))))))
  return bvhCache.get(key)
}
const SAMPLES = LITE ? 14 : 28
const dirs = []
for (let i = 0; i < SAMPLES; i++) {
  const a = (i + 0.5) / SAMPLES, phi = i * 2.399963
  const r = Math.sqrt(a)
  dirs.push(new THREE.Vector3(Math.cos(phi) * r, Math.sin(phi) * r, Math.sqrt(1 - a)))
}
const ray = new THREE.Ray()
const tmpQ = new THREE.Quaternion()
const Z = new THREE.Vector3(0, 0, 1)
const t0 = Date.now()
/**
 * Fold shading: AO rays are too coarse for individual folds, so darken fold valleys and
 * lighten crests from the mesh's own curvature (normal component of the Laplacian over
 * position-welded neighbours, so UV seams don't show). One scale, set by the torso, is
 * shared by every fabric part.
 */
let FOLD_K = 0
function foldShade(g, col, name) {
  const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count
  const key = (i) => `${Math.round(pos.getX(i) * 2e4)},${Math.round(pos.getY(i) * 2e4)},${Math.round(pos.getZ(i) * 2e4)}`
  const weld = new Map(), id = new Int32Array(n)
  for (let i = 0; i < n; i++) { const k = key(i); if (!weld.has(k)) weld.set(k, weld.size); id[i] = weld.get(k) }
  const m = weld.size
  const sum = new Float64Array(m * 3), cnt = new Float64Array(m), P = new Float64Array(m * 3), N = new Float64Array(m * 3), len = new Float64Array(m)
  for (let i = 0; i < n; i++) { const w = id[i]; P[w * 3] = pos.getX(i); P[w * 3 + 1] = pos.getY(i); P[w * 3 + 2] = pos.getZ(i); N[w * 3] += nor.getX(i); N[w * 3 + 1] += nor.getY(i); N[w * 3 + 2] += nor.getZ(i) }
  const idx = g.index ? g.index.array : Array.from({ length: n }, (_, i) => i)
  const link = (a, b) => { for (let k = 0; k < 3; k++) sum[a * 3 + k] += P[b * 3 + k]; cnt[a]++; len[a] += Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) }
  for (let t = 0; t < idx.length; t += 3) {
    const a = id[idx[t]], b = id[idx[t + 1]], c = id[idx[t + 2]]
    link(a, b); link(b, a); link(b, c); link(c, b); link(c, a); link(a, c)
  }
  const curv = new Float64Array(m)
  for (let w = 0; w < m; w++) {
    if (!cnt[w]) continue
    const nl = Math.hypot(N[w * 3], N[w * 3 + 1], N[w * 3 + 2]) || 1
    const e = len[w] / cnt[w]
    let d = 0
    for (let k = 0; k < 3; k++) d += (sum[w * 3 + k] / cnt[w] - P[w * 3 + k]) * (N[w * 3 + k] / nl)
    curv[w] = d / (e * e) // > 0 in a valley, < 0 on a crest
  }
  // smooth once over neighbours to remove per-vertex noise
  const sm = new Float64Array(m), sc = new Float64Array(m)
  for (let t = 0; t < idx.length; t += 3) {
    const tri = [id[idx[t]], id[idx[t + 1]], id[idx[t + 2]]]
    for (const a of tri) for (const b of tri) { sm[a] += curv[b]; sc[a]++ }
  }
  for (let w = 0; w < m; w++) if (sc[w]) curv[w] = sm[w] / sc[w]
  if (!FOLD_K) {
    const abs = Array.from(curv, Math.abs).sort((x, y) => x - y)
    FOLD_K = 0.22 / (abs[Math.floor(abs.length * 0.97)] || 1)
    if (process.env.AO_DEBUG) console.log('fold shading scale set by', name, FOLD_K.toFixed(4))
  }
  for (let i = 0; i < n; i++) {
    const f = clamp(1 - curv[id[i]] * FOLD_K, 0.7, 1.1)
    for (let k = 0; k < 3; k++) col[i * 3 + k] = clamp(col[i * 3 + k] * f, 0.2, 1)
  }
}
for (const [name, g, mat] of parts) {
  const bvh = bvhFor(name)
  const pos = g.attributes.position, nor = g.attributes.normal
  const col = new Float32Array(pos.count * 3)
  const P = new THREE.Vector3(), N = new THREE.Vector3(), D = new THREE.Vector3()
  const skip = mat === 'label' || mat === 'thread'
  for (let i = 0; i < pos.count; i++) {
    let ao = 1
    if (!skip) {
      P.fromBufferAttribute(pos, i); N.fromBufferAttribute(nor, i).normalize()
      tmpQ.setFromUnitVectors(Z, N)
      let occ = 0
      for (const d of dirs) {
        D.copy(d).applyQuaternion(tmpQ)
        ray.origin.copy(P).addScaledVector(N, 0.0018)
        ray.direction.copy(D)
        const hit = bvh.raycastFirst(ray, THREE.DoubleSide)
        if (hit && hit.distance < 0.16) occ += 1 - hit.distance / 0.16
      }
      ao = clamp(1 - (occ / dirs.length) * 1.25, 0.28, 1)
    }
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = ao
  }
  if (mat === 'fabric') foldShade(g, col, name)
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  if (process.env.AO_DEBUG) { let sum = 0; for (let i = 0; i < pos.count; i++) sum += col[i * 3]; console.log(name.padEnd(28), (sum / pos.count).toFixed(2)) }
}
console.log(`AO baked in ${((Date.now() - t0) / 1000).toFixed(1)}s`)

// ── EXPORT ──────────────────────────────────────────────────
const scene = new THREE.Scene()
const group = new THREE.Group()
group.name = 'RookShirt'
const mats = {}
for (const [name, g, mat] of parts) {
  mats[mat] ??= new THREE.MeshStandardMaterial({ name: mat, vertexColors: true })
  const m = new THREE.Mesh(g, mats[mat])
  m.name = name
  group.add(m)
}
group.add(chestAnchor, cuffAnchor)
scene.add(group)

const out = resolve(root, `public/models/${LITE ? 'rook-shirt-lite' : 'rook-shirt'}.glb`)
mkdirSync(dirname(out), { recursive: true })
const glb = await new Promise((res, rej) => new GLTFExporter().parse(scene, res, rej, { binary: true }))
await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const doc = await io.readBinary(new Uint8Array(glb))
await doc.transform(dedup(), prune({ keepLeaves: true, keepAttributes: true }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14, quantizeColor: 8 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
const bin = await io.writeBinary(doc)
writeFileSync(out, bin)
const verts = parts.reduce((a, [, g]) => a + g.attributes.position.count, 0)
console.log(`wrote ${out} — ${(bin.byteLength / 1024).toFixed(0)} KB, ${parts.length} meshes, ${verts} vertices`)
