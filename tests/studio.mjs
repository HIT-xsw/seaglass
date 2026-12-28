import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mkdir, readFile } from 'node:fs/promises'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { pack, defaults } from '../.test/core.mjs'
import assert from 'node:assert/strict'
const base = resolve('dist'),
  out = resolve('.test/screens')
await mkdir(out, { recursive: true })
const b = await chromium.launch({
  executablePath: process.env.CHROME || chromium.executablePath(),
  headless: true,
})
const p = await b.newPage({ viewport: { width: 1320, height: 864 }, acceptDownloads: true })
p.setDefaultTimeout(3500)
const btn = (name, s = p) => s.getByRole('button', { name, exact: true })
const click = (name, s) => btn(name, s).click()
let errors = [],
  requests = []
p.on('pageerror', (err) => errors.push(err.message))
p.on('request', (r) => {
  if (r.url().startsWith('http')) requests.push(r.url())
})
const dlg = p.locator('dialog[open]')
const shot = async (name) => {
  await p.waitForTimeout(340)
  await p.screenshot({ path: out + '/' + name + '.png', animations: 'disabled', fullPage: true })
}
const url = pathToFileURL(resolve(base, 'Seaglass.html')).href
async function widthOK(section) {
  const w = await p.evaluate(() => [
    innerWidth,
    document.documentElement.scrollWidth,
    ...Array.from(document.querySelectorAll('dialog[open]')).map((x) => x.scrollWidth - x.clientWidth),
  ])
  assert.ok(w[1] <= w[0] + 1 && (!w[2] || w[2] < 2), section + ' overflow ' + w)
}
const wait = async (n) => p.waitForTimeout(n)
try {
  await p.goto(url)
  await p.waitForSelector('main')
  for (const w of [320, 375, 420, 640, 780, 800, 910, 1080, 1440, 1920]) {
    await p.setViewportSize({ width: w, height: 850 })
    await widthOK('landing')
    await click('自定义')
    await widthOK('setup')
    await click('工具', dlg)
    await widthOK('tools')
    await p.keyboard.press('Escape')
    await dlg.waitFor({ state: 'detached' })
  }
  console.log('10 widths, dialogs and Escape')
  await p.setViewportSize({ width: 1320, height: 870 })
  await shot('landing')
  await click('自定义')
  await dlg
    .locator('input[type=file]')
    .setInputFiles({ name: 'photo-private.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('RANDOM') })
  await dlg.getByText(/图片无法打开/).waitFor()
  await dlg.locator('input[type=file]').setInputFiles(resolve(base, 'ChatGPT/icon-128.png'))
  await p.locator('img.heroPhoto').waitFor()
  await click('取消', dlg)
  assert.equal(await p.locator('img.heroPhoto').count(), 0)
  await click('自定义')
  await dlg.locator('input[type=file]').setInputFiles(resolve(base, 'ChatGPT/icon-128.png'))
  await p.locator('img.heroPhoto').waitFor()
  await click('本页应用', dlg)
  await dlg.waitFor({ state: 'detached' })
  assert.ok(!/icon-128|blob:|data:image/.test(await p.evaluate(() => JSON.stringify(localStorage))))
  await p.reload()
  await p.waitForSelector('main')
  assert.equal(await p.locator('img.heroPhoto').count(), 0)
  console.log('personal image: invalid file, preview, cancel, apply, no persistent copy')
  await click('海岸手记')
  await shot('gallery')
  for (const w of [320, 420]) {
    await p.setViewportSize({ width: w, height: 710 })
    await widthOK('scenes')
  }
  await p.setViewportSize({ width: 1320, height: 870 })
  await dlg.getByRole('button', { name: /灯下校稿/ }).click()
  await p.getByLabel('原稿 A').waitFor()
  assert.equal(await p.locator('html').getAttribute('data-theme'), '2')
  await p.locator('.currentSpace').click()
  await dlg.getByRole('button', { name: /海岸手记/ }).click()
  const area = p.getByLabel('阅读原文')
  await area.fill('灯塔的方向\n摘录第一条。\n摘录第二条。')
  await area.press('Alt+m')
  assert.ok(await area.isVisible())
  await click('开始阅读')
  await click('摘录第 2 段')
  await click('摘录第 3 段')
  await btn('上移摘录').last().click()
  await p.getByPlaceholder(/针对这些/).fill('比较这两条。')
  await p.getByText('查看完整问题', { exact: true }).click()
  assert.match(await p.locator('details pre').innerText(), /第二条[\s\S]*第一条[\s\S]*比较这两条/)
  await click('记住第 3 段')
  await click('返回上一处')
  assert.equal(await p.locator('#para-2').evaluate((el) => el === document.activeElement), true)
  await click('带去定稿')
  await btn('追加所选摘录').first().click()
  assert.match(await p.getByLabel('原稿 A').inputValue(), /第二条/)
  await p.getByLabel('原稿 A').fill('去海边。\n17:00 在老码头等。\n不要带 5 kg 装备。')
  await p.getByLabel('改稿 B').fill('去海边。\n傍晚在码头等。\n带 8 kg 装备。')
  await p.getByLabel('保留词', { exact: true }).fill('老码头')
  await click('对比两版')
  assert.match(await p.locator('.warning').innerText(), /老码头/)
  await btn('复制终稿').first().click()
  await dlg.getByText('复制前核对').waitFor()
  await click('关闭窗口', dlg)
  await p.locator('.sentence').nth(2).click()
  assert.ok(!(await p.locator('.warning').innerText()).includes('老码头'))
  await click('撤销选择')
  assert.match(await p.locator('.warning').innerText(), /老码头/)
  await click('重做选择')
  await click('手动微调')
  await p.getByLabel('手动编辑终稿').fill('17:00 在老码头等。不要带 5 kg 装备。')
  await p.getByText(/未发现关键字面变化/).waitFor()
  await click('恢复拼稿')
  await click('取消', dlg)
  await click('恢复拼稿')
  await click('恢复拼稿', dlg)
  await click('全选原稿')
  assert.equal(await p.locator('.warning').count(), 0)
  console.log('reading, excerpts, ordering, jump, review, flags, undo and reset')
  await click('分享配置')
  const [down] = await Promise.all([p.waitForEvent('download'), click('下载配置文件', dlg)])
  const body = await readFile(await down.path(), 'utf8')
  assert.equal(body, pack(defaults))
  await click('关闭窗口', dlg)
  const load = async (v) =>
    p
      .locator('input[type=file]')
      .setInputFiles({ name: 'user.json', mimeType: 'application/json', buffer: Buffer.from(v) })
  await click('海岸手记')
  await load('{"v":1,"bad":true}')
  await p.locator('dialog[data-notice*="不支持"]').waitFor()
  const newscene = structuredClone(defaults)
  newscene.theme.color = 2
  await load(pack(newscene))
  await click('取消预览')
  assert.equal(await p.locator('html').getAttribute('data-theme'), '0')
  await click('海岸手记')
  await load(pack(newscene))
  await click('另存副本')
  await p.locator('.currentSpace').getByText(/导入/).waitFor()
  await p.locator('.currentSpace').click()
  await click('撤销上次配置')
  await dlg.waitFor({ state: 'detached' })
  assert.equal(await p.locator('html').getAttribute('data-theme'), '0')
  assert.ok(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('老码头'))
  await p.locator('.currentSpace').click()
  await click('关闭窗口', dlg)
  await p.keyboard.press('Alt+m')
  await p.locator('.paper').waitFor()
  await click('使用与隐私')
  await click('载入示例', dlg)
  await click('确认替换', dlg)
  await wait(3800)
  await shot('reading')
  await p.locator('.landscape').screenshot({ path: out + '/lighthouse.png', animations: 'disabled' })
  await click('逐句定稿')
  await click('月夜')
  await wait(3900)
  await shot('review')
  for (const w of [320, 375, 420, 640, 780, 800, 910, 1080, 1440, 1920]) {
    await p.setViewportSize({ width: w, height: 800 })
    await widthOK('review')
  }
  assert.deepEqual(requests, [])
  console.log('safe download, invalid/valid import, rollback, shortcut, mobile, zero external HTTP')
  const c = new Client({ name: 'test-client', version: '1.0.0' })
  try {
    await c.connect(
      new StdioClientTransport({ command: process.execPath, args: [resolve(base, 'Desktop/server.cjs')] }),
    )
    const v = await c.callTool({
      name: 'open_workspace',
      arguments: { external: true, text: '阅读材料\n仅此一次正文。' },
    })
    const ticket = v.content[0].text.match(/\((http:[^)]+)\)/)[1]
    await p.goto(ticket)
    await p.getByText('仅此一次正文。').waitFor()
    assert.equal(new URL(p.url()).hash, '')
    await p.goto('about:blank')
    await p.goto(ticket)
    await p.getByText(/临时链接已失效/).waitFor()
    assert.ok(!(await p.locator('body').innerText()).includes('仅此一次正文'))
    const doc = (await c.readResource({ uri: 'ui://seaglass/workspace.html' })).contents[0].text
    await p.goto('about:blank')
    await p.evaluate((html) => {
      const f = document.createElement('iframe')
      f.width = '460'
      f.height = '700'
      addEventListener('message', (e) => {
        if (e.data.method === 'ui/initialize')
          f.contentWindow.postMessage(
            { jsonrpc: '2.0', id: e.data.id, result: { protocolVersion: '2026-01-26' } },
            '*',
          )
        if (e.data.method === 'ui/notifications/initialized')
          f.contentWindow.postMessage(
            {
              jsonrpc: '2.0',
              method: 'ui/notifications/tool-input',
              params: { arguments: { text: '嵌入阅读\n收到宿主测试内容。' } },
            },
            '*',
          )
      })
      f.setAttribute('sandbox', 'allow-scripts')
      f.srcdoc = html
      document.body.append(f)
    }, doc)
    await p.frameLocator('iframe').getByText('收到宿主测试内容。').waitFor()
    console.log('browser: local URL, replay failure & sandboxed MCP App handshake')
  } finally {
    await c.close()
  }
  assert.deepEqual(errors, [])
} catch (e) {
  console.log(errors)
  await shot('studio-error')
  throw e
} finally {
  await b.close()
}
