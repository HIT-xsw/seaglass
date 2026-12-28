import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical, Download, Upload, ShieldCheck, Save } from 'lucide-react'
import {
  Locks,
  Scene,
  Theme,
  Tool,
  Place,
  tools,
  swatches,
  shortcuts,
  usable,
  pack,
  combineScene,
} from './core'
import { Icon, Toggle, Themes, Slider, Dialog } from './ui'
import { download } from './runtime'
type EditorProps = {
  photo: File | null
  changePhoto: (file: File | null) => void
  scene: Scene
  prefs: Locks
  preview: (x: Scene, p: Locks) => void
  accept: () => void
  cancel: () => void
  save: () => void
}
export function Editor({
  photo,
  changePhoto,
  scene: x,
  prefs: p,
  preview,
  accept,
  cancel,
  save,
}: EditorProps) {
  const [section, set] = useState(0),
    [photoError, setPhotoError] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  async function choosePhoto(file: File) {
    setPhotoError('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 6 * 1024 * 1024)
      return setPhotoError('请选择 6 MB 以内的 JPG、PNG 或 WebP 文件。')
    const input = picker.current
    try {
      const bitmap = await createImageBitmap(file)
      const ok = bitmap.width * bitmap.height <= 32000000
      bitmap.close()
      if (input !== picker.current || !input?.isConnected) return
      if (!ok) throw Error()
      changePhoto(file)
    } catch {
      setPhotoError('图片无法打开或尺寸太大，请换一张图片。')
    }
  }
  const val = (n: Partial<Scene>) => preview({ ...x, ...n }, p)
  const t = x.theme,
    theme = (n: Partial<Theme>) => val({ theme: { ...t, ...n } })
  function lock(n: Partial<Locks>) {
    preview(x, { ...p, ...n })
  }
  function move(id: Tool, dest: Place, i?: number) {
    if (!Object.hasOwn(tools, id)) return
    const slots = structuredClone(x.slots)
    for (const a of Object.values(slots)) {
      const j = a.indexOf(id)
      if (j >= 0) a.splice(j, 1)
    }
    slots[dest].splice(i ?? slots[dest].length, 0, id)
    val({ slots })
  }
  const places: Place[] = ['top', 'side', 'more'],
    labels = { top: '正文上方', side: '侧栏', more: '折叠区' }
  const conflict = !!x.keys.mode && x.keys.back === x.keys.mode
  return (
    <Dialog title="自定义工作空间" close={cancel} wide>
      <div className="switches">
        {['外观', '布局', '工具', '偏好'].map((v, i) => (
          <button key={v} aria-pressed={section === i} onClick={() => set(i)}>
            {v}
          </button>
        ))}
      </div>
      {section === 0 && (
        <div className="stack">
          <div className="row">
            <b>{swatches[t.color].name}</b>
            <Themes value={t.color} set={(color) => theme({ color, accent: '' })} />
          </div>
          <div className="row wrap">
            <label className="flex">
              强调色{' '}
              <input
                type="color"
                aria-label="强调色"
                value={t.accent || swatches[t.color].accent}
                onChange={(e) => theme({ accent: e.target.value })}
              />
            </label>
            <button onClick={() => theme({ accent: '' })}>恢复配色</button>
          </div>
          {t.accent && !usable(t.accent, t.color === 2) && (
            <p className="warning">对比度偏低，暂时沿用主题强调色。</p>
          )}
          <div className="row wrap">
            <b>正文字体</b>
            <div className="group">
              {(['song', 'hei', 'system'] as const).map((f, i) => (
                <button key={f} onClick={() => theme({ face: f })} aria-pressed={t.face === f}>
                  {['宋体', '黑体', '系统'][i]}
                </button>
              ))}
            </div>
          </div>
          <div className="row wrap">
            <label htmlFor="sg-code">代码字体</label>
            <select
              id="sg-code"
              value={t.code}
              onChange={(e) => theme({ code: e.target.value as Theme['code'] })}
            >
              <option value="mono">Consolas</option>
              <option value="courier">Courier New</option>
              <option value="system">系统等宽</option>
            </select>
          </div>
          <Slider name="字号" min={14} max={24} value={t.size} change={(size) => theme({ size })} />
          <div className="row wrap">
            <b>行距</b>
            <select
              aria-label="行距"
              value={t.spacing}
              onChange={(e) => theme({ spacing: +e.target.value })}
            >
              {[1.5, 1.7, 1.85, 2, 2.2].map((n) => (
                <option key={n} value={n}>
                  {n} 倍
                </option>
              ))}
            </select>
          </div>
          <p className="sample">
            日落之前，灯塔的影子慢慢移过海面。
            <br />
            <code>The coast · 17:00</code>
          </p>
          <div className="row wrap">
            <b>背景</b>
            <div className="group">
              {(['mist', 'grain', 'plain'] as const).map((surface, i) => (
                <button
                  key={surface}
                  onClick={() => theme({ surface })}
                  aria-pressed={t.surface === surface}
                >
                  {['柔光', '点阵', '纯色'][i]}
                </button>
              ))}
            </div>
          </div>
          <Toggle text="显示装饰插画" on={x.art} change={(art) => val({ art })} />
          {x.art && (
            <div>
              <input
                ref={picker}
                hidden
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (file) void choosePhoto(file)
                }}
              />
              <div className="row wrap">
                <button className="outline" onClick={() => picker.current?.click()}>
                  <Upload />
                  {photo ? '更换本地封面' : '使用本地封面'}
                </button>
                {photo && <button onClick={() => changePhoto(null)}>恢复海岸插画</button>}
              </div>
              <p className="sub">{photoError || '图片仅在本页使用，不随场景保存或分享。'}</p>
            </div>
          )}
        </div>
      )}
      {section === 1 && (
        <div className="stack">
          <div className="row wrap">
            <b>启动方式</b>
            <div className="group">
              {(['read', 'edit'] as const).map((start, i) => (
                <button key={start} onClick={() => val({ start })} aria-pressed={x.start === start}>
                  {['阅读', '定稿'][i]}
                </button>
              ))}
            </div>
          </div>
          <div className="mini" data-dock={x.dock}>
            <div>
              <i />
              <i />
              <i />
              <i />
            </div>
            <aside>
              <i />
              <i />
            </aside>
          </div>
          <div className="row">
            <b>工具侧栏</b>
            <div className="group">
              {(['left', 'right'] as const).map((dock, i) => (
                <button key={dock} onClick={() => val({ dock })} aria-pressed={x.dock === dock}>
                  {i ? '右侧' : '左侧'}
                </button>
              ))}
            </div>
          </div>
          <Slider
            name="正文宽度"
            min={540}
            max={1180}
            step={10}
            value={t.lineWidth}
            change={(lineWidth) => theme({ lineWidth })}
          />
          <Slider
            name="网页侧栏"
            min={360}
            max={620}
            step={4}
            value={x.panel}
            change={(panel) => val({ panel })}
          />
          <Toggle text="紧凑排版" on={x.dense} change={(dense) => val({ dense })} />
          <p className="sub">空间不足时，工具自动移到正文下方。网页侧栏宽度仅在 ChatGPT 中生效。</p>
        </div>
      )}
      {section === 2 && (
        <div className="stack">
          <p className="sub">按住拖动，或使用下拉框和箭头排序。工具只在有关的工作方式中显示。</p>
          {places.map((dest) => (
            <div
              className="region"
              key={dest}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                move(e.dataTransfer.getData('application/x-sg') as Tool, dest)
              }}
            >
              <small>{labels[dest]}</small>
              {x.slots[dest].map((id, i) => (
                <div
                  className="toolrow"
                  key={id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('application/x-sg', id)}
                  onDrop={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    move(e.dataTransfer.getData('application/x-sg') as Tool, dest, i)
                  }}
                >
                  <GripVertical />
                  <b>{tools[id]}</b>
                  <select
                    aria-label={tools[id] + '位置'}
                    value={dest}
                    onChange={(e) => move(id, e.target.value as Place)}
                  >
                    {places.map((v) => (
                      <option key={v} value={v}>
                        {labels[v]}
                      </option>
                    ))}
                  </select>
                  <Icon title={'上移' + tools[id]} disabled={i === 0} onClick={() => move(id, dest, i - 1)}>
                    <ArrowUp />
                  </Icon>
                  <Icon
                    title={'下移' + tools[id]}
                    disabled={i === x.slots[dest].length - 1}
                    onClick={() => move(id, dest, i + 1)}
                  >
                    <ArrowDown />
                  </Icon>
                </div>
              ))}
              {!x.slots[dest].length && <span className="sub">　拖到这里</span>}
            </div>
          ))}
        </div>
      )}
      {section === 3 && (
        <div className="stack">
          <h3>我的偏好</h3>
          <Toggle text="换场景时保留当前字体、字号与行距" on={p.font} change={(font) => lock({ font })} />
          <Toggle text="高对比度" on={p.contrast} change={(contrast) => lock({ contrast })} />
          <Toggle text="减少动画" on={p.motion} change={(motion) => lock({ motion })} />
          <Toggle text="换场景时锁定快捷键" on={p.shortcut} change={(shortcut) => lock({ shortcut })} />
          <h3>快捷键</h3>
          {(['mode', 'back'] as const).map((k, i) => (
            <label key={k} className="row">
              {i ? '返回上一处' : '阅读与定稿切换'}
              <select value={x.keys[k]} onChange={(e) => val({ keys: { ...x.keys, [k]: e.target.value } })}>
                {shortcuts.map((key) => (
                  <option key={key} value={key}>
                    {key || '关闭'}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {conflict && <p className="warning">两个动作使用了相同的快捷键。</p>}
          <p className="sub">浏览器和其他扩展可能占用快捷键。编辑文字时不会触发。个人偏好只在本机保存。</p>
        </div>
      )}
      <div className="dialogfoot">
        <button onClick={cancel}>取消</button>
        <button disabled={conflict} className="outline" onClick={accept}>
          本页应用
        </button>
        <button disabled={conflict} className="primary" onClick={save}>
          <Save />
          保存场景
        </button>
      </div>
    </Dialog>
  )
}
export function Export({ x, close }: { x: Scene; close: () => void }) {
  const [color, set] = useState(true)
  const json = pack(x, color)
  return (
    <Dialog title="分享工作空间" close={close}>
      <div className="stack">
        <div className="success">
          <ShieldCheck />
          只分享设置和工具顺序
        </div>
        <p>
          接收方可以先试用布局，保留自己的字号和配色。导出不会包含原文、草稿、会话地址、场景名称或账号信息。
        </p>
        <Toggle text="包括当前主题和字体建议" on={color} change={set} />
        <p className="sub">
          {color ? swatches[x.theme.color].name : '改用默认主题'} · {x.dock === 'left' ? '左' : '右'}
          侧工具栏 · {x.dense ? '紧凑' : '舒展'} · 含快捷键建议
        </p>
        <details>
          <summary>检查文件内容</summary>
          <pre>{json}</pre>
        </details>
        <button
          className="primary"
          onClick={() => download('Seaglass.workspace.json', json, 'application/json')}
        >
          <Download />
          下载配置文件
        </button>
      </div>
    </Dialog>
  )
}
export function Import({
  incoming,
  current,
  lock,
  preview,
  close,
  apply,
}: {
  incoming: { scene: Scene; unsupported: string[] }
  current: Scene
  lock: Locks
  preview: (x: Scene) => void
  close: () => void
  apply: () => void
}) {
  const [opts, set] = useState([true, true, false])
  const { scene } = incoming
  const combined = combineScene(current, scene, lock, ...(opts as [boolean, boolean, boolean]))
  return (
    <Dialog title="试用导入的工作空间" close={close}>
      <div className="stack">
        <p className="sub">勾选要采用的部分。预览仅在本页生效，取消即可还原。不会覆盖已有场景。</p>
        {['配色与排版', '布局、插画和工具顺序', '采用建议快捷键'].map((label, i) => (
          <Toggle
            key={label}
            text={label}
            disabled={i === 2 && lock.shortcut}
            on={opts[i]}
            change={(x) => {
              const a = opts.map((v, j) => (j === i ? x : v))
              set(a)
              preview(combineScene(current, scene, lock, a[0], a[1], a[2]))
            }}
          />
        ))}
        <div className="sample">
          {swatches[combined.theme.color].name} · {combined.theme.size} px ·{' '}
          {combined.dock === 'left' ? '左' : '右'}侧<br />
          {Object.values(combined.slots)
            .flat()
            .map((t) => tools[t])
            .join(' / ')}
        </div>
        <p>
          {lock.font ? '已锁定当前字体和字号。' : ''}
          {lock.shortcut ? '快捷键已锁定。' : ''}切换 {combined.keys.mode || '关闭'} · 返回{' '}
          {combined.keys.back || '关闭'}
        </p>
        {incoming.unsupported.length > 0 && (
          <p className="warning">以下可选工具在此版本无法启用，将跳过。{incoming.unsupported.join('、')}</p>
        )}
        <div className="dialogfoot">
          <button onClick={close}>取消预览</button>
          <button disabled={!opts.some(Boolean)} onClick={apply} className="primary">
            另存副本
          </button>
        </div>
      </div>
    </Dialog>
  )
}
