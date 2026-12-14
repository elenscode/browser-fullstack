import main from '../../backend/main.py?raw'
import posts from '../../backend/posts.py?raw'
import storage from '../../backend/storage.py?raw'

export const defaults = { 'main.py': main, 'posts.py': posts, 'storage.py': storage }
export type Sources = typeof defaults
export type Source = keyof Sources
export const names = Object.keys(defaults) as Source[]
export const dataFile = 'notes.json'
export type Filename = Source | typeof dataFile

async function file(name: Filename) {
  if (!navigator.storage?.getDirectory)
    throw new Error('OPFS requires HTTPS or localhost in a supported browser.')
  const root = await navigator.storage.getDirectory()
  const dir = await root.getDirectoryHandle(name === dataFile ? 'data' : 'backend', { create: true })
  return dir.getFileHandle(name, { create: true })
}

export async function write(name: Filename, value: string) {
  const writable = await (await file(name)).createWritable()
  await writable.write(value)
  await writable.close()
  console.info('[OPFS] Saved', name)
}

export async function read(name: Filename) {
  return (await (await file(name)).getFile()).text()
}

export async function initialize(): Promise<Sources> {
  const root = await navigator.storage?.getDirectory?.()
  if (!root) throw new Error('OPFS requires HTTPS or localhost in a supported browser.')
  const sources = { ...defaults }
  const files: Filename[] = [...names, dataFile]
  for (const name of files) {
    const dir = await root.getDirectoryHandle(name === dataFile ? 'data' : 'backend', { create: true })
    try {
      await dir.getFileHandle(name)
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'NotFoundError')) throw err
      await write(name, name === dataFile ? '[]' : defaults[name])
    }
    if (name !== dataFile) sources[name] = await read(name)
  }
  console.info('[OPFS] Workspace loaded')
  return sources
}
