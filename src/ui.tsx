import { useRef, useEffect, useId, ReactNode } from 'react'
import { X } from 'lucide-react'
import { swatches } from './core'
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 40 40" aria-hidden>
      <rect x="1" y="1" width="38" height="38" rx="13" fill="currentColor" />
      <path
        d="M9 27q5-5 11-2t11-1m-20 7q4-3 9-1t9-1"
        stroke="var(--on)"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      <path fill="var(--on)" d="M14 23l2-9h6l2 10-5-2ZM14 13l5-6 5 6Z" />
      <circle cx="28" cy="13" r="3" fill="#f5c281" />
    </svg>
  )
}
export function Icon({
  title,
  children,
  onClick,
  active = false,
  disabled = false,
}: {
  title: string
  children: ReactNode
  onClick: () => void
  active?: boolean
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      className={'icon' + (active ? ' selected' : '')}
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}
export function Themes({ value, set }: { value: number; set: (n: number) => void }) {
  return (
    <div className="swatches" role="group" aria-label="主题配色">
      {swatches.map((t, i) => (
        <button
          type="button"
          key={i}
          style={{
            background: 'linear-gradient(145deg,' + t.sky + ' 25%,' + t.edge + ' 54%,' + t.sea + ' 56%)',
          }}
          aria-label={t.name}
          title={t.name}
          aria-pressed={value === i}
          onClick={() => set(i)}
        />
      ))}
    </div>
  )
}
export function Dialog({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId()
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={wide ? 'big' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = ref.current!.getBoundingClientRect()
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            close()
        }
      }}
    >
      <div className="dialoghead row">
        <h2 id={id}>{title}</h2>
        <Icon title="关闭窗口" onClick={close}>
          <X />
        </Icon>
      </div>
      <div className="dialogbody">{children}</div>
    </dialog>
  )
}
export function Toggle({
  text,
  on,
  change,
  disabled,
}: {
  text: string
  on: boolean
  change: (x: boolean) => void
  disabled?: boolean
}) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={on} disabled={disabled} onChange={(e) => change(e.target.checked)} />
      <span>{text}</span>
    </label>
  )
}
export function Slider({
  name,
  value,
  min,
  max,
  change,
  unit = 'px',
  step = 1,
}: {
  name: string
  value: number
  min: number
  max: number
  change: (n: number) => void
  unit?: string
  step?: number
}) {
  return (
    <label className="slide">
      <span>{name}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        step={step}
        onChange={(e) => change(+e.target.value)}
      />
      <output>
        {value} {unit}
      </output>
    </label>
  )
}
export function FilePick({ onLoad, children }: { onLoad: (t: string) => void; children: ReactNode }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        hidden
        ref={ref}
        type="file"
        accept=".json,application/json"
        onChange={async (e) => {
          const f = e.currentTarget.files?.[0]
          e.currentTarget.value = ''
          if (f)
            try {
              onLoad(f.size <= 20000 ? await f.text() : '')
            } catch {
              onLoad('')
            }
        }}
      />
      <button className="outline" onClick={() => ref.current?.click()}>
        {children}
      </button>
    </>
  )
}
