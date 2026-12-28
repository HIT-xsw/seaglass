import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  align,
  defaults,
  emptyLib,
  builtins,
  resolved,
  finalDraft,
  parseScene,
  pack,
  checks,
  demo,
  sentences,
  combineScene,
  assemble,
  swatches,
  usable,
} from '../.test/core.mjs'
test('built-in scene integrity and locked preferences on restart', () => {
  const lib = emptyLib()
  assert.equal(Object.keys(builtins).length, 4)
  for (const { data } of Object.values(lib.scenes)) assert.deepEqual(parseScene(pack(data)).scene, data)
  lib.prefs.font = lib.prefs.shortcut = true
  lib.locked = {
    theme: { ...defaults.theme, size: 21, code: 'courier' },
    keys: { mode: 'Alt+O', back: 'Alt+J' },
  }
  const scene = resolved(lib, lib.scenes.lamp.data)
  assert.equal(scene.theme.size, 21)
  assert.equal(scene.theme.code, 'courier')
  assert.equal(scene.theme.color, 2)
  assert.equal(scene.keys.mode, 'Alt+O')
})
test('configuration round trip', () => assert.deepEqual(parseScene(pack(defaults)).scene, defaults))
test('no personal fields in template', () => {
  const leak = 'private-7132'
  const text = pack({
    ...defaults,
    title: leak,
    history: leak,
    note: leak,
    theme: { ...defaults.theme, note: leak },
    keys: { ...defaults.keys, note: leak },
  })
  assert(!text.includes(leak))
  assert(!pack({ ...defaults, theme: { ...defaults.theme, accent: '#123456' } }, false).includes('123456'))
})
test('invalid fields and limits', () => {
  for (const rule of [
    { v: 2 },
    { theme: { ...defaults.theme, face: 'url(...)' } },
    { keys: { mode: 'Alt+M', back: 'Alt+M' } },
    { panel: 905 },
    { slots: { ...defaults.slots, top: ['notes'] } },
    { css: '@import' },
    { link: 'x' },
    { theme: { ...defaults.theme, accent: 'red;background:black' } },
  ])
    assert.throws(() => parseScene(JSON.stringify({ ...defaults, ...rule })))
  assert.throws(() => parseScene('{'))
  assert.throws(() => parseScene('x'.repeat(18000)))
})
test('optional module disabled safely', () => {
  const config = parseScene(
    JSON.stringify({ ...defaults, slots: { ...defaults.slots, more: ['custom2'] } }),
  )
  assert.deepEqual(config.unsupported, ['custom2'])
  assert.deepEqual(config.scene, defaults)
})
test('user preferences override imported scene independently', () => {
  const other = structuredClone(defaults)
  other.dock = 'left'
  other.theme.size = 20
  other.theme.color = 2
  other.keys.mode = ''
  const chosen = combineScene(defaults, other, { ...emptyLib().prefs, font: true }, true, true)
  assert.equal(chosen.theme.size, 17)
  assert.equal(chosen.theme.color, 2)
  assert.equal(chosen.dock, 'left')
  assert.equal(chosen.keys.mode, 'Alt+M')
  assert.equal(combineScene(defaults, other, emptyLib().prefs, false, true).theme.color, 0)
})
test('sentence splitting in Chinese, English and code', () => {
  assert.deepEqual(sentences('集合。天亮！\nMeet at 2.5. Go!'), ['集合。', '天亮！', 'Meet at 2.5.', 'Go!'])
  assert.equal(
    sentences(
      '- A. B.\n' + String.fromCharCode(96).repeat(3) + 'js\na; b;\n' + String.fromCharCode(96).repeat(3),
    ).length,
    2,
  )
})
test('draft combinations and insertions', () => {
  const rows = align(demo.a, demo.b)
  assert.equal(rows.length, 3)
  let text = finalDraft(rows, ['b', 'a', 'b'])
  assert(text.includes('17:00') && text.includes('手机') && !text.includes('傍晚'))
  assert.deepEqual(
    align('甲。丙。', '甲。乙。丙。').map((r) => r.a),
    ['甲。', '', '丙。'],
  )
  assert.throws(() => align('这。'.repeat(2000), '那。'))
})
test('numeric, unit, negation and protected terms', () => {
  const f = checks('周六 17:00 老码头 10 kg。可以', '晚上 7:00 10 g。不可以', ['老码头'])
  assert.deepEqual(f.missing, ['17:00', '10 kg', '老码头'])
  assert.deepEqual(f.added, ['7:00', '10 g', '不可以'])
})
test('round-trips Chinese and English paragraphs and catches repeated omissions', () => {
  const a = '第一句。第二句！\n\nNow. Next.\n- 列表。',
    b = '开头。下一句！\n\nOne. Two.\n- a\n- b'
  const rows = align(a, b)
  assert.equal(
    finalDraft(
      rows,
      rows.map((r) => (r.a ? 'a' : 'omit')),
    ),
    a,
  )
  assert.equal(
    finalDraft(
      rows,
      rows.map((r) => (r.b ? 'b' : 'omit')),
    ),
    b,
  )
  assert.deepEqual(checks('17:00，17:00', '17:00', []).missing, ['17:00'])
})
test('excerpt ordering and markup stay text', () =>
  assert.equal(assemble(['b', '<a>\na'], 'why'), '[1] > b\n\n[2] > <a>\n> a\n\nwhy'))
test('palette fallback maintains contrast', () => {
  for (const [i, t] of swatches.entries()) assert(usable(t.accent, i === 2))
  assert(!usable('#ffffff', false))
})
