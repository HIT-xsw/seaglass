import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ListResourceTemplatesRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { checks, assemble, align } from './core'
const ui = 'ui://seaglass/workspace.html',
  mimeType = 'text/html;profile=mcp-app'
const page = readFileSync(join(__dirname, 'Seaglass.html'), 'utf8')
const srv = new Server(
  { name: 'seaglass', version: '1.0.0' },
  { capabilities: { resources: {}, tools: {} } },
)
const token = () => randomBytes(24).toString('hex')
const tickets = new Map<string, { payload: string; until: number }>()
let base = '',
  starting: Promise<void> | undefined
const http = createServer((req, res) => {
  const done = (code: number, data: string = '', type = 'text/plain') => {
    res.writeHead(code, {
      'Content-Type': type + '; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy':
        "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    })
    res.end(data)
  }
  if (!base || 'http://' + req.headers.host !== base) return done(403)
  if (req.method === 'GET' && req.url === '/') return done(200, page, 'text/html')
  if (req.method !== 'POST' || req.url !== '/read' || req.headers.origin !== base) return done(403)
  const k = String(req.headers['x-seaglass'] ?? ''),
    item = tickets.get(k)
  if (!item || Date.now() > item.until) return done(410)
  tickets.delete(k)
  return done(200, item.payload, 'application/json')
})
async function link(input: object) {
  if (!starting)
    starting = new Promise<void>((yes, no) => {
      http.once('error', no)
      http.listen(0, '127.0.0.1', () => {
        const addr = http.address()
        if (addr && typeof addr !== 'string') {
          base = 'http://127.0.0.1:' + addr.port
          yes()
        }
      })
    })
  await starting
  if (tickets.size >= 8) tickets.delete(tickets.keys().next().value!)
  const k = token()
  tickets.set(k, { payload: JSON.stringify(input), until: Date.now() + 600000 })
  setTimeout(() => tickets.delete(k), 600000).unref()
  return base + '/#once=' + k
}
const str = (description: string, maxLength = 50000) => ({ type: 'string', maxLength, description })
const schema = (properties: any, required: string[] = []) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
})
const hints = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
const metadata = {
  ui: { resourceUri: ui },
  'com.google.antigravity/ui': {
    entrypoints: [
      { type: 'aux_pane', title: 'Seaglass · 汐页', tabKey: 'resourceUri' },
      { type: 'global', title: 'Seaglass · 汐页' },
    ],
  },
}
const tools = [
  {
    name: 'open_workspace',
    title: '打开汐页工作空间',
    description:
      '在本机用汐页阅读或逐句改稿。仅传入用户明确指定的文本。无参数打开空白页。若用户要独立窗口，传 external=true，并把返回的临时链接原样交给用户。',
    inputSchema: schema({
      text: str('阅读材料'),
      a: str('原稿'),
      b: str('改稿'),
      external: { type: 'boolean', description: '生成仅本机可打开的单次链接' },
    }),
    _meta: metadata,
    annotations: { ...hints, idempotentHint: false },
  },
  {
    name: 'review_drafts',
    title: '检查改稿细节',
    description: '对比给定两版文本，报告数字、单位、否定词及指定短语的变化，供用户复核。',
    inputSchema: schema(
      {
        a: str('原稿'),
        b: str('改稿'),
        keep: { type: 'array', items: str('关键短语', 120), maxItems: 50 },
      },
      ['a', 'b'],
    ),
    annotations: hints,
  },
  {
    name: 'compose_question',
    title: '合并摘录与追问',
    description: '按给定顺序生成含引用的草稿，不会发送。',
    inputSchema: schema(
      {
        excerpts: { type: 'array', items: str('摘录', 5000), minItems: 1, maxItems: 20 },
        question: str('问题', 5000),
      },
      ['excerpts', 'question'],
    ),
    annotations: hints,
  },
]
const content = (text: string, isError = false) => ({ isError, content: [{ type: 'text' as const, text }] })
srv.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }))
srv.setRequestHandler(ListResourceTemplatesRequestSchema, async () => ({ resourceTemplates: [] }))
srv.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [{ uri: ui, name: 'seaglass', title: '汐页 · Seaglass', mimeType }],
}))
srv.setRequestHandler(ReadResourceRequestSchema, async (req) => {
  if (req.params.uri !== ui) throw Error('Unknown resource')
  return {
    contents: [
      {
        uri: ui,
        mimeType,
        text: page,
        _meta: { ui: { prefersBorder: false, csp: { connectDomains: [], resourceDomains: [] } } },
      },
    ],
  }
})
const input = z.string().max(50000)
srv.setRequestHandler(CallToolRequestSchema, async (req) => {
  try {
    const args = req.params.arguments ?? {}
    switch (req.params.name) {
      case 'open_workspace': {
        const { external, ...material } = z
          .object({
            a: input.optional(),
            b: input.optional(),
            text: input.optional(),
            external: z.boolean().optional(),
          })
          .strict()
          .parse(args)
        const flags = srv.getClientCapabilities()?.extensions ?? {}
        if (!external && ('io.modelcontextprotocol/ui' in flags || 'com.google.antigravity/ui' in flags))
          return content('已准备汐页工作空间。若没有可见界面，用 external=true 生成本机入口。')
        return content(
          '[打开汐页](' +
            (await link(material)) +
            ')  · 本机一次性链接，十分钟内有效。请保持客户端运行，不要转发。',
        )
      }
      case 'review_drafts': {
        const { a, b, keep } = z
          .object({
            a: input.min(1),
            b: input.min(1),
            keep: z.array(z.string().max(120)).max(50).default([]),
          })
          .strict()
          .parse(args)
        const rows = align(a, b),
          f = checks(a, b, keep)
        return content(
          JSON.stringify({
            pairs: rows.length,
            changed: rows.filter((r) => r.a !== r.b).length,
            missing: f.missing,
            added: f.added,
            note: '按文本匹配，仅作提示，需人工复核。',
          }),
        )
      }
      case 'compose_question': {
        const { excerpts, question } = z
          .object({
            excerpts: z.array(z.string().max(5000)).max(20).min(1),
            question: z.string().max(5000),
          })
          .strict()
          .parse(args)
        return content(assemble(excerpts, question))
      }
    }
    return content('未知工具', true)
  } catch (err) {
    return content(
      err instanceof z.ZodError
        ? '输入字段或文本长度不符合约定。'
        : '材料过长、为空或无法打开本机入口。请尝试缩短文本或直接打开 Seaglass.html。',
      true,
    )
  }
})
srv.onclose = () => {
  tickets.clear()
  if (http.listening) {
    http.closeAllConnections()
    http.close()
  }
}
srv.connect(new StdioServerTransport()).catch(() => {
  process.exitCode = 1
})
