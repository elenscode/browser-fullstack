import type { PyodideInterface } from 'pyodide'
import { dataFile, names, read, write, type Sources } from '../storage/files'
import bridge from './bridge.py?raw'

let py: PyodideInterface
async function boot(files: Sources) {
  const indexURL = new URL('/pyodide/', self.location.origin).href
  const { loadPyodide } = (await import(
    /* @vite-ignore */ indexURL + 'pyodide.mjs'
  )) as typeof import('pyodide')
  py = await loadPyodide({
    indexURL,
    stdout: (line) => console.log('[Python]', line),
    stderr: (line) => console.error('[Python]', line),
  })
  await py.loadPackage(['fastapi', 'httpcore', 'idna'])
  py.registerJsModule('workspace', {
    read_notes: () => read(dataFile),
    write_notes: async (text: string) => {
      await write(dataFile, text)
      postMessage({ type: 'notes', text })
    },
  })
  py.FS.mkdir('/backend')
  for (const name of names) py.FS.writeFile('/backend/' + name, files[name])
  await py.runPythonAsync(bridge)
  console.info('[FastAPI] Application started')
  postMessage({ type: 'ready', version: py.runPython('sys.version.split()[0]') })
}

self.onmessage = async ({ data }) => {
  const { id, type } = data
  try {
    if (type === 'start') return await boot(data.files)
    if (type === 'stop') {
      await py.runPythonAsync('await client.aclose()\nawait lifespan.__aexit__(None, None, None)')
      return postMessage({ type: 'stopped' })
    }
    const dispatch = py.globals.get('dispatch')
    try {
      const start = performance.now()
      const send = () => dispatch(JSON.stringify(data.request))
      const encoded = ['GET', 'HEAD'].includes(data.request.method)
        ? await send()
        : await navigator.locks.request('nativestack-notes', send)
      const result = JSON.parse(encoded)
      console.info(
        '[FastAPI]',
        data.request.method,
        data.request.url,
        result.status,
        Math.round(performance.now() - start) + 'ms',
      )
      postMessage({ type: 'response', id, result })
    } finally {
      dispatch.destroy()
    }
  } catch (e) {
    console.error('[FastAPI]', e)
    postMessage({ type: 'error', id, error: String(e) })
  }
}
