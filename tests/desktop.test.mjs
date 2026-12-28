import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import assert from 'node:assert/strict'
const page = await readFile('dist/Seaglass.html', 'utf8')
for (const dir of ['Codex/plugins/seaglass', 'Antigravity', 'WorkBuddy']) {
  test(dir.split('/')[0] + ' | MCP stdio + UI + private handoff', { timeout: 20000 }, async () => {
    const c = new Client(
      { name: 'test-client', version: '1.0.0' },
      {
        capabilities: {
          extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: ['text/html;profile=mcp-app'] } },
        },
      },
    )
    try {
      const base = resolve('dist/Desktop', dir)
      const conf = JSON.parse(
        await readFile(resolve(base, dir === 'Antigravity' ? 'mcp_config.json' : 'mcp.json'), 'utf8'),
      ).mcpServers.seaglass
      const server = resolve(base, conf.args[0].replace('$' + '{PLUGIN_ROOT}', base))
      await c.connect(new StdioClientTransport({ command: process.execPath, args: [server], cwd: base }))
      const { tools } = await c.listTools()
      assert.deepEqual(
        tools.map((x) => x.name),
        ['open_workspace', 'review_drafts', 'compose_question'],
      )
      const { resources } = await c.listResources()
      assert.equal(resources[0].uri, tools[0]._meta.ui.resourceUri)
      const {
        contents: [doc],
      } = await c.readResource({ uri: resources[0].uri })
      assert.equal(doc.mimeType, 'text/html;profile=mcp-app')
      assert.ok(doc.text === page)
      const ask = async (name, args) => {
        const v = await c.callTool({ name, arguments: args })
        assert.equal(v.isError, false)
        return v.content[0].text
      }
      const sample = 'SEA-PRIVATE-21042'
      const text = await ask('open_workspace', { text: sample })
      assert.ok(!text.includes('127.0.0.1') && !text.includes(sample))
      const report = JSON.parse(
        await ask('review_drafts', { a: '不要携带 30 kg。', b: '携带 5 kg。', keep: ['不要'] }),
      )
      assert.ok(
        report.missing.includes('30 kg') &&
          report.missing.includes('不要') &&
          report.added.includes('5 kg'),
      )
      assert.match(
        await ask('compose_question', { excerpts: ['甲', '乙'], question: '哪个？' }),
        /甲[\s\S]*乙[\s\S]*哪个？/,
      )
      assert.ok((await c.callTool({ name: 'review_drafts', arguments: { a: '', b: 'b' } })).isError)
      const link = await ask('open_workspace', { external: true, text: sample })
      const url = new URL(link.match(/\((http:[^)]+)\)/)[1])
      assert.equal(url.hostname, '127.0.0.1')
      assert.ok(!link.includes(sample))
      const initial = await fetch(url)
      assert.ok((await initial.text()) === page)
      const retrieve = async (origin) =>
        fetch(url.origin + '/read', {
          method: 'POST',
          headers: { Origin: origin, 'X-Seaglass': url.hash.slice(6) },
        })
      assert.equal((await retrieve('https://example.org')).status, 403)
      const ok = await retrieve(url.origin)
      assert.equal(ok.status, 200)
      assert.deepEqual(await ok.json(), { text: sample })
      assert.equal((await retrieve(url.origin)).status, 410)
    } finally {
      await c.close()
    }
  })
}
