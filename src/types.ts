import type { Library, Pick, Row, Scene, Tool, View } from './core'
export type Clip = { id: string; text: string; use: boolean; src?: number }
export type Anchor = { id: string; label: string; at?: number; stale?: boolean; used?: boolean }
export type Session = {
  note: string
  buffer: string
  text: string
  a: string
  b: string
  clips: Clip[]
  anchors: Anchor[]
  question: string
  terms: string
  rows: Row[]
  picks: Pick[]
  past: Pick[][]
  future: Pick[][]
  active: number
  final?: string
  example: boolean
  editing: boolean
}
export const blank = (): Session => ({
  note: '',
  buffer: '',
  text: '',
  a: '',
  b: '',
  clips: [],
  anchors: [],
  question: '',
  terms: '',
  rows: [],
  picks: [],
  past: [],
  future: [],
  active: -1,
  example: false,
  editing: false,
})
export type Pop =
  | 'setup'
  | 'share'
  | 'help'
  | 'save'
  | 'profiles'
  | 'clear'
  | 'replace'
  | 'copy'
  | 'check'
  | 'pair'
  | 'reset'
  | 'disable'
  | 'remove'
  | 'stop'
  | 'import'
  | 'editSource'
  | 'none'
export type Ctx = {
  s: Session
  update: (patch: Partial<Session>) => void
  scene: Scene
  view: View
  toast: (msg: string) => void
  open: (id: Pop) => void
  copy: (s: string) => Promise<void>
  go: (id: string) => void
  mark: () => void
  back: () => void
  focus: (i: number) => void
  sendTo: (v: View) => void
}
export const toolView = (id: Tool): View => (id === 'result' || id === 'protect' ? 'edit' : 'read')
export type Snapshot = { scene: Scene; lib: Library; id: string; view?: View }
