import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
export const out = resolve('.test/screens')
export async function launch() {
  await mkdir(out, { recursive: true })
  const ext = resolve(process.env.APP_DIR || 'dist/ChatGPT')
  const b = await chromium.launchPersistentContext('', {
    executablePath: process.env.CHROME || chromium.executablePath(),
    headless: true,
    locale: 'zh-CN',
    args: [
      '--disable-extensions-except=' + ext,
      '--load-extension=' + ext,
      '--enable-unsafe-extension-debugging',
      '--no-first-run',
    ],
    viewport: { width: 1480, height: 940 },
  })
  b.setDefaultTimeout(7000)
  const cdp = await b.browser().newBrowserCDPSession()
  try {
    const id = b.serviceWorkers().length
      ? new URL(b.serviceWorkers()[0].url()).hostname
      : (await cdp.send('Extensions.loadUnpacked', { path: ext })).id
    const worker = b.serviceWorkers()[0] ?? (await b.waitForEvent('serviceworker'))
    const errors = []
    async function action(p) {
      await p.bringToFront()
      const { targetInfos } = await cdp.send('Target.getTargets', { filter: [{ type: 'tab' }] })
      const info = targetInfos.find((t) => t.url === p.url()) ?? targetInfos[0]
      assert.ok(info)
      await cdp.send('Extensions.triggerAction', { id, targetId: info.targetId })
    }
    async function mount(p) {
      p.on('pageerror', (e) => errors.push(e.message))
      await action(p)
      const f =
        p.frames().find((a) => a.url().startsWith('chrome-extension://' + id)) ??
        (await p.waitForEvent('framenavigated', {
          predicate: (a) => a.url().startsWith('chrome-extension://' + id),
        }))
      await f.locator('.shell').waitFor()
      return f
    }
    return { b, worker, action, mount, errors }
  } catch (e) {
    await b.close()
    throw e
  }
}
export const btn = (f, name) => f.getByRole('button', { name, exact: true })
export const click = (f, name) => btn(f, name).click()
