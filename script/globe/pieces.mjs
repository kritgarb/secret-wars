// Recorta cada domínio do planeta como um pedaço de terra e descobre quem faz fronteira com quem.
// Usa as texturas já geradas por bake.mjs: npm run pieces
import fs from "node:fs"
import path from "node:path"
import sharp from "sharp"

const ROOT = path.resolve(import.meta.dirname, "../..")
const GLOBE = `${ROOT}/public/globe`, STYLES = ["filme", "quadrinhos"]
const RAD = Math.PI / 180, SHIELD = 41
const read = async (file, channels) => {
  let image = sharp(`${GLOBE}/${file}`)
  image = channels === 1 ? image.toColourspace("b-w").extractChannel(0) : image.removeAlpha()
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true })
  return { data, w: info.width, h: info.height, c: info.channels }
}
const ids = await read("domains.png", 1), color = await read("quadrinhos/color.webp", 3)
const { places } = JSON.parse(fs.readFileSync(`${GLOBE}/places.json`))
const index = (t, lat, lon) => {
  const x = Math.floor(((((lon / 360 + 0.5) % 1) + 1) % 1) * t.w), y = Math.min(t.h - 1, Math.max(0, Math.floor((0.5 - lat / 180) * t.h)))
  return (y * t.w + x) * t.c
}
const idAt = (lat, lon) => ids.data[index(ids, lat, lon)]

// Projeção azimutal equidistante em volta do centro do domínio.
const project = (lat0, lon0) => (lat, lon) => {
  const a = lat * RAD, a0 = lat0 * RAD, d = (lon - lon0) * RAD
  const c = Math.acos(Math.min(1, Math.max(-1, Math.sin(a0) * Math.sin(a) + Math.cos(a0) * Math.cos(a) * Math.cos(d))))
  const k = c < 1e-6 ? 1 : c / Math.sin(c)
  return [k * Math.cos(a) * Math.sin(d), k * (Math.cos(a0) * Math.sin(a) - Math.sin(a0) * Math.cos(a) * Math.cos(d))]
}
const unproject = (lat0, lon0) => (x, y) => {
  const c = Math.hypot(x, y), a0 = lat0 * RAD
  if (c < 1e-9) return [lat0, lon0]
  const lat = Math.asin(Math.cos(c) * Math.sin(a0) + (y * Math.sin(c) * Math.cos(a0)) / c)
  return [lat / RAD, lon0 + Math.atan2(x * Math.sin(c), c * Math.cos(a0) * Math.cos(c) - y * Math.sin(a0) * Math.sin(c)) / RAD]
}

const boxes = {}, touching = {}, sums = {}
const projectors = Object.fromEntries(Object.entries(places).map(([id, p]) => [id, project(p.lat, p.lon)]))
for (let j = 2; j < ids.h - 2; j += 2) for (let i = 0; i < ids.w; i += 2) {
  const id = ids.data[j * ids.w + i]
  if (!id) continue
  const lat = (0.5 - (j + 0.5) / ids.h) * 180, lon = ((i + 0.5) / ids.w - 0.5) * 360
  const [x, y] = projectors[id](lat, lon), b = (boxes[id] ??= [9, 9, -9, -9])
  b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y)
  for (const other of [ids.data[j * ids.w + ((i + 3) % ids.w)], ids.data[(j + 2) * ids.w + i]]) {
    if (!other || other === id) continue
    const count = (a, z) => { (touching[a] ??= {})[z] = (touching[a][z] || 0) + Math.cos(lat * RAD) }
    count(id, other); count(other, id)
  }
  const at = index(color, lat, lon), s = (sums[id] ??= [0, 0, 0, 0])
  for (let k = 0; k < 3; k++) s[k] += color.data[at + k]
  s[3]++
}

const W = 720, H = 560, DEPTH = 44, PAD = 14
for (const style of STYLES) {
const OUT = `${GLOBE}/${style}/pieces`
const [color, normal] = await Promise.all([read(`${style}/color.webp`, 3), read(`${style}/normal.webp`, 3)])
fs.mkdirSync(OUT, { recursive: true })
await Promise.all(Object.keys(places).map(async (id) => {
  const [x0, y0, x1, y1] = boxes[id], p = places[id], back = unproject(p.lat, p.lon)
  // "TILT" achata o pedaço, como se fosse visto um pouco de lado.
  const TILT = 0.82, scale = Math.min((W - 2 * PAD) / (x1 - x0), (H - DEPTH - 2 * PAD) / ((y1 - y0) * TILT))
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, mask = new Uint8Array(W * H), out = Buffer.alloc(W * H * 4)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const [lat, lon] = back(cx + (i - W / 2) / scale, cy - (j - (H - DEPTH) / 2) / (scale * TILT))
    if (idAt(lat, lon) !== Number(id)) continue
    mask[j * W + i] = 1
    const c = index(color, lat, lon), n = index(normal, lat, lon), q = (j * W + i) * 4
    const nx = normal.data[n] / 127.5 - 1, ny = normal.data[n + 1] / 127.5 - 1, nz = normal.data[n + 2] / 127.5 - 1
    const light = Math.max(0.35, Math.min(1.5, 0.35 + 0.95 * (-0.5 * nx + 0.5 * ny + 0.72 * nz)))
    for (let k = 0; k < 3; k++) out[q + k] = Math.min(255, color.data[c + k] * light)
    out[q + 3] = 255
  }
  // A lateral de rocha arrancada, irregular embaixo.
  const rock = [[122, 104, 90], [84, 72, 66]]
  for (let i = 0; i < W; i++) {
    const drop = DEPTH * (0.55 + 0.2 * Math.sin(i * 0.05 + Number(id)) + 0.16 * Math.sin(i * 0.17) + 0.09 * Math.sin(i * 0.61))
    let edge = -1
    for (let j = 0; j < H; j++) {
      if (mask[j * W + i]) { edge = j; continue }
      if (edge < 0 || j - edge > drop) continue
      const t = (j - edge) / drop, q = (j * W + i) * 4, grain = 0.85 + 0.15 * Math.sin(i * 0.9 + j * 0.2)
      for (let k = 0; k < 3; k++) out[q + k] = (rock[0][k] * (1 - t) + rock[1][k] * t * 0.6) * grain
      out[q + 3] = 255
    }
  }
  await sharp(out, { raw: { width: W, height: H, channels: 4 } }).resize(360, 280).webp({ quality: 80, alphaQuality: 85 }).toFile(`${OUT}/${id}.webp`)
}))

// O Escudo é um muro: desenhado à parte, com as mesmas cores do modelo 3D.
const towers = [0, 1, 2, 3, 4].map((i) => `<path d="M${22 + i * 74} ${150 - Math.sin((i / 4) * Math.PI) * 34}h20v78h-20z" fill="#d9bd78"/><path d="M${34 + i * 74} ${150 - Math.sin((i / 4) * Math.PI) * 34}h8v78h-8z" fill="#9c8248"/>`).join("")
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="280"><path d="M14 176Q180 100 346 176V226Q180 150 14 226Z" fill="#c2a869"/><path d="M14 206Q180 130 346 206V226Q180 150 14 226Z" fill="#8a7340"/>${towers}</svg>`)).webp({ quality: 85 }).toFile(`${OUT}/${SHIELD}.webp`)
}

const terrain = {}
// Os três domínios isolados ao sul do muro.
const BEYOND = [38, 39, 40]
for (const id of Object.keys(places)) {
  const s = sums[id], beyond = BEYOND.includes(Number(id))
  // O muro separa os dois lados: ninguém do norte é vizinho direto do sul.
  const neighbors = Object.entries(touching[id] || {}).filter(([o, n]) => n > 3 && BEYOND.includes(Number(o)) === beyond).sort((a, b) => b[1] - a[1]).map(([o]) => Number(o))
  if (beyond) neighbors.push(SHIELD)
  terrain[id] = { color: "#" + s.slice(0, 3).map((v) => Math.round(v / s[3]).toString(16).padStart(2, "0")).join(""), neighbors }
}
terrain[SHIELD] = { color: "#c2a869", neighbors: BEYOND }
fs.writeFileSync(`${ROOT}/config/battleworld/terrain.json`, JSON.stringify(terrain, null, 1) + "\n")
console.log(Object.entries(terrain).map(([k, v]) => `${k}:${v.color}[${v.neighbors}]`).join(" "))
