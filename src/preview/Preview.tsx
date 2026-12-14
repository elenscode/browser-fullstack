import { memo, useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Globe,
  Maximize,
  Minimize,
  NotebookPen,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { apiFetch } from '../runtime/client'
import { Landscape } from './Landscape'
import sample from './sample.json'
import './preview.css'

const Banner = memo(Landscape)
type Post = (typeof sample)[number]
type Note = { id: string; post_id: number; text: string }
const authors = [
  'Leanne Graham',
  'Ervin Howell',
  'Clementine Bauch',
  'Patricia Lebsack',
  'Chelsey Dietrich',
  'Mrs. Dennis Schulist',
  'Kurtis Weissnat',
  'Nicholas Runolfsdottir V',
  'Glenna Reichert',
  'Clementina DuBuque',
]
const author = (post: Post) => authors[post.userId - 1] || 'User ' + post.userId
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function Avatar({ user }: { user: number }) {
  const idx = (user - 1) % 5
  const hair = ['#422942', '#452e2a', '#793227', '#302132', '#1b253c'][idx]
  const skin = ['#ffbd8a', '#d99169', '#ffcca4', '#ab6351', '#ffc4a4'][idx]
  const shirt = ['#7460bd', '#155c68', '#c04839', '#7a5cb6', '#446ebc'][idx]
  const bg = ['#e2d8fc', '#c5e5f4', '#ffdebb', '#f4d0ee', '#c1d6fc'][idx]
  return (
    <svg width="27" height="27" viewBox="0 0 32 32" className="rounded-full" aria-hidden>
      <path fill={bg} d="M0 0h32v32H0z" />
      {idx !== 1 && <path fill={hair} d="M5 25Q7 21 6 14Q5 3 16 3T26 15Q25 19 28 25Z" />}
      {idx === 2 && <circle cx="12" cy="5" r="5" fill={hair} />}
      <path fill={shirt} d="M4 33Q5 23 16 23T28 33" />
      <rect fill={skin} x="13.5" y="18" width="5" height="8" rx="2" />
      <ellipse cx="16" cy="14" rx="7.8" ry="8.8" fill={skin} />
      <path
        fill={hair}
        d={
          idx === 1
            ? 'M8 15Q3 6 11 5Q14 1 20 4Q27 3 24 16L21 10Q16 12 10 10Z'
            : idx === 2
              ? 'M8 17Q3 4 16 4Q25 3 24 14Q19 14 15 8Q13 13 8 14Z'
              : 'M8 16Q4 4 16 4T24 17Q21 13 20 9Q16 13 9 13Z'
        }
      />
      <g fill="#30202a">
        <circle cx="13" cy="15" r=".85" />
        <circle cx="19" cy="15" r=".85" />
      </g>
      <path d="M14.6 18Q16 19.5 17.4 18" fill="none" stroke="#a14d47" strokeLinecap="round" />
      {idx === 1 && (
        <g fill="none" stroke={hair} strokeWidth=".9">
          <circle cx="12.6" cy="15" r="2.3" />
          <circle cx="19.4" cy="15" r="2.3" />
          <path d="M15 15h2" />
        </g>
      )}
    </svg>
  )
}

async function json<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await apiFetch('/api/' + url, options)
  if (!res.ok)
    throw new Error((await res.json().catch(() => null))?.detail || 'Request failed: ' + res.status)
  return res.status === 204 ? (undefined as T) : res.json()
}

function PostCard({ post, select }: { post: Post; select?: () => void }) {
  const content = (
    <>
      <span className="flex items-center gap-2 text-[12px] font-medium text-[#485169]">
        <Avatar user={post.userId} />
        {author(post)}
        <span className="ml-auto post-num">#{post.id}</span>
        {select && <ArrowUpRight size={16} className="open-post" />}
      </span>
      <span className="post-title block">{capitalize(post.title)}</span>
      <span className={'post-body ' + (select ? 'line-clamp-2' : 'block whitespace-pre-line')}>
        {capitalize(post.body)}
      </span>
    </>
  )
  return select ? (
    <button className="card post text-left" onClick={select}>
      {content}
    </button>
  ) : (
    <article className="card">{content}</article>
  )
}

// Keep the API's ordering within each author and rotate authors in the feed.
function interleave(data: Post[]) {
  const groups = new Map<number, Post[]>()
  for (const post of data) {
    if (typeof post.title !== 'string' || typeof post.body !== 'string')
      throw new Error('Invalid post format')
    if (!groups.has(post.userId)) groups.set(post.userId, [])
    groups.get(post.userId)!.push(post)
  }
  const result: Post[] = []
  for (let i = 0; result.length < data.length; i++)
    for (const list of groups.values()) if (list[i]) result.push(list[i])
  return result
}

export default function Preview({
  version,
  expanded,
  toggle,
}: {
  version: number
  expanded: boolean
  toggle: () => void
}) {
  const [title, setTitle] = useState('Post Explorer')
  const [posts, setPosts] = useState(sample)
  const [live, setLive] = useState(false)
  const [busy, setBusy] = useState(true)
  const [notes, setNotes] = useState<Note[]>([])
  const [notesView, setNotesView] = useState(false)
  const [detail, setDetail] = useState<Post | null>(null)
  const [search, showSearch] = useState(false)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const scroll = useRef<HTMLDivElement>(null)
  const retry = () => setRefresh((x) => x + 1)
  const id = detail?.id
  useEffect(() => {
    if (!version) return
    let cancelled = false
    setBusy(true)
    setError('')
    const handle = (e: Error) => {
      if (!cancelled) setError(e.message)
    }
    const health = json<{ title: string }>('health')
      .then((data) => {
        if (!cancelled) setTitle(String(data.title ?? 'Post Explorer'))
      })
      .catch(handle)
    const local = json<Note[]>('notes')
      .then((data) => {
        if (!Array.isArray(data)) throw new Error('Invalid notes')
        if (!cancelled) setNotes(data)
      })
      .catch(handle)
    const remote =
      id !== undefined
        ? json<Post>('posts/' + id)
            .then((p) => {
              if (!cancelled) setDetail(interleave([p])[0])
            })
            .catch(handle)
        : json<Post[]>('posts')
            .then((data) => {
              if (cancelled) return
              setPosts(interleave(data))
              setLive(true)
              setPage(0)
            })
            .catch(handle)
    Promise.all([health, local, remote]).finally(() => {
      if (!cancelled) setBusy(false)
    })
    return () => {
      cancelled = true
    }
  }, [version, refresh, id])
  useEffect(() => {
    scroll.current?.scrollTo(0, 0)
  }, [notesView, id, page])
  const select = (post: Post | null) => {
    setDetail(post)
    setDraft('')
  }
  const tab = (value: boolean) => {
    setNotesView(value)
    setQuery('')
    showSearch(false)
    setPage(0)
    select(null)
  }
  async function changeNote(note?: Note) {
    setSaving(true)
    try {
      if (note) {
        await json('notes/' + note.id, { method: 'DELETE' })
        setNotes((prev) => prev.filter((n) => n.id !== note.id))
      } else {
        const item = await json<Note>('notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ post_id: id, text: draft.trim() }),
        })
        setNotes((prev) => [item, ...prev])
        setDraft('')
      }
    } catch (e) {
      setError(String(e))
    } finally {
      setSaving(false)
    }
  }
  const match = (text: string) => text.toLowerCase().includes(query.trim().toLowerCase())
  const feed = posts.filter((p) => match(p.title + ' ' + p.body + ' ' + author(p)))
  const filtered = notes.filter((n) => (detail ? n.post_id === id : match(n.text)))
  return (
    <section className="preview flex flex-col min-w-0" aria-label="Preview">
      <div className="bar preview-toolbar flex items-center gap-2">
        <Globe size={16} className="text-[#aebacc]" />
        <span className="font-medium mr-auto">Preview</span>
        <button className="icon" title="Refresh preview" disabled={!version || busy} onClick={retry}>
          <RefreshCw size={15} className={busy ? 'animate-spin' : ''} />
        </button>
        <button
          className="icon"
          title={expanded ? 'Exit full preview' : 'Expand preview'}
          onClick={toggle}
        >
          {expanded ? <Minimize size={16} /> : <Maximize size={16} />}
        </button>
      </div>
      <div ref={scroll} className="paper flex-1 overflow-auto">
        <div className="content">
          <div className="scenery relative isolate overflow-hidden flex flex-col justify-center items-start">
            <Banner />
            <h1 className="relative">{title}</h1>
            <p className="relative">Powered by JSONPlaceholder</p>
          </div>
          <div className="feed-tabs flex items-stretch">
            <button onClick={() => tab(false)} className={!notesView ? 'current' : ''}>
              <BookOpen size={16} />
              All posts
            </button>
            <button onClick={() => tab(true)} className={notesView ? 'current' : ''}>
              <NotebookPen size={16} />
              My notes{notes.length > 0 && <span className="badge">{notes.length}</span>}
            </button>
            {!detail && (
              <button
                className="ml-auto"
                title={search ? 'Close search' : 'Search'}
                onClick={() => {
                  showSearch(!search)
                  setQuery('')
                  setPage(0)
                }}
              >
                {search ? <X size={18} /> : <Search size={18} />}
              </button>
            )}
          </div>
          {search && !detail && (
            <input
              className="field"
              autoFocus
              type="search"
              placeholder={notesView ? 'Search notes' : 'Search posts'}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(0)
              }}
            />
          )}
          {error && (
            <div className="notice" role="alert">
              {error}
              <button onClick={retry}>Retry</button>
            </div>
          )}
          {!live && !notesView && (
            <div className="sample">{busy ? 'Loading live posts · ' : ''}Showing sample data</div>
          )}
          {detail ? (
            <div className="space-y-3">
              <button className="back" onClick={() => select(null)}>
                <ArrowLeft size={15} />
                Back to {notesView ? 'notes' : 'posts'}
              </button>
              <PostCard post={detail} />
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (draft.trim()) void changeNote()
                }}
              >
                <textarea
                  required
                  maxLength={4000}
                  className="field"
                  placeholder="Write a note…"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button className="primary" disabled={!version || !draft.trim() || saving}>
                  Save note
                </button>
              </form>
            </div>
          ) : (
            !notesView && (
              <>
                {feed.slice(page * 10, page * 10 + 10).map((p) => (
                  <PostCard key={p.id} post={p} select={() => select(p)} />
                ))}
                {!feed.length && <p className="empty">No posts found.</p>}
                {feed.length > 10 && (
                  <div className="pagination">
                    <button disabled={!page} title="Previous page" onClick={() => setPage(page - 1)}>
                      <ChevronLeft size={16} />
                    </button>
                    {page + 1} / {Math.ceil(feed.length / 10)}
                    <button
                      title="Next page"
                      disabled={(page + 1) * 10 >= feed.length}
                      onClick={() => setPage(page + 1)}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </>
            )
          )}
          {(notesView || detail) && (
            <div className="mt-4">
              {filtered.map((note) => {
                const post = posts.find((p) => p.id === note.post_id)
                return (
                  <article className="card" key={note.id}>
                    <div className="flex items-center justify-between">
                      <button
                        className="back"
                        disabled={!post || !!detail}
                        onClick={() => select(post!)}
                      >
                        Post #{note.post_id}
                      </button>
                      <button title="Delete note" disabled={saving} onClick={() => changeNote(note)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <p className="whitespace-pre-wrap mt-2">{note.text}</p>
                  </article>
                )
              })}
              {!filtered.length && !detail && (
                <p className="empty">
                  {query ? 'No matching notes.' : 'Open a post to write your first note.'}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
