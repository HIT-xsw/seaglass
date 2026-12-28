import fs from 'node:fs/promises'
export async function notices(builds) {
  const names = new Set()
  for (const build of builds)
    for (const file of Object.keys(build.metafile.inputs)) {
      const pkg = file.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1]
      if (pkg) names.add(pkg)
    }
  const lines = ['Third-party notices for packaged runtime components', '']
  for (const dir of [...names].sort()) {
    const meta = JSON.parse(await fs.readFile(dir + '/package.json', 'utf8'))
    const files = (await fs.readdir(dir)).filter((x) => /^(LICENSE|COPYING|NOTICE)(\.txt|\.md)?$/i.test(x))
    lines.push(
      '---------------------------------------',
      meta.name + ' ' + meta.version + ' (' + meta.license + ')',
    )
    if (!files.length) console.warn('License not found', dir)
    for (const file of files) lines.push(await fs.readFile(dir + '/' + file, 'utf8'))
  }
  return lines.join('\n')
}
