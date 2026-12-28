import { launch, out, click } from './extension.mjs'
const { b, mount } = await launch()
try {
  const p = b.pages()[0]
  const r = await p.goto('https://chatgpt.com/', { waitUntil: 'domcontentloaded', timeout: 40000 })
  console.log('Real anonymous site', r?.status(), await p.title())
  if (!r?.ok()) throw Error('Anonymous site unavailable')
  const editor = p.locator('#prompt-textarea,main [contenteditable=true]').first()
  await editor.waitFor({ timeout: 14000 })
  const f = await mount(p)
  await p.waitForTimeout(1500)
  const accessible = () =>
    editor.evaluate((x) => {
      const r = x.getBoundingClientRect()
      return {
        top: r.top,
        left: r.left,
        right: r.right,
        width: r.width,
        visible: x.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)),
      }
    })
  console.log('input', await accessible())
  await p.screenshot({ path: out + '/live.png' })
  await click(f, '晚霞')
  await click(f, '展开工作区')
  await f.getByTitle('退出全屏').waitFor()
  await click(f, '退出全屏')
  await click(f, '收起侧栏')
  await p.waitForTimeout(500)
  console.log('collapsed', await accessible())
  await p.screenshot({ path: out + '/live-collapsed.png' })
} finally {
  await b.close()
}
