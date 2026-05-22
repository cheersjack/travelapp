import { useState } from 'react'
import { EmojiPicker } from './EmojiPicker'
import type { CityInput } from '../types'

interface Props {
  onClose: () => void
  onCreate: (name: string, cities: CityInput[], emoji: string) => void
}

export function NewTripModal({ onClose, onCreate }: Props) {
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('✈️')
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)

  function handleCreate() {
    if (!name.trim()) return
    onCreate(name.trim(), [], emoji)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">New Trip</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">

          <div className="form-row" style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <label>Emoji</label>
              <button
                className="emoji-trigger"
                onClick={() => setShowEmojiPicker(v => !v)}
                type="button"
              >
                {emoji}
              </button>
              {showEmojiPicker && (
                <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 200, marginTop: 4 }}>
                  <EmojiPicker
                    onSelect={e => { setEmoji(e); setShowEmojiPicker(false) }}
                    onClose={() => setShowEmojiPicker(false)}
                  />
                </div>
              )}
            </div>
            <div style={{ flex: 1 }}>
              <label>Trip name</label>
              <input
                type="text"
                placeholder="e.g. Japan Spring 2025"
                value={name}
                onChange={e => setName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreate()}
                autoFocus
              />
            </div>
          </div>

          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate} disabled={!name.trim()}>
              Create trip
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
