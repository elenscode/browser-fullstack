import { createRoot } from 'react-dom/client'
import { useState, useEffect, useLayoutEffect, useCallback, useRef, lazy, Suspense } from 'react'
import {
  Box,
  Check,
  ChevronRight,
  CircleAlert,
  HardDrive,
  LoaderCircle,
  PanelLeftOpen,
  RotateCw,
  Save,
  X,
  Zap,
} from 'lucide-react'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import './style.css'
import {
  dataFile,
  defaults,
  initialize,
  names,
  read,
  write,
  type Source,
  type Sources,
  type Filename,
} from './storage/files'
import { restart } from './runtime/client'
import { Files, FileIcon } from './components/Files'
import Preview from './preview/Preview'

const Editor = lazy(() => import('./components/Editor'))
type Issue = { message: string; file?: Source; line?: number }
function diagnose(error: unknown): Issue {
  const text = error instanceof Error ? error.message : String(error)
  const location = Array.from(text.matchAll(/File "\/backend\/(\w+\.py)", line (\d+)/g)).at(-1)
  const message = text.trim().split('\n').at(-1) || 'Cannot start Python'
  if (location && names.includes(location[1] as Source))
    return { message, file: location[1] as Source, line: Number(location[2]) }
  return { message }
}

function App() {
  // Monaco publishes edits synchronously. Ctrl+S may precede the next React render.
  const buffer = useRef<Sources>(defaults)
  const [sources, renderSources] = useState<Sources>(defaults)
  const setSources = useCallback((files: Sources) => {
    buffer.current = files
    renderSources(files)
  }, [])
  const [saved, setSaved] = useState<Sources>(defaults)
  const [notes, setNotes] = useState('[]')
  const [connected, setConnected] = useState(false)
  const [issue, setIssue] = useState<Issue>()
  const [active, setActive] = useState<Filename>('main.py')
  const [tabs, setTabs] = useState<Filename[]>(names)
  const [position, setPosition] = useState('Ln 1, Col 1')
  const [version, setVersion] = useState(0)
  const [python, setPython] = useState('')
  const [busy, setBusy] = useState(true)
  const [success, setSuccess] = useState(false)
  const [sidebar, setSidebar] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const [mobile, setMobile] = useState<'editor' | 'preview'>('editor')
  const [split, setSplit] = useState(56)
  const workspace = useRef<HTMLDivElement>(null)
  const confirm = useRef<HTMLDialogElement>(null)
  const dirty: Filename[] = names.filter((name) => sources[name] !== saved[name])
  function open(file: Filename) {
    setActive(file)
    setTabs((prev) => (prev.includes(file) ? prev : [...prev, file]))
    if (file === dataFile)
      read(dataFile)
        .then(setNotes)
        .catch((e) => setIssue(diagnose(e)))
  }
  function close(file: Filename) {
    const rest = tabs.filter((f) => f !== file)
    if (active === file && rest.length) setActive(rest[Math.max(0, tabs.indexOf(file) - 1)])
    setTabs(rest)
  }
  const change = useCallback(
    (file: Source, value: string) => setSources({ ...buffer.current, [file]: value }),
    [setSources],
  )
  async function run(action: 'load' | 'save' | 'restart' | 'restore') {
    setBusy(true)
    setIssue(undefined)
    setSuccess(false)
    try {
      let files = saved
      if (!connected) {
        files = await initialize()
        setNotes(await read(dataFile))
        setConnected(true)
        setSources(files)
        setSaved(files)
      } else if (action === 'save' || action === 'restore') {
        files = action === 'restore' ? defaults : buffer.current
        for (const name of names)
          if (action === 'restore' || files[name] !== saved[name]) await write(name, files[name])
        setSaved(files)
        if (action === 'restore') setSources(files)
      }
      setPython(await restart(files, setNotes))
      setVersion((v) => v + 1)
      if (action === 'save') setSuccess(true)
    } catch (e) {
      console.error('[Runtime]', e)
      const info = diagnose(e)
      setIssue(info)
      if (info.file) open(info.file)
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    void run('load')
  }, [])
  useEffect(() => {
    if (!success) return
    const timer = setTimeout(() => setSuccess(false), 2000)
    return () => clearTimeout(timer)
  }, [success])
  useLayoutEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (!busy && connected && !confirm.current?.open) void run('save')
      }
      if (e.key === 'Escape') setExpanded(false)
    }
    function unload(e: BeforeUnloadEvent) {
      if (dirty.length) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('keydown', key, true)
    window.addEventListener('beforeunload', unload)
    return () => {
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('beforeunload', unload)
    }
  })
  const status = busy
    ? version
      ? 'Restarting'
      : 'Starting'
    : issue
      ? version
        ? 'Previous version'
        : 'Error'
      : 'Running'
  return (
    <main className="h-dvh flex flex-col">
      <header className="topbar flex items-center">
        <img src="/stack.svg" width="28" height="28" alt="" />
        <h1>NativeStack</h1>
        <span className="project flex items-center">
          <span>/</span>web-browser-native-fullstack
        </span>
        <div role="status" className={'status ml-auto ' + (busy ? 'loading' : issue ? 'error' : '')}>
          <i />
          {status}
        </div>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => run('restart')}
          title="Restart using saved files"
        >
          <RotateCw size={15} className={busy ? 'animate-spin' : ''} />
          <span>Restart</span>
        </button>
        <button
          className="primary"
          disabled={!connected || busy}
          onClick={() => run('save')}
          title="Save all and restart (Ctrl/Cmd+S)"
        >
          {success && !dirty.length ? <Check size={15} /> : <Save size={15} />}{' '}
          {success && !dirty.length ? 'Saved' : 'Save'}
          <kbd>{navigator.platform.includes('Mac') ? '⌘ S' : 'Ctrl S'}</kbd>
        </button>
      </header>
      <div className="mobile-switch">
        <button
          onClick={() => {
            setExpanded(false)
            setMobile('editor')
          }}
          aria-pressed={mobile === 'editor' && !expanded}
        >
          Editor
        </button>
        <button onClick={() => setMobile('preview')} aria-pressed={mobile === 'preview' || expanded}>
          Preview
        </button>
      </div>
      {issue?.message && (
        <div className="issue flex items-center gap-2" role="alert">
          <CircleAlert size={16} />
          <span>
            {issue.file && issue.file + ':' + issue.line + ' · '}
            {issue.message}
          </span>
          <button
            className="icon ml-auto"
            title="Dismiss error"
            onClick={() => setIssue({ ...issue, message: '' })}
            hidden={!issue.message}
          >
            <X size={14} />
          </button>
        </div>
      )}
      <div
        className={'workspace flex flex-1 min-h-0 ' + (expanded ? 'expanded' : 'show-' + mobile)}
        ref={workspace}
      >
        <section className="ide flex min-w-0" style={{ width: split + '%' }}>
          {sidebar && (
            <Files
              active={active}
              open={open}
              dirty={dirty}
              collapse={() => setSidebar(false)}
              busy={!connected || busy}
              restore={() => confirm.current?.showModal()}
            />
          )}
          <div className="flex-1 flex flex-col min-w-0">
            <div className="bar flex tabs">
              {!sidebar && (
                <button
                  className="icon self-center mx-1"
                  title="Show explorer"
                  onClick={() => setSidebar(true)}
                >
                  <PanelLeftOpen size={16} />
                </button>
              )}
              {tabs.map((file) => (
                <div className={'tab flex items-center ' + (file === active ? 'active' : '')} key={file}>
                  <button onClick={() => open(file)} className="flex items-center gap-2 h-full">
                    <FileIcon file={file} />
                    {file}
                  </button>
                  <button className="close" title={'Close ' + file} onClick={() => close(file)}>
                    {dirty.includes(file) ? <i className="dot" /> : <X size={14} />}
                  </button>
                </div>
              ))}
            </div>
            {tabs.length > 0 ? (
              <div className="flex flex-col flex-1 min-h-0">
                <div className="crumbs flex items-center gap-2">
                  {active === dataFile ? 'data' : 'backend'}
                  <ChevronRight size={13} />
                  <FileIcon file={active} />
                  {active}
                  {active === dataFile && <span>Read only</span>}
                </div>
                <div className="relative flex-1 min-h-0">
                  {connected && (
                    <Suspense fallback={<LoaderCircle className="m-5 animate-spin" />}>
                      <Editor
                        active={active}
                        value={active === dataFile ? notes : sources[active]}
                        onPosition={setPosition}
                        onChange={change}
                        error={
                          issue?.file && issue.line
                            ? { file: issue.file, line: issue.line, message: issue.message }
                            : undefined
                        }
                      />
                    </Suspense>
                  )}
                </div>
              </div>
            ) : (
              <button className="m-auto text-sm text-blue-300" onClick={() => open('main.py')}>
                Open main.py
              </button>
            )}
          </div>
        </section>
        <div
          className="splitter"
          role="separator"
          aria-label="Resize panels"
          tabIndex={0}
          aria-orientation="vertical"
          aria-valuenow={Math.round(split)}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              setSplit(Math.max(32, Math.min(74, (e.clientX * 100) / workspace.current!.clientWidth)))
          }}
          onDoubleClick={() => setSplit(56)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setSplit(Math.max(32, split - 2))
            if (e.key === 'ArrowRight') setSplit(Math.min(74, split + 2))
          }}
        />
        <Preview version={version} expanded={expanded} toggle={() => setExpanded(!expanded)} />
      </div>
      <footer className="flex items-center">
        <span>
          <Box size={14} color="#83abff" />
          Pyodide
        </span>
        <span>
          <FileIcon file="main.py" />
          Python {python || '3.14'}
        </span>
        <span>
          <Zap size={14} color="#42d3b2" fill="#42d3b2" />
          FastAPI
        </span>
        <span>
          <HardDrive size={14} />
          OPFS {connected ? 'Connected' : 'Disconnected'}
        </span>
        <span className="ml-auto">{position}</span>
        <span>Spaces: 4</span>
        <span>UTF-8</span>
      </footer>
      <dialog ref={confirm}>
        <h2>Restore default code?</h2>
        <p>
          This will replace all three Python files, including unsaved changes. Your notes will be kept.
        </p>
        <div className="flex justify-end gap-3">
          <button className="secondary" onClick={() => confirm.current?.close()}>
            Cancel
          </button>
          <button
            className="primary"
            onClick={() => {
              confirm.current?.close()
              void run('restore')
            }}
          >
            Restore code
          </button>
        </div>
      </dialog>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
