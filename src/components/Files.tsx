import { useState } from 'react'
import {
  Braces,
  ChevronDown,
  ChevronRight,
  Database,
  Folder,
  FolderOpen,
  PanelLeftClose,
  RotateCcw,
} from 'lucide-react'
import { dataFile, names, type Filename } from '../storage/files'

export function FileIcon({ file }: { file: Filename }) {
  if (file === dataFile) return <Braces size={16} color="#ebc16d" />
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 32 32">
      <path
        fill="#5EACED"
        d="M15.5 1C8 1 8 4 8 6v3h8v1H5c-6 0-6 13 0 13h2v-4c0-3 2-4 5-4h8c2 0 4-2 4-4V6c0-3-2-5-8.5-5ZM12 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 1 1 0-3Z"
        fillRule="evenodd"
      />
      <path
        fill="#FFCE50"
        transform="rotate(180 16 16)"
        d="M15.5 1C8 1 8 4 8 6v3h8v1H5c-6 0-6 13 0 13h2v-4c0-3 2-4 5-4h8c2 0 4-2 4-4V6c0-3-2-5-8.5-5ZM12 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 1 1 0-3Z"
        fillRule="evenodd"
      />
    </svg>
  )
}

interface Props {
  active: Filename
  open: (file: Filename) => void
  dirty: Filename[]
  collapse: () => void
  restore: () => void
  busy: boolean
}

export function Files({ active, open, dirty, collapse, restore, busy }: Props) {
  const [expanded, toggle] = useState({ backend: true, data: true })
  return (
    <aside className="files flex flex-col">
      <div className="bar flex items-center justify-between pl-4 pr-2">
        <span className="tracking-[.1em] uppercase text-[11px] font-semibold">Explorer</span>
        <button className="icon" onClick={collapse} title="Hide explorer">
          <PanelLeftClose size={16} />
        </button>
      </div>
      <div className="flex-1 pt-2">
        {(['backend', 'data'] as const).map((dir) => {
          const show = expanded[dir]
          const items: Filename[] = dir === 'data' ? [dataFile] : names
          const Icon = dir === 'data' ? Database : show ? FolderOpen : Folder
          return (
            <div key={dir}>
              <button
                className="tree gap-1.5 px-3 font-medium"
                onClick={() => toggle({ ...expanded, [dir]: !show })}
                aria-expanded={show}
              >
                {show ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <Icon size={16} color={dir === 'data' ? '#ac98f5' : '#75acfd'} />
                {dir}
              </button>
              {show &&
                items.map((file) => (
                  <button
                    key={file}
                    className={'tree gap-2 file ' + (active === file ? 'selected' : '')}
                    onClick={() => open(file)}
                  >
                    <FileIcon file={file} />
                    {file}
                    {dirty.includes(file) && <i className="dot" />}
                  </button>
                ))}
            </div>
          )
        })}
      </div>
      <button className="restore flex gap-2 items-center" disabled={busy} onClick={restore}>
        <RotateCcw size={14} />
        Restore defaults
      </button>
    </aside>
  )
}
