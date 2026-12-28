export type View = 'read' | 'edit'
export const swatches = [
  {
    name: '海风',
    accent: '#08655e',
    sky: '#79c1cc',
    edge: '#f8edcf',
    sea: '#14768b',
  },
  {
    name: '晚霞',
    accent: '#9a4056',
    sky: '#ae8fb0',
    edge: '#ffda9e',
    sea: '#a95c75',
  },
  {
    name: '月夜',
    accent: '#9cdeea',
    sky: '#151e45',
    edge: '#787bbc',
    sea: '#233f77',
  },
  {
    name: '薄雾',
    accent: '#405845',
    sky: '#afc4bf',
    edge: '#f9f5e2',
    sea: '#779595',
  },
]
export const tools = {
  anchors: '阅读路径',
  notes: '我的摘录',
  ask: '组合追问',
  protect: '保留词',
  result: '终稿预览',
}
export type Tool = keyof typeof tools
export type Place = 'top' | 'side' | 'more'
export type Dock = 'left' | 'right'
export type Theme = {
  color: number
  accent: string
  face: 'song' | 'hei' | 'system'
  size: number
  spacing: number
  lineWidth: number
  code: 'mono' | 'courier' | 'system'
  surface: 'mist' | 'grain' | 'plain'
}
export type Scene = {
  v: 1
  start: View
  theme: Theme
  dock: Dock
  panel: number
  dense: boolean
  art: boolean
  slots: Record<Place, Tool[]>
  keys: { back: string; mode: string }
}
export type Locks = { font: boolean; contrast: boolean; motion: boolean; shortcut: boolean }
export type Library = {
  scenes: Record<string, { name: string; data: Scene }>
  base: string
  prefs: Locks
  bindings: Record<string, string>
  rev: string
  locked?: PickForLock
}
export type PickForLock = { theme: Theme; keys: Scene['keys'] }
export const defaults: Scene = {
  v: 1,
  start: 'read',
  theme: {
    code: 'mono',
    surface: 'mist',
    color: 0,
    accent: '',
    face: 'song',
    size: 17,
    spacing: 1.85,
    lineWidth: 790,
  },
  dock: 'right',
  panel: 436,
  dense: false,
  art: true,
  slots: { top: ['anchors'], side: ['notes', 'ask', 'result', 'protect'], more: [] },
  keys: { back: 'Alt+J', mode: 'Alt+M' },
}
const preset = (
  name: string,
  color: number,
  opts: Partial<Omit<Scene, 'theme'>>,
  theme: Partial<Theme>,
) => ({ name, data: { ...defaults, ...opts, theme: { ...defaults.theme, color, ...theme } } })
export const builtins = {
  home: preset('海岸手记', 0, {}, {}),
  dusk: preset(
    '晚霞写作',
    1,
    {
      start: 'edit',
      panel: 500,
      slots: { top: [], side: ['result', 'notes', 'ask', 'protect'], more: ['anchors'] },
    },
    { size: 18, lineWidth: 980, spacing: 1.85 },
  ),
  lamp: preset(
    '灯下校稿',
    2,
    {
      start: 'edit',
      panel: 552,
      dense: true,
      slots: { top: [], side: ['protect', 'result', 'notes'], more: ['anchors', 'ask'] },
    },
    { face: 'hei', size: 16, spacing: 1.7, lineWidth: 1080, surface: 'grain' },
  ),
  mist: preset(
    '山雾长读',
    3,
    {
      dock: 'left',
      panel: 408,
      slots: { top: ['anchors'], side: ['notes', 'result'], more: ['ask', 'protect'] },
    },
    { size: 19, spacing: 2, lineWidth: 660, surface: 'plain' },
  ),
}
export const emptyLib = (): Library => ({
  scenes: structuredClone(builtins),
  base: 'home',
  prefs: { font: false, contrast: false, motion: false, shortcut: false },
  bindings: {},
  rev: '',
})
export const shortcuts = ['Alt+J', 'Alt+M', 'Alt+K', 'Alt+U', 'Alt+I', 'Alt+O', '']
export function parseScene(s: string) {
  if (typeof s !== 'string' || s.length > 16384) throw Error('文件太大或格式不对')
  let a: any
  try {
    a = JSON.parse(s)
  } catch {
    throw Error('请使用有效的 JSON 配置文件')
  }
  function check(ok: any, msg = '不支持的字段或取值，原设置未改变') {
    if (!ok) throw Error(msg)
  }
  function exact(o: any, keys: string) {
    check(
      o &&
        typeof o === 'object' &&
        !Array.isArray(o) &&
        Object.keys(o).sort().join(' ') == keys.split(' ').sort().join(' '),
    )
  }
  function range(n: number, l: number, h: number) {
    check(Number.isInteger(n) && n >= l && n <= h)
  }
  check(a?.v === 1, '只支持 Seaglass 第 1 版配置')
  a.start ??= 'read'
  check(['read', 'edit'].includes(a.start))
  exact(a, 'v start theme dock panel dense art slots keys')
  const t = a.theme
  check(t && typeof t === 'object')
  t.code ??= 'mono'
  t.surface ??= 'mist'
  check(['mono', 'courier', 'system'].includes(t.code) && ['mist', 'grain', 'plain'].includes(t.surface))
  exact(t, 'color accent face size spacing lineWidth code surface')
  range(t.color, 0, 3)
  range(t.size, 14, 24)
  range(t.lineWidth, 540, 1180)
  range(a.panel, 360, 620)
  check(typeof t.accent === 'string' && (!t.accent || /^#[0-9a-f]{6}$/i.test(t.accent)))
  check(
    [1.5, 1.7, 1.85, 2, 2.2].includes(t.spacing) &&
      ['song', 'hei', 'system'].includes(t.face) &&
      ['left', 'right'].includes(a.dock),
  )
  check(typeof a.dense === 'boolean' && typeof a.art === 'boolean')
  exact(a.keys, 'mode back')
  check(shortcuts.includes(a.keys.back) && shortcuts.includes(a.keys.mode))
  check(!a.keys.back || a.keys.back !== a.keys.mode, '快捷键重复，请更改后再试')
  exact(a.slots, 'more side top')
  const unsupported: string[] = [],
    found = new Set<string>()
  for (const p of ['top', 'side', 'more']) {
    check(Array.isArray(a.slots[p]) && a.slots[p].length <= 12)
    a.slots[p] = a.slots[p].filter((id: string) => {
      check(typeof id === 'string' && /^[a-z][a-zA-Z0-9_-]{0,23}$/.test(id) && !found.has(id))
      found.add(id)
      if (Object.hasOwn(tools, id)) return true
      unsupported.push(id)
      return false
    })
  }
  for (const t of Object.keys(tools)) check(found.has(t), '缺少必要工具，未导入')
  return { scene: a as Scene, unsupported }
}
export function pack(s: Scene, theme = true) {
  const t = s.theme
  const result = {
    v: 1,
    start: s.start,
    theme: theme
      ? {
          code: t.code,
          surface: t.surface,
          color: t.color,
          accent: t.accent,
          face: t.face,
          size: t.size,
          spacing: t.spacing,
          lineWidth: t.lineWidth,
        }
      : defaults.theme,
    dock: s.dock,
    panel: s.panel,
    dense: s.dense,
    art: s.art,
    slots: { top: s.slots.top, side: s.slots.side, more: s.slots.more },
    keys: { back: s.keys.back, mode: s.keys.mode },
  }
  const parsed = parseScene(JSON.stringify(result))
  if (parsed.unsupported.length) throw Error('包含未知工具')
  return JSON.stringify(parsed.scene, null, 2)
}
export function combineScene(
  old: Scene,
  next: Scene,
  lock: Locks,
  color = true,
  layout = true,
  keys = false,
): Scene {
  const base = structuredClone(layout ? next : old)
  base.theme = { ...(color ? next : old).theme }
  if (lock.font) {
    base.theme.code = old.theme.code
    base.theme.face = old.theme.face
    base.theme.size = old.theme.size
    base.theme.spacing = old.theme.spacing
  }
  base.keys = { ...(keys && !lock.shortcut ? next : old).keys }
  return base
}
export function resolved(l: Library, x: Scene) {
  const previous = l.locked
  if (!previous) return x
  return combineScene({ ...x, theme: previous.theme, keys: previous.keys }, x, l.prefs, true, true, true)
}
export function usable(hex: string, dark: boolean) {
  function brightness(h: string) {
    return [1, 3, 5]
      .map((k, i) => {
        const x = parseInt(h.slice(k, k + 2), 16) / 255
        return (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]
      })
      .reduce((x, y) => x + y)
  }
  let a = brightness(hex),
    b = brightness(dark ? '#24374b' : '#f3f5f5')
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5
}
export function palette(t: Theme) {
  const p = swatches[t.color]
  return { ...p, accent: t.accent && usable(t.accent, t.color === 2) ? t.accent : p.accent }
}
export function assemble(clips: string[], question: string) {
  return [
    clips
      .map(
        (text, i) =>
          '[' +
          (i + 1) +
          '] ' +
          text
            .trim()
            .split('\n')
            .map((line) => '> ' + line)
            .join('\n'),
      )
      .join('\n\n'),
    question.trim(),
  ]
    .filter(Boolean)
    .join('\n\n')
}
export type Row = { a: string; b: string; leadA?: string; leadB?: string }
export function sentences(source: string) {
  const out: string[] = []
  let fence = false,
    chunk: string[] = []
  for (const line of source.replace(/\r/g, '').split('\n')) {
    if (fence || /^ *\x60{3}/.test(line)) {
      chunk.push(line)
      if (/^ *\x60{3}/.test(line)) {
        fence = !fence
        if (!fence) {
          out.push(chunk.join('\n'))
          chunk = []
        }
      }
      continue
    }
    if (!line.trim()) continue
    if (/^\s*(?:[-*+#] |\d+[.)、] )/.test(line)) {
      out.push(line)
      continue
    }
    out.push(
      ...line
        .trim()
        .split(/(?<=[。！？；]|[.!?;](?=\s))(?=[^”’」』】])/u)
        .map((s) => s.trim())
        .filter(Boolean),
    )
  }
  if (chunk.length) out.push(chunk.join('\n'))
  return out
}
const tokens = (line: string) =>
  new Set(line.toLowerCase().match(/[\u3400-\u9fff]|[a-z0-9]+|[\p{L}\p{N}]/gu) ?? [])
export function align(a: string, b: string): Row[] {
  if (a.length + b.length > 100000) throw Error('两版合计最多 10 万个字符，请分段处理')
  const A = sentences(a),
    B = sentences(b),
    m = A.length,
    n = B.length
  if (m + n > 900) throw Error('两版合计超过 900 句，请分段对比')
  if (!m || !n) throw Error('请分别放入原稿和改稿')
  function separators(text: string, list: string[]) {
    const s = text.replace(/\r/g, '')
    let cursor = 0
    return list.map((line) => {
      const pos = s.indexOf(line, cursor),
        space = s.slice(cursor, pos)
      cursor = pos + line.length
      return space
    })
  }
  const leadA = separators(a, A),
    leadB = separators(b, B)
  const u = A.map(tokens),
    v = B.map(tokens)
  const f = Array.from({ length: m + 1 }, () => new Float64Array(n + 1))
  const op = Array.from({ length: m + 1 }, () => new Uint8Array(n + 1))
  for (let i = 1; i <= m; i++) f[i][0] = i
  for (let j = 1; j <= n; j++) f[0][j] = j
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++) {
      const x = u[i - 1],
        y = v[j - 1]
      let same = 0
      for (const w of x) if (y.has(w)) same++
      const sim = (2 * same) / (x.size + y.size || 1)
      const differentBreak = leadA[i - 1].includes('\n') !== leadB[j - 1].includes('\n')
      const match =
        f[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1.44 - 1.28 * sim + (differentBreak ? 0.12 : 0))
      const drop = f[i - 1][j] + 1,
        insert = f[i][j - 1] + 1
      f[i][j] = Math.min(match, drop, insert)
      op[i][j] = f[i][j] === match ? 0 : drop <= insert ? 1 : 2
    }
  const rows: Row[] = []
  let i = m,
    j = n
  while (i || j) {
    const d = !i ? 2 : !j ? 1 : op[i][j]
    rows.push({
      a: d === 2 ? '' : A[--i],
      b: d === 1 ? '' : B[--j],
      leadA: d === 2 ? undefined : leadA[i],
      leadB: d === 1 ? undefined : leadB[j],
    })
  }
  return rows.reverse()
}
export type Pick = 'a' | 'b' | 'both' | 'omit'
export const renderRow = ({ a, b }: Row, p: Pick) =>
  p === 'both' ? [a, b].filter(Boolean).join('\n') : p === 'omit' ? '' : p === 'a' ? a : b
export function finalDraft(rows: Row[], choices: Pick[]) {
  let output = '',
    gap = false
  rows.forEach((r, i) => {
    const side = choices[i] ?? 'b',
      text = renderRow(r, side)
    if (!text) {
      if (side === 'omit' && r.a && r.b) gap = gap || !!(r.leadA?.includes('\n') || r.leadB?.includes('\n'))
      return
    }
    const before = (side === 'b' ? r.leadB : r.leadA) ?? '\n'
    output += (output ? (gap && !before.includes('\n') ? '\n' : before) : '') + text
    gap = false
  })
  return output
}
export function checks(a: string, b: string, terms: string[]) {
  const critical = (s: string) => {
    const counts = new Map<string, number>()
    for (const value of s.match(
      /\d+(?:[.:/：-]\d+)*(?:\s?(?:kg|mg|ml|km|cm|mm|m²|g|m|L|%|％|千克|公斤|克|万元|元|年|月|日|时|分|秒|公里|米|小时))?|禁止|无需|不可以|不可|不得|不应|不能|否认|未|无|不|\b(?:not|never|must|without)\b/giu,
    ) ?? [])
      counts.set(value, (counts.get(value) ?? 0) + 1)
    return counts
  }
  const x = critical(a),
    y = critical(b)
  return {
    missing: [
      ...new Set(
        [...x.keys()]
          .filter((v) => x.get(v)! > (y.get(v) ?? 0))
          .concat(terms.map((t) => t.trim()).filter((t) => t && !b.includes(t))),
      ),
    ],
    added: [...y.keys()].filter((v) => y.get(v)! > (x.get(v) ?? 0)),
  }
}
export const demo = {
  text: '从日落拍到亮灯\n\n先在岸边留一片空白，等船头和灯塔微微错开。第一张照片就有了方向。\n\n周六 17:00 在老码头公交站集合。大家沿海堤走，落日前就能赶到灯塔。\n\n等天空刚暗、灯塔亮起，请同行的人停在转角，拍一张小小的剪影。',
  a: '周末一起去海边拍照吧。\n周六 17:00 在老码头公交站集合。\n请携带拍照设备。',
  b: '周六，去海边等一盏灯亮。\n傍晚在码头见。\n带上手机就好，沿途一起看日落。',
}
