const atlas = document.querySelector("[data-atlas]")
if (atlas) start(atlas)

// Vistas: "" (planeta), número (domínio), "filmes" e "dominios" (índice).
async function start(root) {
  const $ = (selector) => root.querySelector(selector)
  const keyOf = (value) => (/^\d+$/.test(value) ? Number(value) : value)
  const isDomain = (key) => typeof key === "number"
  const articles = new Map([...root.querySelectorAll("[data-article]")].map((el) => [keyOf(el.dataset.article), el]))
  const navLinks = [...root.querySelectorAll(".bar nav a")]
  const urls = new Map([
    ...[...articles].map(([key, el]) => [key, el.dataset.url]),
    ...[...root.querySelectorAll(".bar a")].map((a) => [keyOf(a.dataset.goto), a.getAttribute("href")]),
  ])
  const titles = new Map([["dominios", "Territórios"], ...[...articles].map(([key, el]) => [key, el.dataset.name])])
  const detail = $("[data-detail]"), catalog = $("[data-catalog]"), stage = $("[data-stage]"), logo = $(".wordmark")
  let view = keyOf(root.dataset.view), globe = null

  const paint = () => {
    const color = articles.get(view)?.dataset.color
    color ? root.style.setProperty("--glow", color) : root.style.removeProperty("--glow")
    root.classList.toggle("chapter", Boolean(color))
    globe?.pause(view === "dominios")
    globe?.select(isDomain(view) ? view : null)
  }

  const show = (next, { push = true } = {}) => {
    const previous = view
    view = next
    root.dataset.view = view
    articles.forEach((el, key) => (el.hidden = key !== view))
    detail.hidden = !articles.has(view)
    detail.scrollTop = 0
    catalog.hidden = view !== "dominios"
    navLinks.forEach((a) => (a.dataset.goto === String(view) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")))
    document.title = titles.has(view) ? `${titles.get(view)} | Mundo Bélico` : "Mundo Bélico, o planeta de Guerras Secretas"
    if (push && urls.get(view) !== location.pathname) history.pushState({}, "", urls.get(view))
    const target = articles.get(view)?.querySelector("h1") ?? (view === "dominios" ? catalog.querySelector("h1") : navLinks.find((a) => a.offsetParent))
    if (previous !== view && push) target.focus({ preventScroll: true })
    paint()
  }

  root.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-goto]")
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    show(keyOf(link.dataset.goto))
  })
  // Passar o mouse em um vizinho acende o domínio no globo.
  detail.addEventListener("pointerover", (event) => globe?.hover(keyOf(event.target.closest("a[data-goto]")?.dataset.goto || "") || null))
  detail.addEventListener("pointerleave", () => globe?.hover(null))
  addEventListener("keydown", (event) => { if (event.key === "Escape" && view !== "") show("") })
  addEventListener("popstate", () => show([...urls].find(([, url]) => url === location.pathname)?.[0] ?? "", { push: false }))

  const normalize = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()
  $("[data-search]").addEventListener("input", (event) => {
    const query = normalize(event.target.value)
    let found = 0
    root.querySelectorAll("[data-text]").forEach((li) => { li.hidden = !li.dataset.text.includes(query); found += !li.hidden })
    $("[data-empty]").hidden = found > 0
  })

  const looks = [...root.querySelectorAll("[name=look]")]
  const fieldset = $(".look")
  const setLook = async (look) => {
    fieldset.setAttribute("aria-busy", "true")
    try {
      await globe.setLook(look)
      root.dataset.look = look
      root.querySelectorAll("img[src*='/pieces/']").forEach((img) => { img.src = img.getAttribute("src").replace(/globe\/\w+/, `globe/${look}`) })
      try { localStorage.setItem("visual", look) } catch { /* navegação privada: vale só nesta visita */ }
    } catch (error) {
      console.error(error)
    }
    looks.forEach((input) => (input.checked = input.value === root.dataset.look))
    fieldset.removeAttribute("aria-busy")
  }
  fieldset.addEventListener("change", (event) => setLook(event.target.value))

  root.querySelectorAll("[data-list] li").forEach((li) => li.style.setProperty("--tile", li.dataset.color))
  paint()

  const portrait = matchMedia("(max-width: 700px), (max-width: 1000px) and (orientation: portrait)")
  // Área em que o planeta deve caber. Valores negativos deixam que ele passe da borda da tela.
  const insets = () => {
    const w = stage.clientWidth, h = stage.clientHeight
    const underLogo = logo.offsetTop + logo.offsetHeight * 0.71
    if (portrait.matches) {
      return view === "" ? { left: -w * 0.04, right: -w * 0.04, top: underLogo, bottom: 348 } : { left: 0, right: 0, top: 52, bottom: h * 0.55, labelsEnd: h * 0.46 - 58 }
    }
    if (view === "") return { left: 0, right: 0, top: underLogo, bottom: -h * 0.1, labelsEnd: h - 84 }
    return { left: detail.offsetWidth, right: -w * 0.05, top: h * 0.02, bottom: -h * 0.03, labelsEnd: h - 84 }
  }

  try {
    const { createGlobe } = await import("globe/scene")
    let look = "filme"
    try { look = localStorage.getItem("visual") === "quadrinhos" ? "quadrinhos" : "filme" } catch { /* sem armazenamento, usa o padrão */ }
    globe = await createGlobe({
      stage, insets,
      names: new Map([...articles].filter(([key]) => isDomain(key)).map(([key, el]) => [key, el.dataset.name])),
      onSelect: (key) => show(key),
    })
    await setLook(look)
    if (root.dataset.look !== look || !globe.look()) throw new Error("texturas indisponíveis")
    $("[data-notice]").hidden = true
    $("[data-controls]").hidden = false
    stage.classList.add("ready")
    $(".zoom").addEventListener("click", (event) => {
      const by = event.target.closest("[data-zoom-by]")
      if (by) globe.zoom(Number(by.dataset.zoomBy))
    })
    paint()
  } catch (error) {
    console.error(error)
    $("[data-notice]").textContent = "Este navegador não conseguiu abrir o globo 3D. Abra Territórios para ver tudo em lista ou ative a aceleração de hardware."
  }
}
