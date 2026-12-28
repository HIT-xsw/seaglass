const { resolve, join } = require('node:path')
const fs = require('node:fs')
const dir = join(__dirname, 'local-config')
fs.mkdirSync(dir, { recursive: true })
const save = (k, v) =>
  fs.writeFileSync(join(dir, k), typeof v === 'string' ? v : JSON.stringify(v, null, 2) + '\n')
const command = process.execPath,
  server = resolve(__dirname, 'server.cjs')
if (!fs.existsSync(server)) throw Error('Keep the Desktop folder together.')
const cfg = { command, args: [server] }
save('WorkBuddy.json', { mcpServers: { seaglass: { ...cfg, type: 'stdio' } } })
save('Antigravity.json', { mcpServers: { seaglass: cfg } })
save(
  'Codex.toml',
  '[mcp_servers.seaglass]\ncommand = ' +
    JSON.stringify(command) +
    '\nargs = [' +
    JSON.stringify(server) +
    ']\n',
)
console.log('Generated local examples in ' + dir + '\nYour app settings have not been changed.')
