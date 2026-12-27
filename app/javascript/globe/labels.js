import { Vector3 } from "three"
import { toVector } from "globe/sphere"

// Nomes sobre o globo. Mostra os maiores primeiro e esconde o que colidir ou virar para trás.
export function createLabels(container, names, places) {
  const labels = [...names].map(([id, text]) => {
    const element = document.createElement("span")
    element.textContent = text
    container.append(element)
    return { id, element, anchor: toVector(places[id].lat, places[id].lon, 1.06), area: places[id].area, width: 0 }
  })
  const measure = () => labels.forEach((l) => { l.width = l.element.offsetWidth; l.height = l.element.offsetHeight })
  measure()
  document.fonts?.ready.then(measure)
  const moonLabel = document.createElement("span")
  moonLabel.textContent = "Luganenhum, a lua"
  container.append(moonLabel)
  const v = new Vector3(), eye = new Vector3()

  return ({ camera, width, height, left, right, labelsEnd = height, selected, hovered, moon }) => {
    eye.copy(camera.position)
    const distance = eye.length(), taken = []

    // O nome da lua aparece quando ela está de frente para o planeta ou ao lado dele.
    const orbit = moon || { position: v.set(0, 0, 1).clone(), visible: false }
    const behind = v.copy(orbit.position).normalize().dot(eye) < 0
    v.copy(orbit.position).project(camera)
    const mx = (v.x * 0.5 + 0.5) * width - moonLabel.offsetWidth / 2, my = (0.5 - v.y * 0.5) * height + (0.13 * height * 1.75) / distance + 6
    const moonShown = orbit.visible && !behind && mx > left && mx + moonLabel.offsetWidth < width
    moonLabel.style.opacity = moonShown ? 1 : 0
    moonLabel.style.transform = `translate(${mx.toFixed(1)}px, ${my.toFixed(1)}px)`
    if (moonShown) taken.push([mx - 6, my - 3, mx + moonLabel.offsetWidth + 6, my + moonLabel.offsetHeight + 3])
    const rank = (l) => (l.id === selected ? 9 : l.id === hovered ? 8 : l.id === 19 ? 7 : l.area)
    for (const label of [...labels].sort((a, b) => rank(b) - rank(a))) {
      const forced = label.id === selected || label.id === hovered
      const facing = v.copy(eye).sub(label.anchor).normalize().dot(label.anchor) > 0.25
      const bigEnough = Math.sqrt(label.area) * height / distance > 10
      v.copy(label.anchor).project(camera)
      const x = (v.x * 0.5 + 0.5) * width - label.width / 2, y = (0.5 - v.y * 0.5) * height - label.height / 2
      const box = [x - 6, y - 3, x + label.width + 6, y + label.height + 3]
      const free = !taken.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])
      const inside = x > Math.max(16, left) && x + label.width < width - Math.max(16, right) && y > 60 && y + label.height < labelsEnd
      const visible = facing && inside && (forced || (bigEnough && free))
      if (visible) taken.push(box)
      const strong = label.id === selected
      if (strong !== label.element.classList.contains("strong")) {
        label.element.classList.toggle("strong", strong)
        label.width = label.element.offsetWidth; label.height = label.element.offsetHeight
      }
      label.element.style.opacity = visible ? 1 : 0
      label.element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
    }
  }
}
