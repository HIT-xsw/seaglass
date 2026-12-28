import { useState } from 'react'
import {
  Plus,
  Check,
  BookMarked,
  Bookmark,
  ArrowUp,
  ArrowDown,
  Trash2,
  PenLine,
  Undo2,
  MapPin,
  Copy,
  Download,
  PlayCircle,
  FilePenLine,
  Pencil,
  ChevronRight,
} from 'lucide-react'
import { assemble } from './core'
import { embedded, download, uid, send } from './runtime'
import { Icon } from './ui'
import type { Ctx } from './types'
export function Reading({ c, load }: { c: Ctx; load: () => void }) {
  const { s, update, toast, open } = c
  const pieces = s.text.match(/\x60{3}[^\n]*\n[\s\S]*?\x60{3}|[^\n]+/g)?.filter((v) => v.trim()) ?? []
  const input = s.buffer,
    setInput = (buffer: string) => update({ buffer })
  function append() {
    if (!input.trim()) return
    update({ text: input.trim(), active: 0 })
    setInput('')
  }
  if (!pieces.length)
    return (
      <div className="welcome">
        <h1>{embedded ? '从这里继续读' : '放入一段文字'}</h1>
        <p className="sub">
          {embedded
            ? '拖入选中文字，或粘贴回答。挑出原句，组合追问。'
            : '把一段 AI 回答放在这里，挑出值得追问的原句，再带着摘录去改稿。'}
        </p>

        <textarea
          placeholder="粘贴文字，或把选中的内容拖到这里…"
          aria-label="阅读原文"
          rows={embedded ? 4 : 5}
          maxLength={100000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onDrop={(e) => {
            const data = e.dataTransfer.getData('text/plain')
            if (data) {
              e.preventDefault()
              setInput((input + data).slice(0, 100000))
            }
          }}
        />
        <div className="row wrap">
          <button onClick={load}>
            <PlayCircle />
            试用夜拍示例
          </button>
          <button disabled={!input.trim()} className="primary" onClick={append}>
            开始阅读
            <ChevronRight />
          </button>
        </div>
      </div>
    )
  function toggle(i: number) {
    const old = s.clips.find((v) => v.src === i)
    if (!old && s.clips.length >= 80) return toast('摘录已达 80 条，请先整理')
    update({
      clips: old
        ? s.clips.filter((v) => v !== old)
        : [...s.clips, { id: uid(), text: pieces[i], use: true, src: i }],
      active: i,
    })
  }
  return (
    <article>
      <div className="row wrap">
        <span className="kicker">
          <BookMarked />
          {s.example ? '夜拍示例' : '本页原文'} · {pieces.length} 段
        </span>
        <button onClick={() => open('editSource')}>
          <Pencil />
          编辑原文
        </button>
      </div>
      <div className="paper">
        {pieces.map((x, i) => {
          const isTitle = i === 0 && x.length < 36 && pieces.length > 1,
            on = s.clips.some((v) => v.src === i)
          return (
            <div
              id={'para-' + i}
              tabIndex={-1}
              key={i}
              className={'para' + (s.active === i ? ' current' : '')}
              onClick={() => update({ active: i })}
            >
              {isTitle ? (
                <h1>{x}</h1>
              ) : /^(?:\x60\x60\x60|    |\t|const |function |import |def |class |\$ )/.test(x) ? (
                <code>{x}</code>
              ) : (
                <p>
                  <span className={on ? 'hilite' : ''}>{x}</span>
                </p>
              )}
              <button
                className={'icon round' + (on ? ' chosen' : '')}
                aria-label={(on ? '移除摘录' : '摘录') + '第 ' + (i + 1) + ' 段'}
                aria-pressed={on}
                title={on ? '取消摘录' : '添加到摘录'}
                onClick={(e) => {
                  e.stopPropagation()
                  toggle(i)
                }}
              >
                {on ? <Check /> : <Plus />}
              </button>
            </div>
          )
        })}
      </div>
      <div className="row wrap mt">
        <button
          className="outline"
          onClick={() => {
            const i = Math.max(0, s.active)
            if (s.anchors.length >= 80) return toast('标记已满')
            update({ anchors: [...s.anchors, { id: uid(), at: i, label: '本页 · 第 ' + (i + 1) + ' 段' }] })
            toast('已留下阅读位置')
          }}
        >
          <Bookmark />
          记住第 {Math.max(s.active, 0) + 1} 段
        </button>
        <button className="primary" onClick={() => c.sendTo('edit')}>
          <FilePenLine />
          带去定稿
        </button>
      </div>
    </article>
  )
}
export function Anchors({ c }: { c: Ctx }) {
  const { s, update, back, mark, go } = c
  const left = s.anchors.filter((v) => !v.used && !v.stale)
  return (
    <div className="block paths">
      <div className="row">
        <h3>
          <MapPin />
          阅读路径
        </h3>
        <span className="caption">{left.length} 处待返回</span>
      </div>
      <div className="flex wrap">
        {embedded && (
          <button className="primary" onClick={mark}>
            标记网页
          </button>
        )}
        <button className="outline" disabled={!left.length} onClick={back}>
          <Undo2 />
          返回上一处
        </button>
      </div>
      {s.anchors.length > 0 ? (
        <div className="marks">
          {s.anchors.map((a) => (
            <div className="row" key={a.id}>
              <button disabled={a.stale} onClick={() => go(a.id)}>
                {a.stale ? '位置失效' : a.used ? '已返回 · ' : ''}
                {a.stale ? ' · ' : ''}
                {a.label}
              </button>
              <Icon
                title="删除位置"
                onClick={() => {
                  send('forget', { id: a.id })
                  update({ anchors: s.anchors.filter((x) => x !== a) })
                }}
              >
                <Trash2 />
              </Icon>
            </div>
          ))}
        </div>
      ) : (
        <p className="sub">
          {embedded
            ? '记下网页中当前选区或可视段落。回答变化后请重新标记。'
            : '点正文选中段落，再用文末的“记住”留下位置。'}
        </p>
      )}
    </div>
  )
}
export function Notes({ c }: { c: Ctx }) {
  const { s, update, focus, toast } = c
  const val = s.note,
    setVal = (note: string) => update({ note }),
    [typing, setTyping] = useState(!!s.note)
  const move = (i: number, d: number) => {
    const copy = [...s.clips]
    const one = copy.splice(i, 1)[0]
    copy.splice(d, 0, one)
    update({ clips: copy })
  }
  return (
    <div className="block">
      <div className="row">
        <h3>
          <BookMarked />
          我的摘录 <small>{s.clips.length}</small>
        </h3>
        <Icon title="手动摘录" onClick={() => setTyping(!typing)} active={typing}>
          <Plus />
        </Icon>
      </div>
      {typing && (
        <>
          <textarea
            autoFocus
            placeholder="粘贴一段摘录"
            value={val}
            maxLength={12000}
            onChange={(e) => setVal(e.target.value)}
          />
          <button
            className="outline"
            disabled={!val.trim() || s.clips.length >= 80}
            onClick={() => {
              update({ clips: [...s.clips, { id: uid(), use: true, text: val.trim() }] })
              setVal('')
              setTyping(false)
            }}
          >
            加入摘录
          </button>
        </>
      )}
      {!s.clips.length && !typing ? (
        <p className="sub">点段落旁的加号，或在这里单独粘贴。选中的文字可以合并为一个问题。</p>
      ) : null}
      <div className="clippings">
        {s.clips.map((v, i) => (
          <div
            className="clip"
            key={v.id}
            draggable
            onDragStart={(e) => e.dataTransfer.setData('application/x-seaglass-clip', v.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const j = s.clips.findIndex(
                (x) => x.id === e.dataTransfer.getData('application/x-seaglass-clip'),
              )
              if (j >= 0) move(j, i)
            }}
          >
            <label>
              <input
                type="checkbox"
                checked={v.use}
                onChange={(e) =>
                  update({ clips: s.clips.map((x) => (x === v ? { ...x, use: e.target.checked } : x)) })
                }
              />
              <span>{v.text}</span>
            </label>
            <div className="row">
              <button
                className="link"
                disabled={v.src == null}
                onClick={() => {
                  if (v.src != null) {
                    c.sendTo('read')
                    focus(v.src)
                  }
                }}
              >
                {v.src == null ? '手动摘录' : '第 ' + (v.src + 1) + ' 段 ↗'}
              </button>
              <div className="flex slim">
                <Icon title="上移摘录" onClick={() => move(i, i - 1)} disabled={i === 0}>
                  <ArrowUp />
                </Icon>
                <Icon title="下移摘录" disabled={i === s.clips.length - 1} onClick={() => move(i, i + 1)}>
                  <ArrowDown />
                </Icon>
                <Icon title="移除摘录" onClick={() => update({ clips: s.clips.filter((x) => x !== v) })}>
                  <Trash2 />
                </Icon>
              </div>
            </div>
          </div>
        ))}
      </div>
      {s.clips.length > 0 && (
        <button
          onClick={() => {
            download(
              'Seaglass-摘录.md',
              s.clips
                .filter((x) => x.use)
                .map((x) => x.text)
                .join('\n\n'),
            )
            toast('已生成所选摘录文件')
          }}
          disabled={!s.clips.some((x) => x.use)}
        >
          <Download />
          保存所选摘录
        </button>
      )}
    </div>
  )
}
export function Ask({ c }: { c: Ctx }) {
  const { s, update } = c,
    selected = s.clips.filter((x) => x.use),
    full = assemble(
      selected.map((x) => x.text),
      s.question,
    )
  return (
    <div className="block">
      <div className="row">
        <h3>
          <PenLine />
          组合追问
        </h3>
        <small>{selected.length} 段</small>
      </div>
      <textarea
        rows={3}
        value={s.question}
        maxLength={8000}
        placeholder="针对这些内容，你还想问什么？"
        onChange={(e) => update({ question: e.target.value })}
      />
      {full && (
        <details>
          <summary>查看完整问题</summary>
          <pre>{full}</pre>
        </details>
      )}
      <button disabled={!full} className="primary" onClick={() => c.copy(full)}>
        <Copy />
        复制问题
      </button>
      <p className="sub">在原站手动粘贴并发送。内容将进入你选择的对话。</p>
    </div>
  )
}
