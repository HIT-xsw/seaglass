import { palette, Scene } from './core'
type Mark = { node: Element; range: Range | null; valid: boolean; top: number; monitor: MutationObserver }
function mount() {
  const win = window as any
  if (win.__seaglassV1) {
    return
  }
  win.__seaglassV1 = true
  const url = chrome.runtime.getURL('studio.html')
  const holder = document.createElement('div')
  holder.id = 'seaglass-workspace-root'
  const shadow = holder.attachShadow({ mode: 'closed' })
  const sheet = document.createElement('style'),
    frame = document.createElement('iframe'),
    tab = document.createElement('button')
  frame.title = '汐页 · AI 工作空间'
  frame.allow = 'clipboard-write'
  frame.referrerPolicy = 'no-referrer'
  tab.title = '打开汐页'
  tab.ariaLabel = tab.title
  tab.textContent = '汐'
  const style = document.createElement('style')
  style.textContent =
    ':host{all:initial!important;position:fixed!important;z-index:2147483600!important;inset:0!important;pointer-events:none!important}iframe{position:absolute;inset-block:0;width:min(100%,var(--w));height:100%;pointer-events:auto;background:#f2f7f6;border:0;box-shadow:0 0 0 1px #16374825,0 10px 38px #0c304927;color-scheme:normal}button{pointer-events:auto;position:absolute;top:68%;width:40px;height:46px;font:600 17px system-ui;color:white;background:#066560;border:1px solid #fff8;border-radius:16px;box-shadow:0 4px 18px #1234;cursor:pointer}button:hover{transform:translateY(-3px)}[hidden]{display:none!important}'
  const grip = document.createElement('div')
  grip.setAttribute('role', 'separator')
  grip.tabIndex = 0
  grip.ariaOrientation = 'vertical'
  grip.ariaLabel = '调整汐页宽度'
  grip.title = '拖动调整宽度，或使用左右方向键'
  style.textContent +=
    'iframe[data-resizing]{pointer-events:none!important}[role=separator]{position:absolute;top:0;bottom:0;width:10px;background:none;touch-action:none;pointer-events:auto;cursor:ew-resize;outline:none}[role=separator]:before{content:"";position:absolute;inset:calc(50% - 23px) 3px;border-radius:4px;background:#6990987a}[role=separator]:hover:before,[role=separator]:focus-visible:before{background:#197a76}'
  shadow.append(style, frame, tab, grip)
  function drag(px: number, save = false) {
    if (!visual || expanded || !hold) return
    const panel = Math.max(360, Math.min(620, innerWidth - 760, Math.round(px / 4) * 4))
    visual = { ...visual, panel }
    mode()
    if (save) send({ type: 'width', panel })
  }
  let dragging = false
  grip.onpointerdown = (e) => {
    if (hold && e.button === 0) {
      e.preventDefault()
      grip.focus()
      dragging = true
      frame.dataset.resizing = ''
      grip.setPointerCapture(e.pointerId)
    }
  }
  grip.onpointermove = (e) => {
    if (grip.hasPointerCapture(e.pointerId))
      drag(visual?.dock === 'left' ? e.clientX : innerWidth - e.clientX)
  }
  grip.onpointerup = (e) => {
    if (dragging) {
      dragging = false
      delete frame.dataset.resizing
      drag(visual?.dock === 'left' ? e.clientX : innerWidth - e.clientX, true)
    }
  }
  grip.onlostpointercapture = () => {
    if (dragging && visual) drag(visual.panel, true)
    dragging = false
    delete frame.dataset.resizing
  }
  grip.onkeydown = (e) => {
    if (visual && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      drag(visual.panel + ((e.key === 'ArrowRight') === (visual.dock === 'left') ? 12 : -12), true)
    }
  }
  let open = false,
    expanded = false,
    ready = false,
    port: MessagePort | undefined,
    path = location.pathname,
    temporary = location.search.includes('temporary-chat'),
    epoch = 0,
    stopped = false,
    handshake = false
  let visual: Scene | undefined,
    decorated = true,
    hold = true,
    reduced = false,
    resume = false
  function account() {
    const node = document.querySelector<HTMLElement>(
      '[data-testid="accounts-profile-button"],[data-testid="profile-button"]',
    )
    if (!node) return ''
    const value = node.dataset.userId || node.dataset.accountId
    if (value && /^[a-zA-Z0-9_-]{6,160}$/.test(value)) return 'id:' + value
    const image = node.querySelector<HTMLImageElement>('img[src]')
    if (!image || !image.src.startsWith('https:')) return ''
    const u = new URL(image.src)
    return u.pathname.length >= 30 && !/default|placeholder/i.test(u.pathname)
      ? 'profile:' + u.origin + u.pathname
      : ''
  }
  let person = account()
  const narrow = () => innerWidth - (visual?.panel ?? 436) < 760
  function resize() {
    if (narrow() && open && !expanded) {
      resume = true
      open = false
    }
    if (!narrow() && resume) {
      resume = false
      open = true
    }
    mode()
  }
  const marks = new Map<string, Mark>()
  function send(data: object) {
    port?.postMessage({ ...data, epoch })
  }
  function clear() {
    for (const mark of marks.values()) mark.monitor.disconnect()
    marks.clear()
  }
  function route() {
    return person && !temporary && /^\/(?:g\/[^/]+\/)?c\/[a-zA-Z0-9-]{12,}\/?$/.test(path)
      ? person + '|' + path.split('/').filter(Boolean).at(-1)
      : undefined
  }
  function mode() {
    if (stopped) return
    const side = visual?.dock ?? 'right',
      w = visual?.panel ?? 436
    const wide = innerWidth - w >= 760 && !expanded && open
    frame.hidden = !open
    tab.hidden = open
    grip.hidden = !wide || !hold
    grip.style.cssText = side + ':' + (w - 5) + 'px'
    grip.setAttribute('aria-valuenow', String(w))
    grip.setAttribute('aria-valuemin', '360')
    grip.setAttribute('aria-valuemax', String(Math.min(620, innerWidth - 760)))
    const compact = open && !wide && !expanded
    frame.style.cssText =
      '--w:' +
      (expanded ? '100%' : w + 'px') +
      ';' +
      side +
      ':0' +
      (compact ? ';height:clamp(205px, 62dvh, calc(100dvh - 170px));border-radius:0 0 18px 18px' : '')
    tab.style.cssText =
      side +
      ':8px;top:33%;' +
      (visual
        ? 'background:' +
          palette(visual.theme).accent +
          ';color:' +
          (visual.theme.color === 2 ? '#102d40' : 'white')
        : '')
    const layout = wide
      ? 'html[data-seaglass] body{width:calc(100vw - ' +
        w +
        'px)!important;margin-' +
        side +
        ':' +
        w +
        'px!important;max-width:none!important}html[data-seaglass] :is(#thread-bottom-container, #thread-bottom){max-width:100%!important}'
      : ''
    const s = visual
    let css = ''
    if (s && decorated) {
      const t = s.theme,
        dark = t.color === 2,
        ink = dark ? '#e2efff' : ['#213d42', '#472f39', '', '#2d3a31'][t.color],
        bg = dark ? '#15273b' : ['#f6faf9', '#fffbf8', '', '#f5f6f1'][t.color]
      const face =
        t.face === 'song'
          ? '"Noto Serif SC","Songti SC",SimSun,serif'
          : t.face === 'hei'
            ? '"Microsoft YaHei","PingFang SC",sans-serif'
            : 'system-ui,sans-serif'
      const accent = palette(t).accent
      const code =
        t.code === 'mono'
          ? 'Consolas,"SFMono-Regular",monospace'
          : t.code === 'courier'
            ? '"Courier New",monospace'
            : 'ui-monospace,monospace'
      css =
        'html[data-seaglass] main :is([data-message-author-role="assistant"],[data-message-author-role="user"]){--sg-accent:' +
        accent +
        '}' +
        'html[data-seaglass] main [data-message-author-role="assistant"] .markdown{font-family:' +
        face +
        '!important;font-size:' +
        t.size +
        'px!important;line-height:' +
        t.spacing +
        '!important;color:' +
        ink +
        '!important;background:' +
        bg +
        '!important;border-radius:15px;padding:clamp(10px,1.5vw,22px);overflow-wrap:anywhere}' +
        'html[data-seaglass] main [data-message-author-role="assistant"] .markdown :is(p,li,td,th,h1,h2,h3,h4,strong,em){color:inherit!important;line-height:inherit}' +
        'html[data-seaglass] main [data-message-author-role="assistant"] .markdown a{color:' +
        accent +
        '!important;text-decoration:underline}' +
        'html[data-seaglass] main [data-message-author-role="assistant"] .markdown :is(pre,table){overflow:auto;max-width:100%}' +
        'html[data-seaglass] main [data-message-author-role="assistant"] .markdown :is(code,pre){font-family:' +
        code +
        '!important}' +
        'html[data-seaglass] main [data-message-author-role="assistant"] .markdown pre{background:#172431!important;color:#eef6f9!important}' +
        'html[data-seaglass] main article [class*="thread-content-max-width"]{max-width:min(100%,' +
        t.lineWidth +
        'px)!important}' +
        'html[data-seaglass] main [data-message-author-role="user"] .user-message-bubble-color{border-inline-start:3px solid ' +
        accent +
        '!important}'
    }
    document.documentElement.setAttribute('data-seaglass', '')
    sheet.textContent = layout + css
    if (ready)
      send({
        type: 'display',
        expanded,
        overlay: open && !wide,
        article: !!document.querySelector('main [data-message-author-role]'),
      })
  }
  function toggle(v: boolean) {
    resume = false
    open = v
    if (!v) expanded = false
    mode()
    if (open) frame.focus()
  }
  function mark(id: string) {
    const r = document.getSelection()
    let range: Range | null = null,
      node: Element | null = null
    if (r && !r.isCollapsed && r.rangeCount) {
      range = r.getRangeAt(0).cloneRange()
      const c = range.startContainer
      node = c.nodeType === 1 ? (c as Element) : c.parentElement
      if (!node?.closest('main [data-message-author-role]')) {
        node = null
        range = null
      }
    }
    if (!node) {
      const left = visual?.dock === 'left' ? visual.panel : 0,
        x = left + (innerWidth - (visual?.panel || 436)) / 2
      const candidates = [
        ...document.querySelectorAll(
          'main [data-message-author-role] :is(p,li,pre,h1,h2,h3), main [data-message-author-role]',
        ),
      ]
      const inView = candidates
        .map((n) => ({ n, r: n.getBoundingClientRect() }))
        .filter(({ r }) => r.width && r.bottom >= 65 && r.top < innerHeight - 48)
      inView.sort((a, b) => Math.abs(a.r.top - innerHeight * 0.32) - Math.abs(b.r.top - innerHeight * 0.32))
      node =
        document
          .elementFromPoint(x, innerHeight * 0.32)
          ?.closest('main [data-message-author-role] :is(p,li,pre,h1,h2,h3)') ??
        inView[0]?.n ??
        null
    }
    if (!node || !node.isConnected || !id || marks.size >= 80 || expanded)
      return send({
        type: 'error',
        message: expanded ? '先收回全屏，再标记原网页。' : '没有可定位的消息，或已达到 80 个标记。',
      })
    const rect = range?.getBoundingClientRect() ?? node.getBoundingClientRect()
    const monitor = new MutationObserver(() => {
      let it = marks.get(id)
      if (it) {
        it.valid = false
        send({ type: 'stale', id })
      }
      monitor.disconnect()
    })
    monitor.observe(node, { childList: true, subtree: true, characterData: true })
    marks.set(id, { node, range, top: rect.top, valid: true, monitor })
    send({ type: 'marked', id })
  }
  function back(id: string) {
    const m = marks.get(id)
    if (
      !m ||
      !m.valid ||
      !m.node.isConnected ||
      m.monitor.takeRecords().length ||
      !m.node.getClientRects().length ||
      (m.range && m.range.collapsed)
    ) {
      if (m) m.valid = false
      return send({ type: 'stale', id, clicked: true })
    }
    const target = m.node,
      wasFull = expanded
    if (wasFull) {
      expanded = false
      mode()
    }
    if (innerWidth - (visual?.panel || 436) < 560) toggle(false)
    target.scrollIntoView({ block: 'center', behavior: 'instant' })
    const rect = m.range?.getBoundingClientRect() ?? target.getBoundingClientRect()
    let box = target.parentElement
    while (
      box &&
      (box.scrollHeight <= box.clientHeight || !/(scroll|auto)/.test(getComputedStyle(box).overflowY))
    )
      box = box.parentElement
    const delta = rect.top - Math.min(innerHeight * 0.6, Math.max(88, m.top))
    if (box) box.scrollTop += delta
    else scrollBy({ top: delta, behavior: 'instant' })
    if (!reduced && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      target.animate(
        [
          { outline: '2px solid #289287', outlineOffset: '4px' },
          { outline: '2px solid transparent', outlineOffset: '8px' },
        ],
        { duration: 1400 },
      )
    send({ type: 'returned', id })
  }
  function destroy() {
    stopped = true
    sheet.remove()
    holder.remove()
    clear()
    port?.close()
    document.documentElement.removeAttribute('data-seaglass')
    window.removeEventListener('resize', resize)
    window.removeEventListener('keydown', keys, true)
    window.clearInterval(timer)
    window.clearTimeout(handshakeTimeout)
    win.navigation?.removeEventListener('currententrychange', routeCheck)
    if (chrome.runtime?.id) chrome.runtime.onMessage.removeListener(onMessage)
    delete win.__seaglassV1
  }
  function routeCheck() {
    if (!chrome.runtime?.id) {
      destroy()
      return
    }
    for (const [id, m] of marks)
      if (m.valid && !m.node.isConnected) {
        m.valid = false
        m.monitor.disconnect()
        send({ type: 'stale', id })
      }
    const owner = account()
    if (
      location.pathname !== path ||
      owner !== person ||
      temporary !== location.search.includes('temporary-chat')
    ) {
      path = location.pathname
      person = owner
      temporary = location.search.includes('temporary-chat')
      epoch++
      clear()
      visual = undefined
      mode()
      if (ready) send({ type: 'route', chat: route() })
    }
  }
  function onEvent({ data: m }: MessageEvent) {
    routeCheck()
    if (!m || m.epoch !== epoch || stopped) return
    if (m.type === 'visual') {
      handshake = true
      visual = dragging && visual ? { ...m.scene, panel: visual.panel } : m.scene
      decorated = m.decorated
      hold = m.hold
      reduced = m.motion
      mode()
    }
    if (m.type === 'dismiss') toggle(false)
    if (m.type === 'disable') destroy()
    if (m.type === 'expand') {
      expanded = !expanded
      mode()
    }
    if (m.type === 'mark') mark(m.id)
    if (m.type === 'back') back(m.id)
    if (m.type === 'clear') clear()
    if (m.type === 'forget') {
      marks.get(m.id)?.monitor.disconnect()
      marks.delete(m.id)
    }
  }
  function keys(e: KeyboardEvent) {
    if (
      !open ||
      !hold ||
      e.isComposing ||
      e.repeat ||
      !visual ||
      !e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      document.querySelector('dialog[open],[role=dialog][aria-modal=true]')
    )
      return
    const t = e.composedPath()[0] as HTMLElement
    if (t?.closest?.('input,textarea,select,[contenteditable=true],[role=dialog]')) return
    const combo = 'Alt+' + e.key.toUpperCase()
    if (Object.values(visual.keys).includes(combo)) {
      e.preventDefault()
      send({ type: 'key', combo })
    }
  }
  const token = crypto.randomUUID()
  frame.onload = () => {
    const ch = new MessageChannel()
    port?.close()
    port = ch.port1
    port.onmessage = onEvent
    frame.contentWindow?.postMessage({ token }, new URL(url).origin, [ch.port2])
    ready = true
    send({ type: 'route', chat: route() })
    mode()
  }
  frame.src = url + '#embed=' + token
  tab.onclick = () => toggle(true)
  document.documentElement.append(holder)
  document.head.append(sheet)
  open = false
  mode()
  const timer = window.setInterval(routeCheck, 400)
  win.navigation?.addEventListener('currententrychange', routeCheck)
  const handshakeTimeout = window.setTimeout(() => {
    if (handshake || stopped) return
    const requested = open
    destroy()
    if (requested && chrome.runtime?.id) void chrome.runtime.sendMessage({ type: 'newstudio' })
  }, 5500)
  function onMessage(m: any) {
    if (m.type === 'seaglass-open') toggle(!open)
    if (m.type === 'revoke') destroy()
  }
  chrome.runtime.onMessage.addListener(onMessage)
  window.addEventListener('resize', resize)
  window.addEventListener('keydown', keys, true)
}
if (location.origin === 'https://chatgpt.com' && window === top) mount()
