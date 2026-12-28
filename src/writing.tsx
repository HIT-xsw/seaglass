import {
  GitCompareArrows,
  ClipboardCopy,
  Check,
  FilePenLine,
  Pencil,
  LockKeyhole,
  ArrowUp,
  ArrowDown,
  Undo2,
  Redo2,
  Download,
  BookOpen,
  PlayCircle,
  Copy,
  Plus,
} from 'lucide-react'
import { align, checks, finalDraft, Pick, renderRow } from './core'
import { download } from './runtime'
import { Icon } from './ui'
import type { Ctx, Session } from './types'
export function getDraft(s: Session) {
  const text = s.final ?? finalDraft(s.rows, s.picks)
  const flags = checks(s.a, text, s.terms.split(/[,，、\n]/))
  return { text, flags, warn: flags.added.length + flags.missing.length > 0 }
}
export function Flags({ s }: { s: Session }) {
  const { flags, warn } = getDraft(s)
  return warn ? (
    <div className="warning" role="status">
      {!!flags.missing.length && (
        <p>
          <b>待核对 · 缺少</b>　{flags.missing.slice(0, 20).join('、')}
          {flags.missing.length > 20 ? '…' : ''}
        </p>
      )}
      {!!flags.added.length && (
        <p>
          <b>新增</b>　{flags.added.slice(0, 20).join('、')}
          {flags.added.length > 20 ? '…' : ''}
        </p>
      )}
    </div>
  ) : (
    <p className="success">
      <Check />
      未发现关键字面变化，仍请核对事实
    </p>
  )
}
export function Protect({ c }: { c: Ctx }) {
  return (
    <div className="block">
      <h3>
        <LockKeyhole />
        保留词
      </h3>
      <input
        aria-label="保留词"
        value={c.s.terms}
        maxLength={600}
        placeholder="如 17:00，老码头"
        onChange={(e) => c.update({ terms: e.target.value })}
      />
      <p className="sub">用逗号分隔。另检查数字、常见单位和否定词的增减，不判断事实对错。</p>
    </div>
  )
}
export function Result({ c }: { c: Ctx }) {
  const { s, update } = c,
    { text, warn } = getDraft(s)
  return (
    <div className="block">
      <div className="row">
        <h3>
          <FilePenLine />
          终稿预览
        </h3>
        <small>{text.length} 字符</small>
      </div>
      {!s.rows.length ? (
        <p className="sub">选择原句或改句后，终稿会同步显示在这里。</p>
      ) : (
        <>
          {s.final != null ? (
            <textarea
              rows={8}
              aria-label="手动编辑终稿"
              value={s.final}
              onChange={(e) => update({ final: e.target.value })}
            />
          ) : (
            <div className="preview">
              {s.rows.map((r, i) => {
                const t = renderRow(r, s.picks[i])
                return t ? (
                  <p key={i}>
                    <span title={'第 ' + (i + 1) + ' 行'}>
                      {{ a: '原', b: '改', both: '双', omit: '略' }[s.picks[i]]}
                    </span>
                    {t}
                  </p>
                ) : null
              })}
            </div>
          )}
          <div className="flex wrap">
            <button
              className="primary"
              disabled={!text.trim()}
              onClick={() => (warn ? c.open('check') : c.copy(text))}
            >
              <Copy />
              复制终稿
            </button>
            <button
              onClick={() => {
                if (s.final == null) update({ final: text })
                else if (text !== finalDraft(s.rows, s.picks)) c.open('reset')
                else update({ final: undefined })
              }}
            >
              {s.final != null ? '恢复拼稿' : '手动微调'}
            </button>
            <Icon
              title="保存终稿"
              onClick={() => download('Seaglass-终稿.txt', text)}
              disabled={!text.trim()}
            >
              <Download />
            </Icon>
          </div>
          {s.final != null && <p className="sub">微调期间暂停逐句选择。恢复拼稿会放弃手动修改。</p>}
        </>
      )}
    </div>
  )
}
export function Writing({ c, load }: { c: Ctx; load: () => void }) {
  const { s, update, toast, open } = c
  const start = () => {
    try {
      const rows = align(s.a, s.b)
      update({
        rows,
        picks: rows.map((x) => (x.b ? 'b' : 'a')),
        past: [],
        future: [],
        final: undefined,
        editing: false,
      })
    } catch (e) {
      toast((e as Error).message)
    }
  }
  if (!s.rows.length)
    return (
      <div className="welcome writing">
        <div className="kicker">
          <GitCompareArrows />
          逐句定稿
        </div>
        <h1>让两版文字各取所长</h1>
        <p className="sub">分别放入原稿和改稿。对照每一句，选回不能丢的细节。</p>
        {(['a', 'b'] as const).map((k, i) => (
          <div className="textgroup" key={k}>
            <div className="row">
              <b>{i ? '改稿 B' : '原稿 A'}</b>
              <button
                disabled={!s.clips.some((v) => v.use)}
                onClick={() =>
                  update({
                    [k]: [s[k], ...s.clips.filter((x) => x.use).map((x) => x.text)]
                      .filter(Boolean)
                      .join('\n'),
                  })
                }
              >
                <Plus />
                追加所选摘录
              </button>
            </div>
            <textarea
              rows={5}
              aria-label={i ? '改稿 B' : '原稿 A'}
              maxLength={65000}
              placeholder={i ? '粘贴修改后的版本' : '粘贴最初的版本'}
              value={s[k]}
              onChange={(e) => update({ [k]: e.target.value })}
            />
          </div>
        ))}
        <div className="row wrap">
          <button onClick={load}>
            <PlayCircle />
            夜拍示例
          </button>
          <button disabled={!s.a.trim() || !s.b.trim()} className="primary" onClick={start}>
            <GitCompareArrows />
            对比两版
          </button>
        </div>
      </div>
    )
  const change = (picks: Pick[]) => update({ picks, past: [...s.past.slice(-39), s.picks], future: [] })
  const select = (i: number, p: Pick) => {
    const list = [...s.picks]
    list[i] = p
    change(list)
  }
  function swap(i: number, j: number) {
    const rows = s.rows.map((x) => ({ ...x }))
    ;[rows[j].b, rows[i].b] = [rows[i].b, rows[j].b]
    ;[rows[j].leadB, rows[i].leadB] = [rows[i].leadB, rows[j].leadB]
    update({
      rows,
      picks: s.picks.map((x, k) => (k === i || k === j ? (rows[k].b ? 'b' : rows[k].a ? 'a' : 'omit') : x)),
      past: [],
      future: [],
    })
  }
  const locked = s.final != null
  return (
    <div className="revisions">
      <div className="row">
        <span className="kicker">
          <GitCompareArrows />
          {s.example ? '示例 · ' : ''}
          {s.rows.length} 组句子
        </span>
        <button onClick={() => open('pair')}>
          <Pencil />
          更换原稿或改稿
        </button>
      </div>
      <h1>挑出要留下的句子</h1>
      <div className="row wrap actions">
        <div className="flex slim">
          <button disabled={locked} onClick={() => change(s.rows.map((x) => (x.a ? 'a' : 'omit')))}>
            全选原稿
          </button>
          <button disabled={locked} onClick={() => change(s.rows.map((x) => (x.b ? 'b' : 'omit')))}>
            全选改稿
          </button>
        </div>
        <div className="flex slim">
          <Icon
            title="撤销选择"
            disabled={locked || !s.past.length}
            onClick={() =>
              update({ picks: s.past.at(-1)!, past: s.past.slice(0, -1), future: [s.picks, ...s.future] })
            }
          >
            <Undo2 />
          </Icon>
          <Icon
            title="重做选择"
            disabled={locked || !s.future.length}
            onClick={() =>
              update({ picks: s.future[0], past: [...s.past, s.picks], future: s.future.slice(1) })
            }
          >
            <Redo2 />
          </Icon>
        </div>
      </div>
      <Flags s={s} />
      {locked && (
        <button className="outline mt" onClick={() => open('reset')}>
          手动微调中 · 恢复逐句选择
        </button>
      )}
      {s.rows.map((r, i) => (
        <div className="unit" key={i}>
          <div className="choices">
            {(['a', 'b'] as const).map((k, side) => {
              const yes = s.picks[i] === k || s.picks[i] === 'both'
              return (
                <button
                  className="sentence"
                  key={k}
                  onClick={() => select(i, k)}
                  aria-pressed={yes}
                  disabled={locked || !r[k]}
                >
                  <span>
                    {side ? '改稿' : '原稿'} {i + 1} {yes && <Check />}
                  </span>
                  {r[k] || '—'}
                </button>
              )
            })}
          </div>
          <div className="row">
            <div className="flex slim">
              <button
                className="tiny"
                aria-pressed={s.picks[i] === 'both'}
                disabled={locked || !r.a || !r.b}
                onClick={() => select(i, 'both')}
              >
                两句都要
              </button>
              <button
                className="tiny"
                aria-pressed={s.picks[i] === 'omit'}
                disabled={locked}
                onClick={() => select(i, 'omit')}
              >
                略过
              </button>
            </div>
            <div className="flex slim">
              <small>改句</small>
              <Icon title="上移配对" disabled={!i || locked} onClick={() => swap(i, i - 1)}>
                <ArrowUp />
              </Icon>
              <Icon
                title="下移配对"
                disabled={i === s.rows.length - 1 || locked}
                onClick={() => swap(i, i + 1)}
              >
                <ArrowDown />
              </Icon>
            </div>
          </div>
        </div>
      ))}
      <p className="sub">自动按句配对，顺序不符可移动改句。调整配对将重设相关行选择及撤销历史。</p>
      <div className="row wrap mt">
        <button onClick={() => c.sendTo('read')}>
          <BookOpen />
          返回阅读
        </button>
        <button
          className="primary"
          disabled={!getDraft(s).text.trim()}
          onClick={() => (getDraft(s).warn ? open('check') : c.copy(getDraft(s).text))}
        >
          <ClipboardCopy />
          复制终稿
        </button>
      </div>
    </div>
  )
}
