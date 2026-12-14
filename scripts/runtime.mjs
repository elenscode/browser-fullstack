// Mirror only FastAPI's dependency tree, using the hashes shipped with Pyodide.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const source = 'node_modules/pyodide/'
const target = 'public/pyodide/'
const { version } = JSON.parse(await readFile(source + 'package.json'))
const { packages } = JSON.parse(await readFile(source + 'pyodide-lock.json'))
await mkdir(target, { recursive: true })
for (const name of [
  'pyodide.mjs',
  'pyodide.asm.mjs',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
]) {
  await copyFile(source + name, target + name)
}

const queue = new Set(['fastapi', 'httpcore', 'idna'])
for (const name of queue) {
  for (const dep of packages[name].depends) queue.add(dep.replaceAll('_', '-'))
}

const pending = [...queue]
const hash = (data) => createHash('sha256').update(data).digest('hex')
async function download() {
  while (pending.length) {
    const { file_name, sha256 } = packages[pending.pop()]
    const output = target + file_name
    const cached = await readFile(output).catch(() => null)
    if (cached && hash(cached) === sha256) continue
    const url = `https://cdn.jsdelivr.net/pyodide/v${version}/full/${file_name}`
    const { stdout } = await promisify(execFile)(
      'curl',
      ['-fsSL', '--retry', '2', '--max-time', '60', url],
      { encoding: 'buffer', maxBuffer: 32 * 1024 * 1024 },
    )
    if (hash(stdout) !== sha256) throw new Error('Checksum failed for ' + file_name)
    await writeFile(output, stdout)
  }
}
await Promise.all(Array.from({ length: 5 }, download))
console.log('Local Pyodide runtime ready', version)
