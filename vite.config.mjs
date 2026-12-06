import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [{
    name: 'roulette-offline-cache',
    apply: 'build',
    async writeBundle({ dir }) {
      const entries = await readdir(dir, { recursive: true, withFileTypes: true })
      const files = entries.filter(entry => entry.isFile())
        .map(entry => relative(dir, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
        .filter(file => file !== 'CNAME' && file !== 'sw.js')
        .sort()
      const worker = await readFile(new URL('./src/sw.js', import.meta.url), 'utf8')
      const hash = createHash('sha256').update(worker)
      for (const file of files) hash.update(file).update(await readFile(join(dir, file)))
      const manifest = { files, revision: hash.digest('hex').slice(0, 16) }
      await writeFile(join(dir, 'sw.js'), `const manifest = ${JSON.stringify(manifest)}\n${worker}`)
    },
  }],
})
