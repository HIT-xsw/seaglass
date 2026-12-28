import { build } from 'esbuild'
import { notices } from './notices.mjs'
import sharp from 'sharp'
import fs from 'node:fs/promises'
const get = (path) => fs.readFile(path, 'utf8')
const path = 'dist/ChatGPT/'
await fs.mkdir(path, { recursive: true })

const common = {
  metafile: true,
  bundle: true,
  minify: true,
  platform: 'browser',
  target: 'chrome120',
  legalComments: 'eof',
  define: { 'process.env.NODE_ENV': '"production"' },
}
const browser = await build({
  ...common,
  entryPoints: ['src/App.tsx', 'src/content.ts', 'src/background.ts', 'src/styles.css'],
  outdir: path,
})
await fs.writeFile(path + 'THIRD_PARTY_NOTICES.txt', await notices([browser]))
const css = await get(path + 'styles.css'),
  js = await get(path + 'App.js')
const html = (style, script) =>
  '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>汐页 · Seaglass 工作空间</title>' +
  style +
  '</head><body><div id="app"></div>' +
  script +
  '</body></html>'
const portable = html(
  '<style>' + css + '</style>',
  '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
)
await fs.writeFile('dist/Seaglass.html', portable)
await fs.writeFile(
  path + 'studio.html',
  html('<link rel="stylesheet" href="styles.css">', '<script src="App.js"></script>'),
)
const logo =
  '<svg width="128" height="128" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect x="1" y="1" width="38" height="38" rx="13" fill="#08655e"/><path d="M9 27q5-5 11-2t11-1m-20 7q4-3 9-1t9-1" stroke="white" stroke-width="1.8" stroke-linecap="round" fill="none"/><path fill="white" d="M14 23l2-9h6l2 10-5-2ZM14 13l5-6 5 6Z"/><circle cx="28" cy="13" r="3" fill="#f5c281"/></svg>'
const icons = {}
for (const n of [16, 32, 48, 128]) {
  const file = 'icon-' + n + '.png'
  icons[n] = file
  await sharp(Buffer.from(logo))
    .resize(n)
    .png()
    .toFile(path + file)
}
const manifest = {
  manifest_version: 3,
  name: '汐页 · Seaglass',
  version: '1.0.0',
  minimum_chrome_version: '120',
  description: '为 ChatGPT 切换阅读与定稿空间。个性排版、位置标记、多段摘录、逐句取舍与纯配置分享。',
  icons,
  action: { default_title: '打开或收起汐页', default_icon: icons },
  background: { service_worker: 'background.js' },
  permissions: ['activeTab', 'scripting', 'storage'],
  optional_host_permissions: ['https://chatgpt.com/*'],
  web_accessible_resources: [{ resources: ['studio.html'], matches: ['https://chatgpt.com/*'] }],
}
await fs.writeFile(path + 'manifest.json', JSON.stringify(manifest, null, 2))
await fs.mkdir('.test', { recursive: true })
await build({ entryPoints: ['src/core.ts'], platform: 'node', format: 'esm', outfile: '.test/core.mjs' })
try {
  await fs.access('scripts/desktop.mjs')
  await import('./desktop.mjs')
} catch (e) {
  if (e.code !== 'ENOENT' || !e.path?.endsWith('desktop.mjs')) throw e
}
console.log('Seaglass built', portable.length)
