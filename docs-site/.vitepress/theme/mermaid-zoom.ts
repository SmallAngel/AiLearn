/**
 * 给 mermaid 流程图加「缩放 / 拖拽 / 全屏」操作栏
 *
 * mermaid 是异步渲染的，切换路由、切换明暗主题时还会重新生成 svg，
 * 所以不直接绑定事件，而是用 MutationObserver 监听 DOM：
 * 发现某个 .mermaid 容器里出现了新的 svg，就补一套操作栏。
 */

const MIN_SCALE = 0.4
const MAX_SCALE = 4
const STEP = 0.25

const ICONS = {
  out: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="6.8" cy="6.8" r="4.3"/><path d="M10 10 14 14M4.6 6.8h4.4"/></svg>',
  in: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="6.8" cy="6.8" r="4.3"/><path d="M10 10 14 14M4.6 6.8h4.4M6.8 4.6v4.4"/></svg>',
  reset:
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8a5 5 0 1 0 1.6-3.7"/><path d="M3 3v3.2h3.2"/></svg>',
  full: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2H2v4M10 2h4v4M6 14H2v-4M10 14h4v-4"/></svg>',
}

interface ZoomState {
  scale: number
  x: number
  y: number
}

function enhance(box: HTMLElement, svg: SVGSVGElement) {
  // 主题切换等场景会重新渲染，先把上一次的操作栏清掉
  box.querySelector('.diagram-actions')?.remove()
  box.classList.add('mermaid-zoom')

  const state: ZoomState = { scale: 1, x: 0, y: 0 }

  const actions = document.createElement('div')
  actions.className = 'diagram-actions'
  actions.innerHTML = `
    <button type="button" data-act="out" title="缩小" aria-label="缩小">${ICONS.out}</button>
    <span class="diagram-zoom-pct">100%</span>
    <button type="button" data-act="in" title="放大" aria-label="放大">${ICONS.in}</button>
    <button type="button" data-act="reset" title="重置为 100%" aria-label="重置">${ICONS.reset}</button>
    <button type="button" data-act="full" title="全屏（Esc 退出）" aria-label="全屏">${ICONS.full}</button>
  `
  box.appendChild(actions)

  const pct = actions.querySelector('.diagram-zoom-pct') as HTMLElement

  const apply = () => {
    svg.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.scale})`
    pct.textContent = `${Math.round(state.scale * 100)}%`
  }

  const zoomBy = (delta: number) => {
    state.scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, state.scale + delta))
    apply()
  }

  // ---- 操作栏 ----
  actions.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest('button')
    if (!btn) return
    switch (btn.dataset.act) {
      case 'in':
        zoomBy(STEP)
        break
      case 'out':
        zoomBy(-STEP)
        break
      case 'reset':
        state.scale = 1
        state.x = 0
        state.y = 0
        apply()
        break
      case 'full':
        if (document.fullscreenElement) void document.exitFullscreen()
        else void box.requestFullscreen()
        break
    }
  })

  // ---- 拖拽平移 ----
  let dragging = false
  let lastX = 0
  let lastY = 0

  box.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('.diagram-actions')) return
    dragging = true
    lastX = e.clientX
    lastY = e.clientY
    box.classList.add('is-panning')
    box.setPointerCapture(e.pointerId)
  })

  box.addEventListener('pointermove', (e) => {
    if (!dragging) return
    state.x += e.clientX - lastX
    state.y += e.clientY - lastY
    lastX = e.clientX
    lastY = e.clientY
    apply()
  })

  const stopDrag = () => {
    dragging = false
    box.classList.remove('is-panning')
  }
  box.addEventListener('pointerup', stopDrag)
  box.addEventListener('pointercancel', stopDrag)

  // ---- Ctrl + 滚轮缩放；全屏下直接滚轮缩放 ----
  box.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !document.fullscreenElement) return
      e.preventDefault()
      zoomBy(e.deltaY < 0 ? 0.15 : -0.15)
    },
    { passive: false }
  )
}

const enhanced = new WeakMap<HTMLElement, SVGSVGElement>()

function scan() {
  document.querySelectorAll<HTMLElement>('.mermaid').forEach((box) => {
    const svg = box.querySelector('svg')
    if (!svg) return
    if (enhanced.get(box) === svg) return // 同一个 svg 只挂一次
    enhanced.set(box, svg)
    enhance(box, svg)
  })
}

let scheduled = false
function schedule() {
  if (scheduled) return
  scheduled = true
  requestAnimationFrame(() => {
    scheduled = false
    scan()
  })
}

/** 在主题的 enhanceApp 里调用一次即可 */
export function setupMermaidZoom() {
  if (typeof window === 'undefined') return
  const flag = '__mermaidZoomReady'
  if ((window as unknown as Record<string, unknown>)[flag]) return
  ;(window as unknown as Record<string, unknown>)[flag] = true

  schedule()
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true })
}
