import { Library, emptyLib, parseScene } from './core'
export const embedded = location.protocol === 'chrome-extension:' && location.hash.startsWith('#embed=')
export const extension = location.protocol === 'chrome-extension:'
export const mcp = window.top !== window && !embedded
export type Material = { text?: string; a?: string; b?: string }
export type Handler = (data: any) => void
export const hostOrigin = 'https://chatgpt.com/*'
const KEY = 'seaglass-v1'
export const uid = () => crypto.randomUUID?.() ?? Date.now() + '-' + Math.random().toString(36).slice(2)
let port: MessagePort | undefined,
  epoch = -1,
  listener: Handler | undefined,
  queue: any[] = []
export function emit(m: any) {
  if (listener) listener(m)
  else queue.push(m)
}
export function connect(fn: Handler) {
  listener = fn
  for (const data of queue) fn(data)
  queue = []
  return () => {
    listener = undefined
  }
}
export function send(type: string, extra: Record<string, any> = {}) {
  port?.postMessage({ type, epoch, ...extra })
}
if (embedded)
  window.addEventListener('message', (e) => {
    if (
      port ||
      e.source !== parent ||
      e.origin !== 'https://chatgpt.com' ||
      e.data?.token !== location.hash.slice(7) ||
      !e.ports[0]
    )
      return
    port = e.ports[0]
    port.onmessage = ({ data }) => {
      if (data.type === 'route') epoch = data.epoch
      if (data.epoch === epoch) emit(data)
    }
  })
export async function chatKey(value: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('chatgpt.com/c/' + value))
  return Array.from(new Uint8Array(h), (v) => v.toString(16).padStart(2, '0')).join('')
}
export async function readLib(): Promise<Library> {
  const lib = extension
    ? (await chrome.storage.local.get(KEY))[KEY]
    : JSON.parse(localStorage.getItem(KEY) ?? 'null')
  if (!lib) return emptyLib()
  if (!lib.scenes?.[lib.base] || !lib.prefs || !lib.bindings) throw Error('本地配置不完整')
  for (const item of Object.values((lib as Library).scenes))
    item.data = parseScene(JSON.stringify(item.data)).scene
  if (lib.locked) {
    const safe = parseScene(JSON.stringify({ ...lib.scenes[lib.base].data, ...lib.locked })).scene
    lib.locked = { theme: safe.theme, keys: safe.keys }
  }
  return lib as Library
}
export async function writeLib(prev: Library, next: Library) {
  async function store() {
    const live = await readLib()
    if (live.rev !== prev.rev) throw Error('另一个标签更新了设置，请先刷新配置')
    const val = { ...next, rev: uid() }
    if (extension) await chrome.storage.local.set({ [KEY]: val })
    else localStorage.setItem(KEY, JSON.stringify(val))
    return val
  }
  return navigator.locks ? navigator.locks.request('seaglass-config', store) : store()
}
export function download(name: string, text: string, type = 'text/plain') {
  const u = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }))
  const a = document.createElement('a')
  a.href = u
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(u), 15000)
}
function material(m: any) {
  if (!m || typeof m !== 'object') return
  const safe: Material = {}
  for (const k of ['text', 'a', 'b'] as const) if (typeof m[k] === 'string') safe[k] = m[k].slice(0, 100000)
  if (safe.text || safe.a || safe.b) emit({ type: 'material', data: safe })
}
if (mcp) {
  const post = (o: any) => parent.postMessage({ jsonrpc: '2.0', ...o }, '*')
  let initialized = false
  window.addEventListener('message', ({ source, data }) => {
    if (source !== parent || data?.jsonrpc !== '2.0') return
    if (data?.id === 1 && data.result && !initialized) {
      initialized = true
      post({ method: 'ui/notifications/initialized', params: {} })
    }
    if (data.method === 'ui/notifications/tool-input') material(data.params?.arguments)
    if (data.method === 'ui/resource-teardown') post({ id: data.id, result: {} })
  })
  post({
    id: 1,
    method: 'ui/initialize',
    params: {
      protocolVersion: '2026-01-26',
      appInfo: { name: 'Seaglass', version: '1.0.0' },
      appCapabilities: {},
    },
  })
  const resize = new ResizeObserver(() =>
    post({
      method: 'ui/notifications/size-changed',
      params: { height: Math.min(790, document.body.scrollHeight + 4) },
    }),
  )
  resize.observe(document.body)
}
if (location.hostname === '127.0.0.1' && location.hash.startsWith('#once=')) {
  const token = location.hash.slice(6)
  history.replaceState(null, '', location.pathname)
  fetch('/read', { method: 'POST', headers: { 'X-Seaglass': token }, cache: 'no-store' })
    .then((r) => {
      if (!r.ok) throw Error()
      return r.json()
    })
    .then(material)
    .catch(() => emit({ type: 'error', message: '临时链接已失效，仍可手动粘贴。' }))
}
