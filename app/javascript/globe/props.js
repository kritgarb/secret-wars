import * as THREE from "three"
import { toVector, toLatLon } from "globe/sphere"

const UP = new THREE.Vector3(0, 1, 0)

function randomizer(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const base = (geometry) => geometry.translate(0, 0.5, 0)
const SHAPES = {
  box: () => base(new THREE.BoxGeometry(1, 1, 1)),
  tree: () => base(new THREE.ConeGeometry(0.5, 1, 6)),
  spike: () => base(new THREE.ConeGeometry(0.5, 1, 4)),
  crystal: () => new THREE.OctahedronGeometry(0.5).translate(0, 0.35, 0),
  mesa: () => base(new THREE.CylinderGeometry(0.36, 0.5, 1, 7)),
}
// shape, densidade (0 a 1), largura, altura mínima e máxima, cores. "skyline" cresce para o centro.
const KINDS = {
  city: { shape: "box", density: 0.95, width: 0.0085, height: [0.008, 0.024], skyline: 0.07, colors: ["#dcdcd4", "#a9b1b1", "#7d8a8e", "#c4b79f"] },
  town: { shape: "box", density: 0.45, width: 0.008, height: [0.005, 0.011], colors: ["#f2ead8", "#c96f52", "#e4c27a", "#ffffff"] },
  ruins: { shape: "box", density: 0.4, width: 0.008, height: [0.004, 0.024], tilt: 0.45, colors: ["#6a6660", "#8b857a", "#4c4845"] },
  forest: { shape: "tree", density: 0.75, width: 0.01, height: [0.012, 0.024], colors: ["#3b6a4b", "#4f8053", "#2b523b"] },
  jungle: { shape: "tree", density: 0.65, width: 0.013, height: [0.01, 0.022], colors: ["#2c6a34", "#4b8a3b", "#1f4f2b"] },
  spikes: { shape: "spike", density: 0.35, width: 0.009, height: [0.014, 0.05], tilt: 0.2, colors: null },
  crystals: { shape: "crystal", density: 0.35, width: 0.013, height: [0.016, 0.05], tilt: 0.4, colors: ["#e8c6e4", "#8fd3cf", "#b79be0"] },
  mesas: { shape: "mesa", density: 0.25, width: 0.022, height: [0.01, 0.03], colors: ["#b8703f", "#cf8d58", "#9a5a35"] },
  pyramids: { shape: "spike", density: 0.12, width: 0.03, height: [0.012, 0.024], colors: ["#e6c886", "#d6b26a"] },
}
const SPIKE_COLORS = { 3: "#372a3c", 14: "#d8b45c", 36: "#e9eff2", 37: "#30100e", 39: "#c3ced4" }

// Escurece junto com o terreno quando outro domínio está escolhido.
function dimmable(focus) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, focus)
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float domain; varying float vDomain;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvDomain = domain;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vDomain; uniform float uSelected, uHovered, uFocus;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        float lit = max(1.0 - step(0.5, abs(vDomain - uSelected)), 1.0 - step(0.5, abs(vDomain - uHovered)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.09, 0.075), uFocus * 0.86 * (1.0 - lit));`)
  }
  return material
}

export function createProps({ places, domainAt, surface, focus }) {
  const random = randomizer(616)
  const batches = {}
  const total = 24000
  const point = new THREE.Vector3(), matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), spin = new THREE.Quaternion(), scale = new THREE.Vector3()
  const centers = Object.fromEntries(Object.entries(places).map(([id, p]) => [id, toVector(p.lat, p.lon)]))

  for (let i = 0; i < total; i++) {
    const y = 1 - (2 * (i + random())) / total, angle = i * 2.399963 + random() * 0.4, r = Math.sqrt(1 - y * y)
    point.set(r * Math.cos(angle), y, r * Math.sin(angle))
    const at = toLatLon(point), id = domainAt(at)
    const kind = KINDS[places[id]?.props]
    if (!kind || random() > kind.density) continue
    const gap = 0.9, wide = gap / Math.max(0.2, Math.cos((at.lat * Math.PI) / 180))
    if ([[gap, 0], [-gap, 0], [0, wide], [0, -wide]].some(([a, b]) => domainAt({ lat: at.lat + a, lon: at.lon + b }) !== id)) continue

    const [low, high] = kind.height
    let height = low + (high - low) * random() ** 2
    if (kind.skyline) {
      const reach = Math.sqrt(places[id].area) * 1.5
      height += kind.skyline * Math.max(0, 1 - point.distanceTo(centers[id]) / reach) ** 2 * (0.3 + random() * 0.7)
    }
    const width = kind.width * (0.7 + random() * 0.6)
    turn.setFromUnitVectors(UP, point)
    spin.setFromAxisAngle(UP, random() * Math.PI)
    turn.multiply(spin)
    if (kind.tilt) turn.multiply(spin.setFromAxisAngle(new THREE.Vector3(1, 0, 0), (random() - 0.5) * kind.tilt))
    matrix.compose(point.clone().multiplyScalar(surface(at) - 0.002), turn, scale.set(width, height, width))
    const color = kind.colors ? kind.colors[Math.floor(random() * kind.colors.length)] : SPIKE_COLORS[id]
    ;(batches[kind.shape] ??= []).push({ id, color, matrix: matrix.clone() })
  }

  const group = new THREE.Group()
  for (const [shape, items] of Object.entries(batches)) {
    const geometry = SHAPES[shape]()
    geometry.setAttribute("domain", new THREE.InstancedBufferAttribute(new Float32Array(items.map((item) => item.id)), 1))
    const mesh = new THREE.InstancedMesh(geometry, dimmable(focus), items.length)
    const color = new THREE.Color()
    items.forEach((item, i) => { mesh.setMatrixAt(i, item.matrix); mesh.setColorAt(i, color.set(item.color)) })
    mesh.frustumCulled = false
    group.add(mesh)
  }
  return group
}

const place = (object, lat, lon, radius) => {
  toVector(lat, lon, radius, object.position)
  object.quaternion.setFromUnitVectors(UP, object.position.clone().normalize())
  return object
}
const mesh = (geometry, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geometry, material)
  m.position.set(x, y, z)
  return m
}
const standard = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true, ...extra })

export function createCastle({ lat, lon }, radius) {
  const stone = standard("#4d5f55"), roof = standard("#1b4a35"), gold = standard("#d8a93c", { metalness: 0.4, roughness: 0.4 })
  const castle = new THREE.Group()
  const tower = (x, z, r, h) => {
    castle.add(mesh(new THREE.CylinderGeometry(r * 0.85, r, h, 8), stone, x, h / 2, z))
    castle.add(mesh(new THREE.ConeGeometry(r * 1.25, h * 0.45, 8), roof, x, h * 1.225, z))
    castle.add(mesh(new THREE.OctahedronGeometry(r * 0.28), gold, x, h * 1.47, z))
  }
  castle.add(mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.03, 10), stone, 0, 0.01, 0))
  tower(0, 0, 0.018, 0.12)
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; tower(Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0.009, 0.05 + (i % 3) * 0.014) }
  return place(castle, lat, lon, radius)
}

export function createFloatingRock({ lat, lon }, radius, size, topColor) {
  const rock = new THREE.Group()
  rock.add(mesh(new THREE.ConeGeometry(size, size * 1.5, 7).rotateX(Math.PI), standard("#6b5a55"), 0, -size * 0.75, 0))
  rock.add(mesh(new THREE.CylinderGeometry(size * 0.95, size, size * 0.2, 7), standard(topColor), 0, size * 0.1, 0))
  for (let i = 0; i < 5; i++) rock.add(mesh(new THREE.ConeGeometry(size * 0.14, size * (0.5 + (i % 3) * 0.35), 5), standard("#f1eee4"), Math.cos(i * 2.4) * size * 0.45, size * 0.45, Math.sin(i * 2.4) * size * 0.45))
  return place(rock, lat, lon, radius)
}

// O Escudo: um muro contínuo com torres, separando os três domínios do sul.
export function createShield(shieldLat) {
  const steps = 360, positions = [], indices = [], half = 0.55
  const profile = [[-half, 0.985], [-half, 1.07], [half, 1.07], [half, 0.985]]
  const latAt = (lon) => shieldLat + Math.sin((lon * Math.PI) / 60) * 0.7 + Math.sin((lon * Math.PI) / 36) * 0.4
  const v = new THREE.Vector3()
  for (let i = 0; i <= steps; i++) {
    const lon = (i / steps) * 360 - 180
    for (const [offset, r] of profile) positions.push(...toVector(latAt(lon) + offset, lon, r, v).toArray())
    if (i < steps) for (let k = 0; k < 3; k++) { const a = i * 4 + k, b = a + 4; indices.push(a, b, a + 1, b, b + 1, a + 1) }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  const flat = geometry.toNonIndexed()
  flat.computeVertexNormals()
  const material = new THREE.MeshStandardMaterial({ color: "#c2a869", roughness: 0.7, side: THREE.DoubleSide })
  const group = new THREE.Group()
  group.add(new THREE.Mesh(flat, material))
  const tower = new THREE.CylinderGeometry(0.013, 0.017, 0.11, 8).translate(0, 0.055, 0)
  for (let lon = -180; lon < 180; lon += 15) group.add(place(new THREE.Mesh(tower, material), latAt(lon), lon, 0.985))
  return { group, material }
}

// Luganenhum (Knowhere), a cabeça de um Celestial que serve de lua.
export function createKnowhere() {
  const geometry = new THREE.IcosahedronGeometry(1, 24)
  const position = geometry.attributes.position, v = new THREE.Vector3()
  const dent = (x, y, z, size, depth) => { const d = Math.hypot(v.x - x, v.y - y, v.z - z); return d < size ? depth * (0.5 + 0.5 * Math.cos((d / size) * Math.PI)) : 0 }
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i)
    let r = 1 - dent(-0.36, 0.12, 0.92, 0.34, 0.36) - dent(0.36, 0.12, 0.92, 0.34, 0.36) - dent(0, -0.5, 0.86, 0.26, 0.14)
    r += dent(0, 0.98, 0.2, 0.5, 0.22) + dent(-0.98, 0.1, 0.1, 0.35, 0.18) + dent(0.98, 0.1, 0.1, 0.35, 0.18)
    r += Math.sin(v.y * 26) * 0.008
    v.multiplyScalar(r)
    position.setXYZ(i, v.x * 0.82, v.y * 1.12, v.z * 0.9)
  }
  geometry.computeVertexNormals()
  return new THREE.Mesh(geometry, standard("#a8894f", { metalness: 0.35, roughness: 0.55 }))
}
