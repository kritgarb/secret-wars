// Cor, altura e luzes de cada ponto do planeta, nos dois visuais.
import { createNoise3D } from "simplex-noise"
import { SEEDS, OCEAN, LAND } from "./geography.mjs"

const seeded = (state) => () => {
  state = (state + 0x6d2b79f5) | 0
  let t = Math.imul(state ^ (state >>> 15), 1 | state)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const noise = createNoise3D(seeded(2015))
const fbm = (x, y, z, f, octaves) => {
  let sum = 0, amp = 0.5
  for (let i = 0; i < octaves; i++) { sum += amp * noise(x * f, y * f, z * f); f *= 2.03; amp *= 0.5 }
  return sum
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const mix = (a, b, t) => a + (b - a) * t
const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

const SEA = { deep: hex("#1f4a5c"), shallow: hex("#5b98a0"), sand: hex("#cdbb92"), seam: hex("#2a2622") }
// No filme as cores são de foto de satélite: terra, floresta, rocha e gelo.
const NATURAL = {
  jungle: ["#1d3019", "#66703c"], forest: ["#22352a", "#7d8763"], pyramids: ["#b48a58", "#ecd3a6"], mesas: ["#7d4026", "#d0935f"],
  none: ["#74321c", "#c97a4e"], city: ["#4f4c45", "#a59c8b"], town: ["#465334", "#aca377"], ruins: ["#4c423a", "#a5937d"],
  spikes: ["#2b2526", "#7d6a62"], crystals: ["#6d4a45", "#cfae9d"],
}
const NATURAL_BY_ID = { 37: ["#1f1110", "#7c3218"], 39: ["#93a1a8", "#f1f6f7"], 40: ["#465866", "#c4d2d8"], 36: ["#8c989e", "#eef2f2"], 14: ["#6b5c44", "#dccba2"] }
const MOVIE = { abyss: hex("#040706"), deep: hex("#0b3d57"), bright: hex("#4a9fb2"), snow: hex("#f4f6f4") }

const seeds = SEEDS.map(({ id, lon, lat, weight }) => {
  const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180
  return { id, weight, x: Math.cos(b) * Math.cos(a), y: Math.sin(b), z: -Math.cos(b) * Math.sin(a) }
})
const plate = seeded(1610)
const palette = Object.fromEntries(Object.entries(LAND).map(([id, l]) => {
  const [low, high, accent] = l.colors.map(hex), natural = (NATURAL_BY_ID[id] ?? NATURAL[l.props]).map(hex)
  // Um pouco da cor dos quadrinhos continua, para dar para distinguir os vizinhos.
  return [id, { ...l, low, high, accent, lift: plate(), natural: [blend(natural[0], low, 0.16), blend(natural[1], high, 0.16)] }]
}))

export function createPainter() {
  return (x, y, z) => {
    // A deformação por ruído transforma as células de Voronoi em litoral.
    const wx = x + 0.085 * fbm(x + 7, y, z, 2.6, 3) + 0.036 * fbm(x + 3, y, z, 13, 4)
    const wy = y + 0.085 * fbm(x, y + 13, z, 2.6, 3) + 0.036 * fbm(x, y + 5, z, 13, 4)
    const wz = z + 0.085 * fbm(x, y, z + 19, 2.6, 3) + 0.036 * fbm(x, y, z + 11, 13, 4)
    let d1 = 9, id = OCEAN, d2 = 9, sea = 9
    for (const s of seeds) {
      const d = Math.hypot(wx - s.x, wy - s.y, wz - s.z) - s.weight
      if (s.id === OCEAN && d < sea) sea = d
      if (d < d1) { if (s.id !== id) d2 = d1; d1 = d; id = s.id } else if (s.id !== id && d < d2) d2 = d
    }
    const at = { x, y, z, id, edge: d2 - d1, coast: sea - d1 }
    return { id, comic: comic(at), movie: movie(at) }
  }
}

function comic({ x, y, z, id, edge, coast }) {
  if (id === OCEAN) {
    const t = smooth(0, 0.09, edge)
    return { color: blend(SEA.shallow, SEA.deep, clamp(t + fbm(x, y, z, 9, 3) * 0.12)), height: 0.3 - 0.06 * t }
  }
  const l = palette[id]
  const rough = 1 - Math.abs(fbm(x + id, y, z, l.scale ?? 7, 6)) * 2.2, soft = fbm(x, y + id, z, 5, 4) * 0.5 + 0.5
  const relief = clamp(mix(soft, rough * rough, l.rugged))
  let height = 0.36 + 0.05 * smooth(0, 0.02, coast) + relief * l.relief * smooth(0, 0.05, edge)
  let color = blend(l.low, l.high, clamp(0.42 + fbm(x, y + id, z, 6, 5) * 0.75 + (relief - 0.45) * 0.4 + fbm(x, y, z, 60, 2) * 0.3))
  const cover = l.cover ?? 0.16
  color = blend(color, l.accent, smooth(cover, cover + 0.3, fbm(x + 31, y + id, z, l.patch ?? 9, 6)) * 0.7)
  if (coast < 0.007) color = blend(SEA.sand, color, smooth(0, 0.007, coast))
  // Fronteira terrestre: uma cicatriz, porque cada domínio foi costurado ao vizinho.
  if (coast > edge * 1.02) {
    const s = 1 - smooth(0.0015, 0.0065, edge)
    color = blend(color, SEA.seam, s * 0.8); height -= 0.035 * s
  }
  return { color, height: clamp(height) }
}

function movie({ x, y, z, id, edge }) {
  const wobble = fbm(x + 4, y, z, 5, 4)
  if (id === OCEAN) {
    // O mar é cheio de vazios: partes do planeta simplesmente não existem mais.
    const swirl = fbm(x + wobble * 0.5, y - wobble * 0.4, z, 3.2, 6)
    const rift = smooth(0.0, 0.16, fbm(x + 9, y + wobble * 0.3, z, 1.9, 5) + 0.02)
    const shore = 1 - smooth(0.002, 0.05 + wobble * 0.04, edge)
    let color = blend(MOVIE.deep, MOVIE.bright, clamp(0.28 + swirl * 1.1 + shore * 0.55))
    color = blend(color, MOVIE.abyss, rift * 0.97)
    const rim = smooth(0.02, 0.3, rift) * (1 - smooth(0.4, 0.95, rift))
    return { color, height: clamp(0.27 - rift * 0.2), lights: [0, rim * 90 * smooth(0, 0.3, wobble + 0.1), 0] }
  }
  const l = palette[id]
  // Relevo de cordilheira, com a rocha esticada como se tivesse sido arrancada.
  const tx = x + wobble * 0.16, ty = y * 0.75 + wobble * 0.12, tz = z - wobble * 0.16
  const ridge = 1 - Math.abs(fbm(tx + id, ty, tz, 6.5, 7)) * 2.1, broad = fbm(x, y + id, z, 3.4, 5)
  const peaks = clamp(ridge) ** 2.2
  const width = 0.012 + 0.05 * clamp(0.3 + fbm(x + 17, y, z, 4.5, 3) * 1.4) ** 2
  const chasm = 1 - smooth(width * 0.35, width, edge + fbm(x, y, z, 48, 3) * 0.006)
  let color = blend(l.natural[0], l.natural[1], clamp(0.36 + broad * 0.95 + peaks * 0.34 + fbm(x, y, z, 34, 4) * 0.55))
  const cold = smooth(0.35, 0.95, Math.abs(y)) * 0.08
  color = blend(color, MOVIE.snow, smooth(0.8 - cold, 1.15 - cold, peaks * (0.75 + broad * 0.6)) * (id === 37 || l.props === "pyramids" ? 0.08 : 0.7))
  color = blend(color, MOVIE.abyss, chasm)
  // Cada pedaço ficou em uma altura diferente, por isso as bordas são penhascos.
  const height = mix(0.42 + l.lift * 0.2 + peaks * 0.26 + broad * 0.08, 0.06, chasm)
  const crowd = l.props === "city" ? 0.62 : l.props === "town" ? 0.4 : 0.2
  const town = smooth(0.62 - crowd * 0.62, 1, fbm(x + 40, y, z, 9, 4) + 0.2) * smooth(0.2, 0.5, fbm(x, y + 60, z, 120, 2))
  const ember = id === 37 ? smooth(0.1, 0.4, fbm(x, y, z + 5, 16, 5)) : 0
  const vein = chasm * smooth(0.1, 0.45, fbm(x + 2, y, z, 7, 3) + 0.12) * (0.4 + 0.6 * smooth(0.1, 0.4, fbm(x, y, z, 50, 3) + 0.2))
  return { color, height: clamp(height), lights: [clamp(town * (1 - chasm) + ember) * 255, vein * 255, 0] }
}

const random = seeded(828)
const storms = Array.from({ length: 16 }, () => {
  const y = random() * 1.7 - 0.85, a = random() * Math.PI * 2, r = Math.sqrt(1 - y * y)
  return { x: r * Math.cos(a), y, z: r * Math.sin(a), size: 0.16 + random() * 0.22, spin: (y > 0 ? 1 : -1) * (2.4 + random() * 2.4) }
})
export function paintClouds(x, y, z) {
  const q = fbm(x, y * 1.8, z, 1.5, 3)
  const light = smooth(0.12, 0.5, fbm(x + q * 0.25, y * 1.8, z - q * 0.25, 3, 6)) * 0.9
  // Nuvens do filme: ciclones que torcem tudo ao redor.
  let px = x, py = y, pz = z, eye = 0
  for (const s of storms) {
    const d = Math.hypot(x - s.x, y - s.y, z - s.z)
    if (d > s.size * 3) continue
    const pull = Math.exp(-((d / s.size) ** 2)), angle = s.spin * pull, c = Math.cos(angle), n = Math.sin(angle), dot = px * s.x + py * s.y + pz * s.z
    const cx = s.y * pz - s.z * py, cy = s.z * px - s.x * pz, cz = s.x * py - s.y * px
    ;[px, py, pz] = [px * c + cx * n + s.x * dot * (1 - c), py * c + cy * n + s.y * dot * (1 - c), pz * c + cz * n + s.z * dot * (1 - c)]
    eye = Math.max(eye, pull * 0.16)
  }
  const warp = fbm(px + 5, py, pz, 2.2, 4)
  const mass = fbm(px + warp * 0.55, py * 1.35 - warp * 0.3, pz + warp * 0.4, 2.1, 7)
  const streak = fbm(px * 0.7 + warp, py * 3.4, pz * 0.7, 5, 5)
  const dense = smooth(-0.02, 0.34, mass + eye + streak * 0.22) * (0.62 + 0.38 * smooth(-0.2, 0.3, fbm(px, py, pz, 14, 4)))
  return [light, dense]
}
