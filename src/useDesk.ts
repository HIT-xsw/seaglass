import { useState, useEffect, useRef } from 'react'
import {
  defaults,
  Scene,
  View,
  align,
  demo,
  emptyLib,
  Library,
  combineScene,
  Locks,
  resolved,
  parseScene,
} from './core'
import { uid, chatKey, embedded, connect, Material, send, readLib, writeLib } from './runtime'
import { Ctx, Session, blank, Snapshot, Pop } from './types'
export function useDesk() {
  const [s, session] = useState(blank),
    [view, viewTo] = useState<View>('read')
  const [lib, library] = useState<Library>(emptyLib),
    [id, select] = useState('home')
  const [scene, display] = useState<Scene>(defaults),
    [prefs, preference] = useState<Locks>(lib.prefs)
  const [msg, notify] = useState(''),
    [pop, open] = useState<Pop>('none'),
    [key, binding] = useState('')
  const [decorated, decorate] = useState(true),
    [expanded, expand] = useState(false),
    [overlay, drape] = useState(false)
  const [undo, revert] = useState<Snapshot | null>(null),
    [snapshot, snap] = useState<Snapshot | null>(null)
  const [ready, done] = useState(!embedded),
    [sample, pending] = useState<Material>(),
    [imp, imported] = useState<ReturnType<typeof parseScene>>()
  const [photo, changePhoto] = useState<File | null>(null),
    [imageURL, setURL] = useState('')
  const beforePhoto = useRef<File | null>(null)
  useEffect(() => {
    const u = photo ? URL.createObjectURL(photo) : ''
    setURL(u)
    return () => {
      if (u) URL.revokeObjectURL(u)
    }
  }, [photo])
  const [dirty, setDirty] = useState(false),
    [copyText, manual] = useState('')
  const [markSerial, count] = useState(0),
    [local, setLocal] = useState(true)
  const timer = useRef(0),
    generation = useRef(0),
    scroll = useRef({ read: 0, edit: 0 }),
    memo = useRef<any>({})
  const toast = (t: string) => {
    notify(t)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => notify(''), 3800)
  }
  const update = (patch: Partial<Session>) => session((v) => ({ ...v, ...patch }))
  const focus = (index: number) => {
    update({ active: index })
    requestAnimationFrame(() => {
      const e = document.getElementById('para-' + index)
      e?.focus({ preventScroll: true })
      e?.scrollIntoView({ block: 'center' })
    })
  }
  const go = (ref: string) => {
    const item = s.anchors.find((a) => a.id === ref)
    if (!item || item.stale) return toast('位置已失效，请重新标记')
    if (item.at == null) send('back', { id: ref })
    else {
      focus(item.at)
      update({ anchors: s.anchors.map((x) => (x === item ? { ...x, used: true } : x)) })
    }
  }
  const back = () => {
    const a = s.anchors.filter((x) => !x.used && !x.stale).at(-1)
    if (a) go(a.id)
    else toast('还没有待返回的位置')
  }
  const mark = () => send('mark', { id: uid() })
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast('已复制到剪贴板')
    } catch {
      manual(text)
      open('copy')
    }
  }
  const sendTo = (v: View) => {
    if (v === view) return
    scroll.current[view] = window.scrollY
    viewTo(v)
    requestAnimationFrame(() => window.scrollTo(0, scroll.current[v]))
  }
  function wipe() {
    session(blank())
    send('clear')
    scroll.current = { read: 0, edit: 0 }
    count(0)
    manual('')
    pending(undefined)
    viewTo('read')
    open('none')
    window.scrollTo(0, 0)
  }
  function fill(input: Material, example = false) {
    wipe()
    memo.current.working = true
    const data = { ...blank(), ...input, example, active: example ? 2 : input.text ? 0 : -1 }
    if (example) {
      data.clips = [
        {
          id: uid(),
          text: '周六 17:00 在老码头公交站集合。大家沿海堤走，落日前就能赶到灯塔。',
          src: 2,
          use: true,
        },
      ]
      data.question = '从集合地点走到灯塔，需要预留多久？'
      data.terms = '17:00，老码头'
    }
    if (input.a && input.b)
      try {
        data.rows = align(input.a, input.b)
        data.picks = data.rows.map((r) => (r.b ? 'b' : 'a'))
      } catch (e) {
        toast((e as Error).message)
      }
    if (!input.text || (example && view === 'edit')) viewTo('edit')
    session(data)
    window.scrollTo(0, 0)
  }
  function request(input?: Material) {
    if (s.a || s.b || s.text || s.clips.length || s.question || s.note || s.anchors.length || s.buffer) {
      pending(input)
      open('replace')
    } else fill(input ?? demo, !input)
  }
  async function reload(chat: string = '', clear = false) {
    const stamp = ++generation.current
    if (clear) {
      changePhoto(null)
      beforePhoto.current = null
      wipe()
      notify('')
      done(false)
      binding('')
      snap(null)
      revert(null)
      setDirty(false)
      display(defaults)
      decorate(true)
    }
    try {
      const [l, k] = await Promise.all([readLib(), chat ? chatKey(chat) : Promise.resolve('')])
      if (stamp !== generation.current) return
      const wanted = l.bindings[k] ?? l.base
      const next = resolved(l, l.scenes[wanted].data)
      library(l)
      select(wanted)
      display(next)
      preference(l.prefs)
      binding(k)
      setLocal(true)
      if ((!memo.current.working && location.hash !== '#demo') || clear) viewTo(next.start)
    } catch {
      if (stamp === generation.current) {
        setLocal(false)
        toast('本环境无法读取本机设置，当前页仍可使用。')
      }
    } finally {
      if (stamp === generation.current) done(true)
    }
  }
  async function persist(next: Library, x = scene, i = id, saveUndo = true) {
    const stamp = generation.current
    try {
      const store = saveUndo
        ? {
            ...next,
            locked: next.prefs.font || next.prefs.shortcut ? { theme: x.theme, keys: x.keys } : undefined,
          }
        : next
      const out = local ? await writeLib(lib, store) : store
      if (generation.current !== stamp) return false
      if (saveUndo) revert(snapshot ?? { scene, lib, id })
      library(out)
      select(i)
      display(x)
      preference(next.prefs)
      setDirty(false)
      snap(null)
      beforePhoto.current = null
      open('none')
      toast(local ? '设置已保存，可在场景列表撤销' : '当前环境仅在本次使用中保留')
      return true
    } catch (e) {
      if ((e as Error).message.includes('另一个标签')) {
        try {
          const latest = await readLib()
          if (stamp !== generation.current) return false
          library(latest)
          if (!latest.scenes[id]) select(latest.base)
          snap(null)
          open('save')
          revert(null)
          setDirty(true)
          toast('另一页修改了场景库。已刷新列表，请另存为新场景。')
        } catch {
          toast('无法刷新场景库，请先导出配置')
        }
      } else toast('保存失败 · ' + (e as Error).message)
      return false
    }
  }
  function begin(p: Pop) {
    beforePhoto.current = photo
    snap({ scene, lib: { ...lib, prefs }, id })
    open(p)
  }
  function cancel() {
    if (snapshot) {
      changePhoto(beforePhoto.current)
      beforePhoto.current = null
      display(snapshot.scene)
      preference(snapshot.lib.prefs)
      snap(null)
    }
    imported(undefined)
    open('none')
  }
  function preview(x: Scene, p = prefs) {
    display(x)
    preference(p)
  }
  async function save(name: string, scope: 'page' | 'default' | 'chat', replace = false) {
    const nid = replace ? id : uid()
    if (!name.trim()) return toast('请给场景取一个名字')
    if (!replace && Object.keys(lib.scenes).length >= 50) return toast('最多保存 50 个场景')
    if (Object.entries(lib.scenes).some(([k, v]) => v.name === name.trim() && k !== nid))
      return toast('该名称已使用，请换一个名字')
    const next = {
      ...lib,
      prefs,
      scenes: { ...lib.scenes, [nid]: { name: name.trim(), data: scene } },
      base: scope === 'default' ? nid : lib.base,
      bindings: scope === 'chat' && key ? { ...lib.bindings, [key]: nid } : lib.bindings,
    }
    await persist(next, scene, nid)
  }
  function receive(data: string) {
    try {
      const f = parseScene(data)
      imported(f)
      begin('import')
      display(combineScene(scene, f.scene, prefs))
    } catch (e) {
      toast((e as Error).message)
    }
  }
  function restore() {
    if (undo)
      void persist(undo.lib, undo.scene, undo.id, false).then((ok) => {
        if (ok) {
          if (undo.view) sendTo(undo.view)
          revert(null)
          toast('已恢复上一次配置，文稿未改变')
        }
      })
  }
  function choose(i: string, keep = false) {
    revert({ scene, lib, id, view })
    const next = combineScene(scene, lib.scenes[i].data, prefs, !keep, true, true)
    display(next)
    sendTo(next.start)
    select(i)
    setDirty(keep)
    open('none')
  }
  function act(combo: string) {
    if (pop !== 'none' || !combo) return
    if (combo === scene.keys.mode) sendTo(view === 'read' ? 'edit' : 'read')
    if (combo === scene.keys.back && view === 'read') back()
  }
  const event = (m: any) => {
    if (m.type === 'route') {
      void reload(m.chat, true)
    }
    if (m.type === 'width' && m.panel >= 360 && m.panel <= 620) {
      display({ ...scene, panel: m.panel })
      setDirty(true)
    }
    if (m.type === 'display') {
      expand(m.expanded)
      drape(m.overlay)
    }
    if (m.type === 'key') act(m.combo)
    if (m.type === 'error') toast(m.message)
    if (m.type === 'material') request(m.data)
    if (m.type === 'marked') {
      session((old) => ({
        ...old,
        anchors: [...old.anchors, { id: m.id, label: '网页位置 ' + (markSerial + 1) }],
      }))
      count((n) => n + 1)
      toast('已记录位置，不保存原网页文字')
    }
    if (m.type === 'stale' || m.type === 'returned') {
      session((old) => ({
        ...old,
        anchors: old.anchors.map((a) =>
          a.id === m.id ? { ...a, stale: m.type === 'stale', used: m.type === 'returned' } : a,
        ),
      }))
      if (m.clicked) toast('网页内容变化，位置已失效。请重新标记。')
    }
  }
  memo.current = { event, act, scene, pop, working: !!(s.a || s.b || s.text || s.buffer) }
  useEffect(() => {
    if (!embedded) {
      void reload()
      if (location.hash === '#demo') fill(demo, true)
      if (location.hash === '#help') open('help')
    }
    const stop = connect((m) => memo.current.event(m))
    const keydown = (e: KeyboardEvent) => {
      if (
        !e.altKey ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.isComposing ||
        e.shiftKey ||
        (e.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable],dialog')
      )
        return
      const value = 'Alt+' + e.key.toUpperCase()
      if (Object.values(memo.current.scene.keys).includes(value)) {
        e.preventDefault()
        memo.current.act(value)
      }
    }
    window.addEventListener('keydown', keydown)
    return () => {
      stop()
      window.removeEventListener('keydown', keydown)
    }
  }, [])
  useEffect(() => {
    if (ready) send('visual', { scene, decorated, hold: pop === 'none', motion: prefs.motion })
  }, [scene, decorated, ready, pop, prefs.motion, key])
  useEffect(() => {
    const elem = document.querySelector('dialog')
    if (elem && msg) elem.setAttribute('data-notice', msg)
    else elem?.removeAttribute('data-notice')
  }, [msg, pop])
  const c: Ctx = { s, update, scene, view, open, toast, copy, go, mark, back, focus, sendTo }
  return {
    c,
    photo,
    imageURL,
    changePhoto,
    lib,
    id,
    prefs,
    key,
    decorated,
    decorate,
    expanded,
    overlay,
    ready,
    local,
    restore,
    undo,
    begin,
    save,
    preview,
    choose,
    receive,
    imp,
    snapshot,
    cancel,
    request,
    fill,
    sample,
    copyText,
    wipe,
    persist,
    pop,
    msg,
    dirty,
    setDirty,
    done,
    display,
    library,
  }
}
export type Desk = ReturnType<typeof useDesk>
