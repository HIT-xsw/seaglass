import { useState, useEffect } from 'react'
import { Trash2, Check, Upload, Download, RotateCcw, ExternalLink, Plus, Save } from 'lucide-react'
import { Scenery } from './Scenery'
import { builtins, defaults, resolved, emptyLib, demo, swatches, Scene } from './core'
import { Dialog, FilePick, Toggle } from './ui'
import { embedded, extension, hostOrigin, send } from './runtime'
import { Editor, Import, Export } from './settings'
import { Desk } from './useDesk'
import { Flags, getDraft } from './writing'
function Site() {
  const [ok, set] = useState(false),
    [error, err] = useState('')
  useEffect(() => {
    if (extension) chrome.permissions.contains({ origins: [hostOrigin] }).then(set)
  }, [])
  if (!extension) return null
  async function toggle() {
    try {
      const request = { origins: [hostOrigin] }
      if (ok) {
        await chrome.permissions.remove(request)
        set(false)
        return
      }
      if (await chrome.permissions.request(request)) set(true)
      else err('未授予常驻权限。仍可通过工具栏图标临时启动。')
    } catch {
      err('请从独立窗口设置常驻权限。')
    }
  }
  return (
    <div className="stack">
      <h3>ChatGPT 网页权限</h3>
      <p>
        默认点击扩展图标，在当前标签试用。允许常驻后，新打开的 ChatGPT
        页面将应用排版并显示可收起的“汐”按钮。其他网站不受影响。取消常驻会关闭已开侧栏，请先保存草稿。
      </p>
      <div className="flex wrap">
        <button className="outline" onClick={toggle}>
          {ok ? '取消常驻' : '允许在 ChatGPT 常驻'}
        </button>
        {embedded && (
          <button onClick={() => chrome.runtime.sendMessage({ type: 'newstudio' })}>
            <ExternalLink />
            独立窗口
          </button>
        )}
      </div>
      {error && <p>{error}</p>}
    </div>
  )
}
function SaveScene({ d }: { d: Desk }) {
  const [name, setName] = useState(''),
    [scope, setScope] = useState<'page' | 'default' | 'chat'>('page')
  const { lib, id, save } = d
  const [replace, flag] = useState(false)
  return (
    <Dialog title="保存工作空间" close={d.cancel}>
      <div className="stack">
        <label>
          场景名称
          <input
            type="text"
            value={replace ? lib.scenes[id].name : name}
            disabled={replace}
            maxLength={30}
            autoFocus
            placeholder="如 周末创作"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {!Object.hasOwn(builtins, id) && (
          <Toggle text={'更新已有场景「' + lib.scenes[id].name + '」'} on={replace} change={flag} />
        )}
        {replace && (
          <div className="warning">
            将改变这个场景和 {Object.values(lib.bindings).filter((x) => x === id).length}{' '}
            个已绑定聊天的布局。可从场景列表撤销。
          </div>
        )}
        <label>
          打开此场景时
          <select
            value={d.c.scene.start}
            onChange={(e) => d.display({ ...d.c.scene, start: e.target.value as 'edit' | 'read' })}
          >
            <option value="read">沉浸阅读</option>
            <option value="edit">逐句定稿</option>
          </select>
        </label>
        <label>
          应用范围
          <select value={scope} onChange={(e) => setScope(e.target.value as any)}>
            <option value="page">仅在本页使用，保存在场景库</option>
            {d.key && <option value="chat">记住此聊天的布局</option>}
            <option value="default">作为新页面默认布局</option>
          </select>
        </label>
        <p className="sub">保存布局、外观和启动方式。对话绑定只记一份本机标识，正文和草稿不会写入场景。</p>
        <button
          className="primary"
          disabled={!replace && !name.trim()}
          onClick={() => save(replace ? lib.scenes[id].name : name, scope, replace)}
        >
          <Save />
          {replace ? '更新场景' : '保存新场景'}
        </button>
      </div>
    </Dialog>
  )
}
function Profiles({ d }: { d: Desk }) {
  const { c, lib, id, key } = d
  const [remove, confirm] = useState(''),
    [keep, retain] = useState(false)
  const { open, scene } = c
  function bind(k: string, data: Scene) {
    const bindings = { ...lib.bindings }
    if (bindings[key] === k) delete bindings[key]
    else bindings[key] = k
    void d.persist({ ...lib, bindings }, resolved(lib, data), k)
  }
  return (
    <Dialog title="我的工作空间" close={d.cancel} wide>
      <div className="stack">
        <div className="flex wrap">
          <button className="primary" onClick={() => d.begin('save')}>
            <Plus />
            保存当前布局
          </button>
          <FilePick onLoad={d.receive}>
            <Upload />
            导入配置
          </FilePick>
          <button onClick={() => open('share')}>
            <Download />
            导出
          </button>
        </div>
        <div className="row wrap">
          <b>场景预设</b>
          <Toggle text="切换时保留当前主题" on={keep} change={retain} />
        </div>
        <div className="gallery">
          {Object.entries(builtins).map(([k, v], i) => (
            <div key={k} className={'scenecard' + (id === k ? ' current' : '')}>
              <button className="sceneselect" onClick={() => d.choose(k, keep)}>
                <span className="galleryart">
                  <Scenery n={i} small />
                </span>
                <span className="scenename">
                  {v.name}
                  {id === k && <Check />}
                </span>
                <small>
                  {['阅读 · 摘录与追问', '定稿 · 舒展双栏', '定稿 · 先看保留词', '阅读 · 大字慢读'][i]}
                </small>
              </button>
              <div className="cardActions">
                <button onClick={() => d.persist({ ...lib, base: k })} disabled={lib.base === k}>
                  {lib.base === k ? '默认' : '设为默认'}
                </button>
                {key && (
                  <button onClick={() => bind(k, v.data)}>
                    {lib.bindings[key] === k ? '解绑' : '绑定此聊天'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        {Object.keys(lib.scenes).some((k) => !Object.hasOwn(builtins, k)) && <b>已保存场景</b>}
        {Object.entries(lib.scenes)
          .filter(([k]) => !Object.hasOwn(builtins, k))
          .map(([k, v]) => (
            <div className={'profile ' + (id === k ? 'active' : '')} key={k}>
              <div className="row">
                <button onClick={() => d.choose(k, keep)}>
                  <i style={{ background: swatches[v.data.theme.color].sea }} />
                  {v.name}
                  {k === id && <Check />}
                </button>
                <small>
                  {lib.base === k ? '默认' : ''}
                  {lib.bindings[key] === k ? ' · 此聊天' : ''}
                </small>
              </div>
              <div className="flex wrap slim">
                <button onClick={() => d.choose(k, keep)}>使用</button>
                {lib.base !== k && <button onClick={() => d.persist({ ...lib, base: k })}>设为默认</button>}
                {key && (
                  <button onClick={() => bind(k, v.data)}>
                    {lib.bindings[key] === k ? '解绑此聊天' : '绑定此聊天'}
                  </button>
                )}
                {k !== 'home' && <button onClick={() => confirm(k)}>删除</button>}
              </div>
              {k === remove && (
                <div className="warning">
                  删除场景会解除它的所有绑定。<button onClick={() => confirm('')}>保留</button>
                  <button
                    onClick={() => {
                      const scenes = { ...lib.scenes }
                      delete scenes[k]
                      void d.persist(
                        {
                          ...lib,
                          scenes,
                          base: lib.base === k ? 'home' : lib.base,
                          bindings: Object.fromEntries(
                            Object.entries(lib.bindings).filter(([, v]) => v !== k),
                          ),
                        },
                        k === id ? defaults : scene,
                        k === id ? 'home' : id,
                      )
                    }}
                  >
                    确认删除
                  </button>
                </div>
              )}
            </div>
          ))}
        {embedded && !key && <p className="notice">尚未识别稳定的账号与会话标识，可在本页切换场景。</p>}
        <p className="sub">
          {d.local
            ? '每个新场景会保存在本机。导入或切换不会改变本页材料。'
            : '宿主未开放本地存储，请使用导出配置。'}
        </p>
        <div className="row wrap">
          <button onClick={d.restore} disabled={!d.undo}>
            <RotateCcw />
            撤销上次配置
          </button>
          <button onClick={() => open('remove')}>重置场景库</button>
        </div>
      </div>
    </Dialog>
  )
}
export function Popups({ d }: { d: Desk }) {
  const { c, pop, cancel, lib, prefs } = d,
    { s, scene, update, open, toast } = c
  switch (pop) {
    case 'setup':
      return (
        <Editor
          photo={d.photo}
          changePhoto={d.changePhoto}
          scene={scene}
          prefs={prefs}
          preview={d.preview}
          cancel={cancel}
          save={() => open('save')}
          accept={() => {
            void d.persist({ ...lib, prefs }).then((ok) => {
              if (ok) {
                d.setDirty(true)
                toast('已在本页应用。可另存为场景。')
              }
            })
          }}
        />
      )
    case 'profiles':
      return <Profiles d={d} />
    case 'save':
      return <SaveScene d={d} />
    case 'share':
      return <Export x={scene} close={cancel} />
    case 'import':
      return d.imp && d.snapshot ? (
        <Import
          incoming={d.imp}
          current={d.snapshot.scene}
          lock={prefs}
          preview={d.preview}
          close={cancel}
          apply={() =>
            d.save(
              '导入 · ' +
                new Date().toLocaleTimeString('zh-CN', { hour12: false }) +
                '-' +
                Math.floor(Math.random() * 1000),
              'page',
            )
          }
        />
      ) : null
    case 'help':
      return (
        <Dialog title="使用与隐私" close={cancel}>
          <div className="stack">
            <h3>汐页 · Seaglass 1.0</h3>
            <p>
              阅读时把选中的文字粘贴或拖进来。点段落加号摘录，复制组合问题，在需要的聊天中手动发送。网页位置标记在原文更新后可能失效。
            </p>
            <p>
              定稿时放入两版文本。若改句位置不对，可上下移动。组合结果仅作草稿，请核对时间、单位和关键条件。
            </p>
            <div className="notice">
              原文、位置和草稿只保留在本页。关闭、刷新或切换到另一段聊天前，请先复制或保存。导出工作空间配置不会导出材料。
            </div>
            <p>
              快捷键　切换工作方式 {scene.keys.mode || '关闭'} · 返回 {scene.keys.back || '关闭'}
              。编辑框内不触发。
            </p>
            <Site />
            <div className="flex wrap">
              <button
                className="outline"
                onClick={() => {
                  cancel()
                  c.open('none')
                  d.request()
                }}
              >
                载入示例
              </button>
              <button onClick={() => open('clear')}>
                <Trash2 />
                清空本页材料
              </button>
            </div>
            {embedded && (
              <>
                <Toggle text="美化 ChatGPT 回答" on={d.decorated} change={d.decorate} />
                <button className="danger" onClick={() => open('disable')}>
                  停用并恢复当前网页
                </button>
              </>
            )}
          </div>
        </Dialog>
      )
    case 'copy':
      return (
        <Dialog title="请按 Ctrl / ⌘ + C 复制" close={cancel}>
          <textarea rows={10} readOnly autoFocus onFocus={(e) => e.target.select()} value={d.copyText} />
        </Dialog>
      )
    case 'check':
      return (
        <Dialog title="复制前核对" close={cancel}>
          <div className="stack">
            <Flags s={s} />
            <pre>{getDraft(s).text}</pre>
            <button
              className="primary"
              onClick={() => {
                cancel()
                void c.copy(getDraft(s).text)
              }}
            >
              确认并复制
            </button>
          </div>
        </Dialog>
      )
    case 'editSource':
      return (
        <Dialog title="修改阅读原文" close={cancel}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              const text = String(new FormData(e.currentTarget).get('source')).trim()
              update({
                text,
                active: text ? 0 : -1,
                example: false,
                clips: s.clips.map((v) => ({ ...v, src: undefined })),
                anchors: s.anchors.filter((a) => a.at == null),
              })
              cancel()
            }}
          >
            <textarea
              defaultValue={s.text}
              maxLength={100000}
              name="source"
              rows={11}
              aria-label="修改原文"
            />
            <p className="sub">原有摘录保留为独立文字。修改后清除本地段落标记，网页位置不变。</p>
            <button type="submit" className="primary">
              应用原文
            </button>
          </form>
        </Dialog>
      )
    case 'none':
      return null
    default: {
      const map: Record<string, [string, string, string, () => void]> = {
        clear: [
          '清空本页材料',
          '移除阅读原文、摘录、位置和两版稿件。不会删除场景配置。',
          '清空材料',
          d.wipe,
        ],
        remove: [
          '恢复出厂配置',
          '清除本机保存的场景和聊天绑定，保留当前材料。',
          '重置场景库',
          () => {
            const l = emptyLib()
            void d.persist(l, defaults, 'home')
          },
        ],
        replace: [
          '替换本页材料',
          '现有阅读原文、位置和稿件将被替换。继续前请先保存。',
          '确认替换',
          () => d.fill(d.sample ?? demo, !d.sample),
        ],
        disable: [
          '停用本页',
          '将恢复网页并清空本页材料。常驻设置请在使用与隐私中另行取消。',
          '停用本页',
          () => send('disable'),
        ],
        pair: [
          '重新选择版本',
          '保留两份输入文本，清除逐句取舍和手动微调。',
          '更换版本',
          () => {
            update({ rows: [], past: [], future: [], final: undefined, example: false })
            cancel()
          },
        ],
        reset: [
          '恢复逐句拼稿',
          '将放弃手动微调的文本。',
          '恢复拼稿',
          () => {
            update({ final: undefined })
            cancel()
          },
        ],
      }
      const entry = map[pop]
      if (!entry) return null
      return (
        <Dialog title={entry[0]} close={cancel}>
          <div className="stack">
            <p>{entry[1]}</p>
            <div className="dialogfoot">
              <button onClick={cancel}>取消</button>
              <button className="primary" onClick={entry[3]}>
                {entry[2]}
              </button>
            </div>
          </div>
        </Dialog>
      )
    }
  }
}
