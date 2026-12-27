import { Vector3 } from "three"

const RAD = Math.PI / 180

// Mesma convenção das texturas geradas em script/globe e da SphereGeometry do three.
export function toVector(lat, lon, radius = 1, target = new Vector3()) {
  const a = lat * RAD, b = lon * RAD
  return target.set(Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)).multiplyScalar(radius)
}

export function toLatLon({ x, y, z }) {
  const length = Math.hypot(x, y, z)
  return { lat: Math.asin(y / length) / RAD, lon: Math.atan2(-z, x) / RAD }
}

// Lê o canal vermelho de uma imagem como uma grade consultável por latitude e longitude.
export function createSampler(image) {
  const canvas = document.createElement("canvas")
  canvas.width = image.width
  canvas.height = image.height
  const context = canvas.getContext("2d", { willReadFrequently: true })
  context.drawImage(image, 0, 0)
  const { data, width, height } = context.getImageData(0, 0, image.width, image.height)
  return ({ lat, lon }) => {
    const x = Math.floor((lon / 360 + 0.5) * width + width) % width
    const y = Math.min(height - 1, Math.max(0, Math.floor((0.5 - lat / 180) * height)))
    return data[(y * width + x) * 4]
  }
}
