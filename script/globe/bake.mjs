// Gera as texturas do planeta em public/globe, nos dois visuais: "filme" e "quadrinhos".
// Só precisa rodar ao mudar a geografia: cd script/globe && npm install && npm run bake
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads"
import sharp from "sharp"
import { SHIELD_LAT, LAND, OCEAN } from "./geography.mjs"
import { createPainter, paintClouds } from "./surface.mjs"

const OUT = path.resolve(import.meta.dirname, "../../public/globe")
const W = Number(process.env.WIDTH || 3072), H = W / 2, CW = W / 2, CH = H / 2
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

if (!isMainThread) {
  const { buffers, from, to } = workerData
  const b = Object.fromEntries(Object.entries(buffers).map(([k, v]) => [k, k.endsWith("Height") ? new Float32Array(v) : new Uint8ClampedArray(v)]))
  const paint = createPainter()
  const point = (i, j, w, h) => {
    const lat = (0.5 - (j + 0.5) / h) * Math.PI, lon = ((i + 0.5) / w - 0.5) * 2 * Math.PI
    return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)]
  }
  for (let j = from; j < to; j++) for (let i = 0; i < W; i++) {
    const p = j * W + i, s = paint(...point(i, j, W, H))
    b.ids[p] = s.id
    b.comicHeight[p] = s.comic.height; b.movieHeight[p] = s.movie.height
    b.comic.set(s.comic.color, p * 3); b.movie.set(s.movie.color, p * 3); b.lights.set(s.movie.lights, p * 3)
  }
  for (let j = Math.floor(from / 2); j < Math.floor(to / 2); j++) for (let i = 0; i < CW; i++) {
    const [comic, movie] = paintClouds(...point(i, j, CW, CH)), p = (j * CW + i) * 4
    b.comicClouds.set([255, 255, 255, comic * 255], p); b.movieClouds.set([255, 255, 255, movie * 255], p)
  }
  parentPort.postMessage("ok")
} else {
  const shared = (n) => new SharedArrayBuffer(n), N = W * H
  const buffers = {
    ids: shared(N), comic: shared(N * 3), movie: shared(N * 3), lights: shared(N * 3), comicHeight: shared(N * 4), movieHeight: shared(N * 4),
    comicClouds: shared(CW * CH * 4), movieClouds: shared(CW * CH * 4),
  }
  const parts = clamp(os.cpus().length - 2, 1, 8)
  const row = (k) => 2 * Math.round((k * H) / parts / 2)
  await Promise.all(Array.from({ length: parts }, (_, k) => new Promise((resolve, reject) => {
    new Worker(new URL(import.meta.url), { workerData: { buffers, from: row(k), to: row(k + 1) } }).on("message", resolve).on("error", reject)
  })))

  const raw = (channels, width = W, height = H) => ({ raw: { width, height, channels } })
  const normalMap = (height) => {
    const out = Buffer.alloc(N * 3), k = W / 90
    for (let j = 0; j < H; j++) {
      const squeeze = Math.max(0.15, Math.cos((0.5 - (j + 0.5) / H) * Math.PI))
      for (let i = 0; i < W; i++) {
        const at = (a, b) => height[clamp(b, 0, H - 1) * W + ((a + W) % W)]
        const nx = ((at(i - 1, j) - at(i + 1, j)) * k) / squeeze, ny = (at(i, j + 1) - at(i, j - 1)) * k
        const len = Math.hypot(nx, ny, 1), p = (j * W + i) * 3
        out[p] = (nx / len * 0.5 + 0.5) * 255; out[p + 1] = (ny / len * 0.5 + 0.5) * 255; out[p + 2] = (1 / len * 0.5 + 0.5) * 255
      }
    }
    return out
  }
  const ids = new Uint8Array(buffers.ids), jobs = []
  for (const [dir, key] of [["quadrinhos", "comic"], ["filme", "movie"]]) {
    fs.mkdirSync(`${OUT}/${dir}`, { recursive: true })
    const height = new Float32Array(buffers[`${key}Height`])
    jobs.push(
      sharp(Buffer.from(buffers[key]), raw(3)).webp({ quality: 82 }).toFile(`${OUT}/${dir}/color.webp`),
      sharp(normalMap(height), raw(3)).webp({ quality: 78 }).toFile(`${OUT}/${dir}/normal.webp`),
      sharp(Buffer.from(Uint8Array.from(height, (v) => v * 255)), raw(1)).resize(1024, 512).blur(key === "movie" ? 1.6 : 0.3).png().toFile(`${OUT}/${dir}/height.png`),
      sharp(Buffer.from(buffers[`${key}Clouds`]), raw(4, CW, CH)).webp({ quality: 75 }).toFile(`${OUT}/${dir}/clouds.webp`),
    )
  }
  jobs.push(
    sharp(Buffer.from(buffers.lights), raw(3)).resize(2048, 1024).webp({ quality: 80 }).toFile(`${OUT}/filme/lights.webp`),
    sharp(Buffer.from(ids), raw(1)).resize(2048, 1024, { kernel: "nearest" }).png({ compressionLevel: 9 }).toFile(`${OUT}/domains.png`),
  )
  await Promise.all(jobs)

  // Centro (média das posições, puxada para dentro do domínio) e área de cada um.
  const stats = {}
  const each = (visit) => { for (let j = 0; j < H; j += 4) for (let i = 0; i < W; i += 4) {
    const id = ids[j * W + i], lat = (0.5 - j / H) * Math.PI, lon = (i / W - 0.5) * 2 * Math.PI
    visit(id, lat, lon, Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon))
  } }
  let total = 0
  each((id, lat, lon, x, y, z) => {
    const s = (stats[id] ??= { area: 0, sum: [0, 0, 0], best: 9 }), w = Math.cos(lat)
    s.area += w; total += w; s.sum[0] += w * x; s.sum[1] += w * y; s.sum[2] += w * z
  })
  Object.values(stats).forEach((s) => { const l = Math.hypot(...s.sum) || 1; s.sum = s.sum.map((v) => v / l) })
  each((id, lat, lon, x, y, z) => {
    const s = stats[id], d = Math.hypot(x - s.sum[0], y - s.sum[1], z - s.sum[2])
    if (d < s.best) Object.assign(s, { best: d, lat, lon })
  })
  const places = {}
  for (const id of Object.keys(LAND)) {
    const s = stats[id]
    if (!s) throw new Error(`O domínio ${id} ficou sem área`)
    places[id] = { lat: +(s.lat * 180 / Math.PI).toFixed(2), lon: +(s.lon * 180 / Math.PI).toFixed(2), area: +(s.area / total).toFixed(5), props: LAND[id].props }
  }
  fs.writeFileSync(`${OUT}/places.json`, JSON.stringify({ shieldLat: SHIELD_LAT, places }))
  console.log(`ok: ${Object.keys(places).length} domínios, oceano ${(stats[OCEAN].area / total * 100).toFixed(0)}%`)
}
