import * as THREE from "three"
import { OrbitControls } from "three-orbit-controls"
import { createSampler, toLatLon, toVector } from "globe/sphere"
import { createCastle, createFloatingRock, createKnowhere, createProps, createShield } from "globe/props"
import { createLabels } from "globe/labels"

const RELIEF = 0.11, SEA_LEVEL = 0.3
const SHIELD = 41, DOOMSTADT = 19, WEIRDWORLD = 10, MANHATTAN = 20
const elevation = (value) => 1 + (value - SEA_LEVEL) * RELIEF

export async function createGlobe({ stage, names, moonName, insets, onSelect }) {
  const canvas = stage.querySelector("canvas")
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.1

  const loader = new THREE.TextureLoader().setPath("/globe/")
  const [domains, geography] = await Promise.all([
    loader.loadAsync("domains.png"),
    fetch("/globe/places.json").then((response) => { if (!response.ok) throw new Error("places.json"); return response.json() }),
  ])
  domains.minFilter = domains.magFilter = THREE.NearestFilter
  domains.generateMipmaps = false
  const domainAt = createSampler(domains.image)
  const places = { ...geography.places, [SHIELD]: { lat: geography.shieldLat, lon: 0, area: 0.012 } }

  // Cada visual tem o próprio jogo de texturas, baixado só quando alguém o escolhe.
  const looks = {}
  const loadLook = (name) => (looks[name] ??= (async () => {
    const names = ["color.webp", "normal.webp", "height.png", "clouds.webp", ...(name === "filme" ? ["lights.webp"] : [])]
    const [color, normal, height, clouds, lights = null] = await Promise.all(names.map((file) => loader.loadAsync(`${name}/${file}`)))
    color.colorSpace = clouds.colorSpace = THREE.SRGBColorSpace
    color.anisotropy = normal.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    return { color, normal, height, clouds, lights }
  })().catch((error) => { delete looks[name]; throw error }))

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30)
  const ambient = new THREE.HemisphereLight("#cfe6db", "#14352a", 0.8)
  scene.add(camera, ambient)
  const sun = new THREE.DirectionalLight("#ffe9c4", 4.1)
  sun.position.set(-3.2, 2.6, 0.2)
  camera.add(sun, sun.target)
  sun.target.position.set(0, 0, -4)

  // O planeta. O shader esmaece os outros domínios quando um está escolhido.
  const blank = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1)
  blank.needsUpdate = true
  const sunDirection = new THREE.Vector3(-1, 0.6, 0.2).normalize()
  const focus = { uLights: { value: blank }, uMovie: { value: 1 }, uSun: { value: sunDirection }, uDomains: { value: domains }, uSelected: { value: 0 }, uHovered: { value: 0 }, uFocus: { value: 0 } }
  const land = new THREE.MeshStandardMaterial({
    map: blank, normalMap: blank, normalScale: new THREE.Vector2(0.65, 0.65),
    displacementMap: blank, displacementScale: RELIEF, displacementBias: -SEA_LEVEL * RELIEF, roughness: 0.95,
  })
  land.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, focus)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D uDomains, uLights; uniform vec3 uSun; uniform float uSelected, uHovered, uFocus, uMovie;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        float domain = floor(texture2D(uDomains, vMapUv).r * 255.0 + 0.5);
        float chosen = 1.0 - step(0.5, abs(domain - uSelected));
        float hovered = 1.0 - step(0.5, abs(domain - uHovered));
        float gray = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.17, 0.14) * (0.35 + gray), uFocus * 0.86 * (1.0 - max(chosen, hovered)));
        diffuseColor.rgb *= 1.0 + 0.28 * hovered * step(0.5, domain);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = domain < 0.5 ? mix(0.42, 0.85, uMovie) : roughnessFactor;")
      .replace("#include <opaque_fragment>", `
        // Filme: borda ciano no lado do sol; cidades e fendas verdes acesas na sombra.
        vec3 ground = normalize(vNormal);
        float day = smoothstep(-0.12, 0.35, dot(ground, uSun));
        float limb = pow(1.0 - clamp(dot(ground, normalize(vViewPosition)), 0.0, 1.0), 2.6);
        vec3 glow = texture2D(uLights, vMapUv).rgb;
        float spot = max(chosen, hovered) * step(0.5, domain);
        vec3 film = vec3(0.16, 0.72, 0.95) * limb * day * 1.5
          + vec3(1.0, 0.42, 0.12) * glow.r * (1.0 - day) * 1.5
          + vec3(0.12, 1.0, 0.35) * glow.g * (0.35 + 0.65 * (1.0 - day)) * 0.9
          + diffuseColor.rgb * spot * 0.3;
        outgoingLight += film * uMovie * (1.0 - 0.75 * uFocus * (1.0 - spot));
        #include <opaque_fragment>`)
  }
  const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 512, 256), land)
  scene.add(planet)

  const sky = new THREE.Mesh(new THREE.SphereGeometry(1.085, 96, 48), new THREE.MeshStandardMaterial({ map: blank, transparent: true, depthWrite: false, opacity: 0.5, roughness: 1 }))
  sky.renderOrder = 2
  scene.add(sky)

  const haze = new THREE.Mesh(new THREE.SphereGeometry(1.13, 96, 48), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide,
    vertexShader: "varying vec3 vN; varying vec3 vP; void main() { vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = normalize(p.xyz); gl_Position = projectionMatrix * p; }",
    uniforms: { uGlow: { value: new THREE.Color(0.36, 0.86, 0.58) }, uSun: focus.uSun, uMovie: focus.uMovie },
    fragmentShader: `uniform vec3 uGlow, uSun; uniform float uMovie; varying vec3 vN; varying vec3 vP;
      void main() {
        float a = pow(clamp(dot(normalize(vN), vP) * 1.9, 0.0, 1.0), 2.2);
        float day = smoothstep(-0.35, 0.75, dot(normalize(vN), uSun));
        // Do lado da luz a borda é ciano por dentro e verde por fora.
        vec3 film = mix(vec3(0.05, 0.75, 0.25), vec3(0.25, 0.95, 1.0), smoothstep(0.1, 0.6, a));
        gl_FragColor = vec4(mix(uGlow, film, uMovie), a * mix(0.6, 1.25 * day, uMovie));
      }`,
  }))
  scene.add(haze)

  const shield = createShield(geography.shieldLat)
  scene.add(shield.group)
  // Cidades, árvores, castelo e ilhas flutuantes só existem no visual dos quadrinhos.
  const comic = new THREE.Group()
  const floating = []
  comic.visible = false
  scene.add(comic)
  const buildComic = (height) => {
    const heightAt = createSampler(height), surface = (at) => elevation(heightAt(at) / 255)
    comic.add(createProps({ places: geography.places, domainAt, surface, focus }), createCastle(places[DOOMSTADT], surface(places[DOOMSTADT])))
    const weird = places[WEIRDWORLD], attilan = places[MANHATTAN]
    floating.push(
      createFloatingRock(weird, 1.13, 0.03, "#d986b0"),
      createFloatingRock({ lat: weird.lat + 4, lon: weird.lon - 7 }, 1.1, 0.018, "#58b3ab"),
      createFloatingRock({ lat: weird.lat - 4, lon: weird.lon + 6 }, 1.11, 0.014, "#d986b0"),
      createFloatingRock({ lat: attilan.lat + 1.5, lon: attilan.lon }, 1.15, 0.018, "#c9d3d6"),
    )
    comic.add(...floating)
  }
  const knowhere = createKnowhere()
  knowhere.scale.setScalar(0.085)
  knowhere.material.transparent = true
  const moon = new THREE.Vector3()
  comic.add(knowhere)

  const controls = new OrbitControls(camera, canvas)
  Object.assign(controls, { enablePan: false, enableDamping: true, dampingFactor: 0.07, rotateSpeed: 0.45, zoomSpeed: 0.7, minDistance: 1.75, maxDistance: 13, autoRotateSpeed: 0.35 })
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
  controls.autoRotate = !calm

  const size = { width: 1, height: 1 }
  let home = 4.4, shift = { x: 0, y: 0 }, paused = false, flight = null, selected = null, hovered = null
  const targetShift = () => { const { left, right, top, bottom } = insets(); return { x: (right - left) / 2, y: (bottom - top) / 2 } }
  // Distância em que o planeta ocupa a área livre da vista atual.
  const fit = () => {
    const { left, right, top, bottom } = insets()
    const share = Math.max(0.1, Math.min(size.width - left - right, size.height - top - bottom) / size.height)
    home = THREE.MathUtils.clamp(1.07 / Math.sin(Math.atan(share * Math.tan((camera.fov * Math.PI) / 360))), 2.6, 12)
  }
  const resize = () => {
    size.width = stage.clientWidth || 1
    size.height = stage.clientHeight || 1
    renderer.setSize(size.width, size.height, false)
    camera.aspect = size.width / size.height
    const before = home
    fit()
    if (camera.position.lengthSq() > 0) camera.position.multiplyScalar(home / before)
    camera.updateProjectionMatrix()
  }
  resize()
  shift = targetShift()
  toVector(14, 4, home * (calm ? 1 : 1.5), camera.position)
  new ResizeObserver(resize).observe(stage)

  const fly = (direction, distance) => {
    const from = camera.position.clone().normalize(), start = camera.position.length()
    const a = toLatLon(from), b = toLatLon(direction)
    const turn = ((b.lon - a.lon + 540) % 360) - 180
    flight = { time: 0, step: (t) => toVector(a.lat + (b.lat - a.lat) * t, a.lon + turn * t, start + (distance - start) * t, camera.position) }
    if (calm) { flight.step(1); flight = null }
  }
  const select = (id) => {
    selected = id
    fit()
    if (id) {
      controls.autoRotate = false
      const { lat, lon, area } = places[id]
      const close = id === SHIELD ? 1 : Math.min(1, 0.72 + Math.sqrt(area) * 1.1)
      fly(toVector(Math.max(-58, Math.min(62, lat - 6)), lon), Math.max(2.3, home * close))
    } else fly(camera.position.clone(), home)
  }
  const hover = (id) => { if (id === hovered) return; hovered = id }

  const pointer = new THREE.Vector2(), ray = new THREE.Raycaster(), ball = new THREE.Sphere(new THREE.Vector3(), 1.02), hit = new THREE.Vector3()
  const pick = (event) => {
    const box = canvas.getBoundingClientRect()
    pointer.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2)
    ray.setFromCamera(pointer, camera)
    if (!ray.ray.intersectSphere(ball, hit)) return null
    const at = toLatLon(hit)
    if (Math.abs(at.lat - geography.shieldLat) < 2) return SHIELD
    return domainAt(at) || null
  }
  let pressed = null
  canvas.addEventListener("pointerdown", (event) => { pressed = [event.clientX, event.clientY]; controls.autoRotate = false; flight = null })
  canvas.addEventListener("wheel", () => { flight = null }, { passive: true })
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || event.buttons) return
    hover(pick(event))
    canvas.classList.toggle("pointing", Boolean(hovered))
  })
  canvas.addEventListener("pointerleave", () => hover(null))
  canvas.addEventListener("pointerup", (event) => {
    const still = pressed && Math.hypot(event.clientX - pressed[0], event.clientY - pressed[1]) < 6
    pressed = null
    const id = still && pick(event)
    if (id) onSelect(id)
  })

  let look = null
  const setLook = async (name) => {
    const set = await loadLook(name)
    if (name === "quadrinhos" && !comic.getObjectByName("built")) { buildComic(set.height.image); comic.add(Object.assign(new THREE.Object3D(), { name: "built" })) }
    look = name
    const movie = name === "filme"
    land.map = set.color
    land.normalMap = set.normal
    land.displacementMap = set.height
    land.normalScale.setScalar(movie ? 0.7 : 0.65)
    land.displacementScale = RELIEF * (movie ? 0.7 : 1)
    land.displacementBias = -SEA_LEVEL * land.displacementScale
    sun.color.set(movie ? "#fff6ea" : "#ffe9c4")
    sky.material.map = set.clouds
    focus.uLights.value = set.lights ?? blank
    focus.uMovie.value = movie ? 1 : 0
    comic.visible = !movie
  }

  const updateLabels = createLabels(stage.querySelector("[data-labels]"), names, moonName, places)
  const clock = new THREE.Clock(), gold = new THREE.Color("#e8a317"), black = new THREE.Color(0)
  const lightAim = new THREE.Vector3()
  let elapsed = 0
  renderer.setAnimationLoop(() => {
    const delta = Math.min(clock.getDelta(), 0.05)
    if (paused || !look) return
    if (!calm) elapsed += delta
    if (flight) {
      flight.time = Math.min(1, flight.time + delta / 1.3)
      const t = flight.time
      flight.step(t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
      if (t === 1) flight = null
    }
    controls.update(delta)

    const ease = calm ? 1 : 1 - Math.exp(-delta * 6)
    const aim = targetShift()
    shift.x += (aim.x - shift.x) * ease
    shift.y += (aim.y - shift.y) * ease
    camera.setViewOffset(size.width, size.height, shift.x, shift.y, size.width, size.height)
    focus.uFocus.value += ((selected ? 1 : 0) - focus.uFocus.value) * ease
    if (selected) focus.uSelected.value = selected
    focus.uHovered.value = hovered || -1
    shield.material.emissive.copy(selected === SHIELD || hovered === SHIELD ? gold : black)
    shield.material.emissiveIntensity = 0.35
    // No filme o muro só aparece quando alguém procura por ele.
    shield.group.visible = look !== "filme" || selected === SHIELD || hovered === SHIELD

    // A luz do filme vem de trás; ao abrir um domínio ela gira para iluminá-lo.
    const movie = look === "filme"
    const open = focus.uFocus.value
    lightAim.set(-3.2, 2.6, 4.2)
    if (movie) lightAim.set(-3.2 + open * 0.6, 2.3, 0.75 + open * 2.9)
    sunDirection.lerp(lightAim.normalize(), ease).normalize()
    sun.position.copy(sun.target.position).addScaledVector(sunDirection, 5)
    sun.intensity = movie ? 6 : 4.1
    ambient.intensity = movie ? 0.1 + open * 0.5 : 0.8

    sky.rotation.y = elapsed * 0.006
    sky.material.opacity = THREE.MathUtils.smoothstep(camera.position.length(), 2.2, 3.6) * (movie ? 0.95 - open * 0.8 : 0.5 - open * 0.38)
    floating.forEach((rock, i) => rock.position.setLength((rock.userData.radius ??= rock.position.length()) + Math.sin(elapsed * 0.8 + i) * 0.004))
    const orbit = elapsed * 0.05 + 0.9
    knowhere.position.set(Math.cos(orbit) * 1.5, 0.52, -Math.sin(orbit) * 1.5)
    knowhere.lookAt(camera.position)
    // Com a ficha aberta, a lua some antes de passar por trás do texto.
    const { left } = insets(), moonX = (moon.copy(knowhere.position).project(camera).x * 0.5 + 0.5) * size.width
    knowhere.material.opacity = left > 0 ? THREE.MathUtils.smoothstep(moonX - left, 40, 90) : 1
    knowhere.visible = knowhere.material.opacity > 0

    renderer.render(scene, camera)
    camera.updateMatrixWorld()
    updateLabels({ camera, ...size, ...insets(), selected, hovered, moon: comic.visible && knowhere })
  })

  return {
    select, hover, setLook,
    look: () => look,
    pause: (value) => { paused = value },
    zoom: (factor) => {
      controls.autoRotate = false
      fly(camera.position.clone(), THREE.MathUtils.clamp(camera.position.length() * factor, controls.minDistance, controls.maxDistance))
    },
  }
}
