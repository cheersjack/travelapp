import { useState, useEffect, useRef } from 'react'
import { v4 as uuid } from 'uuid'
import type { PlanningLink } from '../types'

const DEFAULT_HEIGHT = 280
const MIN_HEIGHT = 120
const MAX_HEIGHT = 600
const TAB_HEIGHT = 36

async function fetchPageTitle(url: string): Promise<string | null> {
  const proxies = [
    `https://corsproxy.io/?${encodeURIComponent(url)}`,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  ]
  for (const proxy of proxies) {
    try {
      const res = await fetch(proxy, { signal: AbortSignal.timeout(5000) })
      const html = await res.text()
      const og = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']{1,150})["']/i)
             ?? html.match(/<meta[^>]+content=["']([^"']{1,150})["'][^>]+property=["']og:title["']/i)
      const title = html.match(/<title[^>]*>([\s\S]{1,150}?)<\/title>/i)
      const raw = og?.[1] ?? title?.[1]
      if (raw) return raw.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#039;|&#x27;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim()
    } catch { /* try next */ }
  }
  return null
}

function parseDomain(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

function LinkRow({ link, onRemove, onTitleFetched }: {
  link: PlanningLink
  onRemove: () => void
  onTitleFetched: (t: string) => void
}) {
  useEffect(() => {
    if (link.title) return
    fetchPageTitle(link.url).then(t => { if (t) onTitleFetched(t) })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [link.id])

  const label = link.title || parseDomain(link.url)
  return (
    <div className="planning-link-row">
      <a href={link.url} target="_blank" rel="noopener noreferrer" className="planning-link-anchor">
        <img
          src={`https://www.google.com/s2/favicons?sz=16&domain_url=${encodeURIComponent(link.url)}`}
          width={13} height={13} alt=""
          onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
        />
        <span className="planning-link-domain" title={link.url}>{label}</span>
        <span className="planning-link-arrow">↗</span>
      </a>
      {link.price && <span className="planning-link-price">${link.price}</span>}
      <button className="planning-link-remove" onClick={onRemove}>×</button>
    </div>
  )
}

function LinkInput({ onSave, onCancel, showPrice }: {
  onSave: (url: string, price?: string) => void
  onCancel: () => void
  showPrice?: boolean
}) {
  const [url, setUrl] = useState('')
  const [price, setPrice] = useState('')
  function save() {
    const u = url.trim()
    if (u) onSave(u.startsWith('http') ? u : `https://${u}`, price.trim() || undefined)
  }
  return (
    <div className="planning-link-input-wrap">
      <div className="planning-link-input-row">
        <input autoFocus type="text" placeholder="Paste URL…" value={url}
          className="planning-url-input"
          onChange={e => setUrl(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') onCancel() }}
        />
        {showPrice && (
          <input type="text" placeholder="Price" value={price}
            className="planning-price-input"
            onChange={e => setPrice(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') onCancel() }}
          />
        )}
        <button className="planning-add-confirm" onClick={save}>Add</button>
        <button className="planning-add-cancel" onClick={onCancel}>×</button>
      </div>
    </div>
  )
}

function NotesArea({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const taRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const ta = taRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = `${ta.scrollHeight}px`
  }, [value])

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const ta = e.currentTarget
    if (e.key === 'Enter') {
      const { selectionStart, value: v } = ta
      const lineStart = v.lastIndexOf('\n', selectionStart - 1) + 1
      const line = v.slice(lineStart, selectionStart)
      const bullet = line.match(/^(\s*)[•] $/)  // empty bullet line
      const bulletWithContent = line.match(/^(\s*)[•] ./)
      if (bullet) {
        e.preventDefault()
        const next = v.slice(0, lineStart) + v.slice(selectionStart)
        onChange(next)
        requestAnimationFrame(() => {
          if (taRef.current) { taRef.current.selectionStart = taRef.current.selectionEnd = lineStart }
        })
      } else if (bulletWithContent) {
        e.preventDefault()
        const ins = `\n${bulletWithContent[1]}• `
        const next = v.slice(0, selectionStart) + ins + v.slice(ta.selectionEnd)
        onChange(next)
        requestAnimationFrame(() => {
          if (taRef.current) { taRef.current.selectionStart = taRef.current.selectionEnd = selectionStart + ins.length }
        })
      }
    }
  }

  return (
    <textarea
      ref={taRef}
      className="planning-notes-area"
      placeholder="Notes…"
      value={value}
      onChange={e => {
        const v = e.target.value
        // convert "- " at line start to "• "
        const converted = v.replace(/(^|\n)([ \t]*)- /g, '$1$2• ')
        onChange(converted)
      }}
      onKeyDown={handleKeyDown}
      spellCheck={false}
      rows={1}
    />
  )
}

interface Props {
  planningLinks: PlanningLink[]
  onAdd: (link: PlanningLink) => void
  onRemove: (id: string) => void
  onUpdateTitle: (id: string, title: string) => void
  notes: string
  onNotesChange: (v: string) => void
}

export function PlanningPanel({ planningLinks, onAdd, onRemove, onUpdateTitle, notes, onNotesChange }: Props) {
  const [minimized, setMinimized] = useState(() => localStorage.getItem('planning-minimized') === 'true')
  const [height, setHeight] = useState(() => parseInt(localStorage.getItem('planning-height') ?? String(DEFAULT_HEIGHT)))
  const [adding, setAdding] = useState<PlanningLink['category'] | null>(null)
  const heightRef = useRef(height)

  useEffect(() => { localStorage.setItem('planning-minimized', String(minimized)) }, [minimized])
  useEffect(() => { heightRef.current = height; localStorage.setItem('planning-height', String(height)) }, [height])

  function onDragStart(e: React.MouseEvent) {
    e.preventDefault()
    const startY = e.clientY
    const startH = heightRef.current
    function onMove(ev: MouseEvent) {
      const delta = startY - ev.clientY
      setHeight(Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, startH + delta)))
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  function addLink(category: PlanningLink['category'], url: string, price?: string) {
    onAdd({ id: uuid(), category, url, price })
    setAdding(null)
  }

  const accomLinks = planningLinks.filter(l => l.category === 'accommodation')
  const otherLinks = planningLinks.filter(l => l.category === 'other')

  return (
    <div className="planning-panel" style={{ height: minimized ? TAB_HEIGHT : height }}>
      {/* Drag handle */}
      {!minimized && (
        <div className="planning-drag-handle" onMouseDown={onDragStart} title="Drag to resize">
          <div className="planning-drag-grip" />
        </div>
      )}

      {/* Header */}
      <div className="planning-panel-header">
        <span>Planning</span>
        <button
          className="planning-minimize-btn"
          onClick={() => setMinimized(v => !v)}
          title={minimized ? 'Expand' : 'Minimise'}
        >
          {minimized ? '▲' : '▼'}
        </button>
      </div>

      {!minimized && (
        <div className="planning-panel-body">
          {/* Notes */}
          <div className="planning-notes-section">
            <NotesArea value={notes} onChange={onNotesChange} />
          </div>

          {/* Accommodation */}
          <div className="planning-subsection">
            <div className="planning-subsection-header">
              <span className="planning-subsection-title">Accommodation Options</span>
              {adding !== 'accommodation' && (
                <button className="planning-add-btn" onClick={() => setAdding('accommodation')}>+ Add</button>
              )}
            </div>
            {accomLinks.map(link => (
              <LinkRow key={link.id} link={link} onRemove={() => onRemove(link.id)} onTitleFetched={t => onUpdateTitle(link.id, t)} />
            ))}
            {adding === 'accommodation' && (
              <LinkInput showPrice onSave={(url, price) => addLink('accommodation', url, price)} onCancel={() => setAdding(null)} />
            )}
          </div>

          {/* Other links */}
          <div className="planning-subsection">
            <div className="planning-subsection-header">
              <span className="planning-subsection-title">Other Links</span>
              {adding !== 'other' && (
                <button className="planning-add-btn" onClick={() => setAdding('other')}>+ Add</button>
              )}
            </div>
            {otherLinks.map(link => (
              <LinkRow key={link.id} link={link} onRemove={() => onRemove(link.id)} onTitleFetched={t => onUpdateTitle(link.id, t)} />
            ))}
            {adding === 'other' && (
              <LinkInput onSave={url => addLink('other', url)} onCancel={() => setAdding(null)} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
