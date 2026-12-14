import { useEffect, useRef } from 'react'
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api.js'
import 'monaco-editor/esm/vs/editor/contrib/find/browser/findController.js'
import 'monaco-editor/esm/vs/editor/contrib/clipboard/browser/clipboard.js'
import 'monaco-editor/esm/vs/editor/contrib/folding/browser/folding.js'
import 'monaco-editor/esm/vs/editor/contrib/bracketMatching/browser/bracketMatching.js'
import 'monaco-editor/esm/vs/editor/contrib/comment/browser/comment.js'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import { conf, language } from 'monaco-editor/esm/vs/basic-languages/python/python.js'
import { dataFile, type Filename, type Source } from '../storage/files'

self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
monaco.languages.register({ id: 'python', extensions: ['.py'] })
monaco.languages.setLanguageConfiguration('python', conf)
monaco.languages.setMonarchTokensProvider('python', {
  ...language,
  tokenizer: {
    ...language.tokenizer,
    root: [
      [/@[\w.]+/, 'tag'],
      [/\b[A-Z]\w*/, 'type'],
      [/[a-z_]\w*(?=\s*\()/, 'function'],
      [/\b(async|def|await)\b/, 'control'],
      ...language.tokenizer.root,
    ],
  },
})
monaco.editor.defineTheme('native', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'keyword', foreground: 'C792EA' },
    { token: 'control', foreground: 'C792EA' },
    { token: 'identifier', foreground: 'D4DFEF' },
    { token: 'function', foreground: '79BCFF' },
    { token: 'tag', foreground: 'F0BC74' },
    { token: 'type', foreground: '57DDD3' },
    { token: 'string', foreground: 'A5DB91' },
    { token: 'number', foreground: 'FFAD7B' },
    { token: 'comment', foreground: '8190A9', fontStyle: 'italic' },
    { token: 'delimiter', foreground: 'B4C0D1' },
  ],
  colors: {
    'editor.background': '#11141B',
    'editor.foreground': '#D4DFEF',
    'editorLineNumber.foreground': '#647086',
    'editorLineNumber.activeForeground': '#C9D1E1',
    'editor.lineHighlightBackground': '#191E29',
    'editor.lineHighlightBorder': '#00000000',
    'editorCursor.foreground': '#89B8FF',
    'editor.selectionBackground': '#284978',
    'editorIndentGuide.background1': '#282F3D',
    'editorIndentGuide.activeBackground1': '#434F63',
  },
})

type Props = {
  active: Filename
  value: string
  error?: { file: Source; line: number; message: string }
  onChange: (file: Source, text: string) => void
  onPosition: (position: string) => void
}
export default function Editor({ active, value, error, onChange, onPosition }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const instance = useRef<monaco.editor.IStandaloneCodeEditor>(null)
  const models = useRef(new Map<Filename, monaco.editor.ITextModel>())
  const views = useRef(new Map<string, monaco.editor.ICodeEditorViewState>())
  useEffect(() => {
    const editor = monaco.editor.create(container.current!, {
      model: null,
      theme: 'native',
      automaticLayout: true,
      minimap: { enabled: false },
      fontFamily: '"JetBrains Mono", monospace',
      fontSize: 14,
      lineHeight: 24,
      fontLigatures: false,
      padding: { top: 14, bottom: 18 },
      scrollBeyondLastLine: false,
      lineNumbersMinChars: 3,
      lineDecorationsWidth: 18,
      tabSize: 4,
      wordWrap: 'off',
      renderLineHighlight: 'all',
      renderWhitespace: 'none',
      stickyScroll: { enabled: false },
      scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
      overviewRulerLanes: 0,
      overviewRulerBorder: false,
      glyphMargin: false,
      folding: true,
      ariaLabel: 'Backend code editor',
      bracketPairColorization: { enabled: false },
      unicodeHighlight: { nonBasicASCII: false },
    })
    instance.current = editor
    editor.onDidChangeModelContent(() => {
      const model = editor.getModel()
      if (!model) return
      const file = model.uri.path.slice(1) as Filename
      if (file !== dataFile) onChange(file, model.getValue())
    })
    editor.onDidChangeCursorPosition(({ position: p }) =>
      onPosition(`Ln ${p.lineNumber}, Col ${p.column}`),
    )
    document.fonts.ready.then(() => monaco.editor.remeasureFonts())
    return () => {
      editor.dispose()
      models.current.forEach((m) => m.dispose())
      models.current.clear()
    }
  }, [onChange, onPosition])
  useEffect(() => {
    const editor = instance.current!
    let model = models.current.get(active)
    if (!model) {
      model = monaco.editor.createModel(
        value,
        active === dataFile ? 'plaintext' : 'python',
        monaco.Uri.file('/' + active),
      )
      models.current.set(active, model)
    } else if (model.getValue() !== value) model.setValue(value)
    const prev = editor.getModel()
    if (prev !== model) {
      const state = editor.saveViewState()
      if (state && prev) views.current.set(prev.uri.path, state)
      editor.setModel(model)
      editor.updateOptions({
        readOnly: active === dataFile,
        wordWrap: active === dataFile ? 'on' : 'off',
      })
      editor.restoreViewState(views.current.get(model.uri.path) ?? null)
      const p = editor.getPosition()!
      onPosition(`Ln ${p.lineNumber}, Col ${p.column}`)
    }
  }, [active, value, onPosition])
  useEffect(() => {
    models.current.forEach((model, file) => {
      const line = error && Math.min(error.line, model.getLineCount())
      monaco.editor.setModelMarkers(
        model,
        'pyodide',
        error?.file === file && line
          ? [
              {
                severity: monaco.MarkerSeverity.Error,
                message: error.message,
                startLineNumber: line,
                startColumn: 1,
                endLineNumber: line,
                endColumn: model.getLineMaxColumn(line),
              },
            ]
          : [],
      )
      if (line && error?.file === active && file === active)
        instance.current?.revealLineInCenterIfOutsideViewport(line)
    })
  }, [active, error])
  return <div ref={container} className="absolute inset-0" />
}
