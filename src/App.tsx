import { createRoot } from 'react-dom/client'
import {
  BookOpen,
  FilePenLine,
  ChevronDown,
  SlidersHorizontal,
  Share2,
  Maximize2,
  Minimize2,
  PanelLeft,
  PanelRight,
  X,
  HelpCircle,
  LockKeyhole,
} from 'lucide-react'
import { Anchors, Ask, Notes, Reading } from './reading'
import { Writing, Protect, Result } from './writing'
import { Icon, Logo, Themes } from './ui'
import { palette, swatches, Place } from './core'
import { embedded, send } from './runtime'
import { toolView } from './types'
import { Popups } from './dialogs'
import { useDesk } from './useDesk'
import { Scenery } from './Scenery'
function App() {
  const d = useDesk()
  const { c, prefs, id, lib } = d,
    { s, open, view, scene } = c,
    t = scene.theme,
    p = palette(t)
  const { color, face, size, lineWidth, spacing } = t
  const body = document.documentElement,
    style = body.style
  body.dataset.theme = String(color)
  body.dataset.code = t.code
  body.dataset.surface = t.surface
  body.dataset.face = face
  body.dataset.dock = scene.dock
  body.classList.toggle('contrast', prefs.contrast)
  body.classList.toggle('reduced', prefs.motion)
  body.classList.toggle('dense', scene.dense)
  const vars = {
    accent: p.accent,
    fs: size + 'px',
    leading: spacing,
    max: lineWidth + 'px',
    sky: p.sky,
    haze: p.edge,
  }
  for (const [key, value] of Object.entries(vars)) style.setProperty('--' + key, String(value))
  const modules = { result: Result, protect: Protect, notes: Notes, ask: Ask, anchors: Anchors }
  const place = (k: Place) =>
    scene.slots[k].filter(
      (x) => toolView(x) === view && (x !== 'anchors' || embedded || !!s.anchors.length),
    )
  const cover = scene.art && view === 'read' && !s.text
  const region = (k: Place) =>
    place(k).map((x) => {
      const M = modules[x]
      return <M key={x} c={c} />
    })
  const change = (n: number) => {
    d.display({ ...scene, theme: { ...t, color: n, accent: '' } })
    d.setDirty(true)
    c.toast('已换成' + swatches[n].name + '，布局保持不变')
  }
  if (!d.ready)
    return (
      <div className="waiting">
        <Logo />
        正在连接工作空间…
      </div>
    )
  return (
    <div className={'shell ' + (embedded ? 'within' : 'standalone') + (cover ? ' hascover' : '')}>
      <header>
        <div className="flex brand">
          <Logo />
          <strong>汐页</strong>
          <span>Seaglass</span>
        </div>
        <div className="flex slim">
          <button
            className="currentSpace"
            title={d.dirty ? '有未保存的外观或布局 · 点击另存场景' : '我的工作空间'}
            onClick={() => open('profiles')}
          >
            <span>
              {lib.scenes[id]?.name ?? '本页'}
              {d.dirty ? ' ·' : ''}
            </span>
            <ChevronDown />
          </button>
          <Icon title="使用与隐私" onClick={() => open('help')}>
            <HelpCircle />
          </Icon>
          {embedded && (
            <>
              <Icon title={d.expanded ? '退出全屏' : '展开工作区'} onClick={() => send('expand')}>
                {d.expanded ? <Minimize2 /> : <Maximize2 />}
              </Icon>
              <Icon title="收起侧栏" onClick={() => send('dismiss')}>
                <X />
              </Icon>
            </>
          )}
        </div>
      </header>
      <div className="toolbar">
        <div className="group mode">
          {(['read', 'edit'] as const).map((v, i) => (
            <button key={v} aria-pressed={view === v} onClick={() => c.sendTo(v)}>
              {i ? <FilePenLine /> : <BookOpen />}
              {i ? '逐句定稿' : '沉浸阅读'}
            </button>
          ))}
        </div>
        <div className="flex tools">
          <Themes value={color} set={change} />
          <Icon
            title="侧栏换边"
            onClick={() => {
              d.display({ ...scene, dock: scene.dock === 'left' ? 'right' : 'left' })
              d.setDirty(true)
              c.toast('已切换停靠侧，窄屏时工具自动下移')
            }}
          >
            {scene.dock === 'left' ? <PanelRight /> : <PanelLeft />}
          </Icon>
          <button aria-label="自定义" onClick={() => d.begin('setup')}>
            <SlidersHorizontal />
            <span>自定义</span>
          </button>
          <button className="outline" aria-label="分享配置" onClick={() => open('share')}>
            <Share2 />
            <span>分享配置</span>
          </button>
        </div>
      </div>
      {embedded && d.overlay && !d.expanded && <p className="narrowTip">窄屏模式 · 收起侧栏可回到原网页</p>}
      {cover && (
        <div className="panorama">
          {d.imageURL ? <img className="art heroPhoto" alt="" src={d.imageURL} /> : <Scenery n={color} />}
          <div className="coverWords">
            <span className="eyebrow">SEAGLASS　/　0{color + 1}</span>
            <h1>{['海风拂页', '落日来信', '灯火入夜', '雾漫青山'][color]}</h1>
            <span>
              {
                [
                  '潮水渐远，留下一页安静。',
                  '天色尚暖，正好落笔。',
                  '把思绪留在今晚的光里。',
                  '云散得很慢，读得也慢一点。',
                ][color]
              }
            </span>
          </div>
        </div>
      )}
      <main className={place('side').length || scene.art ? '' : 'solo'}>
        <section className="page">
          {place('top').length > 0 && <div className="above">{region('top')}</div>}
          {view === 'read' ? (
            <Reading c={c} load={() => d.request()} />
          ) : (
            <Writing c={c} load={() => d.request()} />
          )}
          {place('more').length > 0 && (
            <details className="extra">
              <summary>更多工具 · {place('more').length}</summary>
              {region('more')}
            </details>
          )}
        </section>
        {(place('side').length > 0 || scene.art) && (
          <aside className="side">
            {scene.art && !cover && (
              <div className="landscape">
                {d.imageURL ? <img className="art" src={d.imageURL} alt="" /> : <Scenery n={color} small />}
              </div>
            )}
            {region('side')}
            {view === 'edit' && s.clips.length > 0 && (
              <details className="extra">
                <summary>本页摘录 · {s.clips.length}</summary>
                <Notes c={c} />
              </details>
            )}
          </aside>
        )}
      </main>
      <footer>
        <span>
          <LockKeyhole />
          {s.example ? '示例 · ' : ''}
          {embedded ? '切换聊天或关闭前请保存材料' : '原文与草稿仅在本页保留'}
        </span>
        <button onClick={() => open('clear')}>清空材料</button>
      </footer>
      <Popups d={d} />
      {d.msg && d.pop === 'none' && (
        <div role="status" className="toast">
          {d.msg}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('app')!).render(<App />)
