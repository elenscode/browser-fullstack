import type { Sources } from '../storage/files'

type Reply = { status: number; headers: [string, string][]; body: string }
type Pending = { resolve: (r: Reply) => void; reject: (e: Error) => void }

class Backend {
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  pending = new Map<number, Pending>()
  sequence = 0
  retired = false
  start(files: Sources, notes: (text: string) => void) {
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Python startup timed out')), 60000)
      this.worker.onerror = (event) => {
        clearTimeout(timer)
        const error = new Error(event.message || 'Worker failed to load')
        reject(error)
        this.close(error)
      }
      this.worker.onmessage = ({ data }) => {
        if (data.type === 'notes') return notes(data.text)
        if (data.type === 'stopped') return this.close()
        if (data.id === undefined) {
          clearTimeout(timer)
          if (data.type === 'ready') resolve(data.version)
          else reject(new Error(data.error))
          return
        }
        const item = this.pending.get(data.id)
        this.pending.delete(data.id)
        if (data.error) item?.reject(new Error(data.error))
        else item?.resolve(data.result)
        if (this.retired && !this.pending.size) this.worker.postMessage({ type: 'stop' })
      }
      this.worker.postMessage({ type: 'start', files })
    })
  }
  retire() {
    this.retired = true
    if (!this.pending.size) this.worker.postMessage({ type: 'stop' })
    setTimeout(() => this.close(), 12000)
  }
  close(error = new Error('Backend stopped')) {
    this.worker.terminate()
    this.pending.forEach((p) => p.reject(error))
    this.pending.clear()
  }
  request(payload: unknown) {
    return new Promise<Reply>((resolve, reject) => {
      const id = ++this.sequence
      const timeout = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error('Request timed out'))
      }, 15000)
      this.pending.set(id, {
        resolve: (r) => {
          clearTimeout(timeout)
          resolve(r)
        },
        reject: (e) => {
          clearTimeout(timeout)
          reject(e)
        },
      })
      this.worker.postMessage({ type: 'request', id, request: payload })
    })
  }
}

let active: Backend | undefined
export async function restart(files: Sources, notes: (text: string) => void) {
  const next = new Backend()
  try {
    const version = await next.start(files, notes)
    active?.retire()
    active = next
    return version
  } catch (error) {
    next.close()
    throw error
  }
}

// Same-origin text/JSON requests only. External requests are made by Python.
export async function apiFetch(path: string | Request, options?: RequestInit): Promise<Response> {
  if (!active) throw new Error('Python is starting')
  const request = new Request(path, options)
  const url = new URL(request.url)
  if (url.origin !== location.origin) throw new Error('Expected a local API path')
  const result = await active.request({
    method: request.method,
    url: url.pathname + url.search,
    headers: Array.from(request.headers.entries()),
    body: await request.text(),
  })
  const empty = request.method === 'HEAD' || [204, 205, 304].includes(result.status)
  return new Response(empty ? null : result.body, { status: result.status, headers: result.headers })
}
