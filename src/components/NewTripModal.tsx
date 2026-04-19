import { useState } from 'react'
import { CITY_COLORS } from '../utils/colors'
import { EmojiPicker } from './EmojiPicker'

interface Props {
  onClose: () => void
  onCreate: (name: string, cities: string[], emoji: string) => void
}

export function NewTripModal({ onClose, onCreate }: Props) {
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('✈️')
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [cities, setCities] = useState<string[]>([''])

  function addCity() {
    if (cities.length < CITY_COLORS.length) setCities(prev => [...prev, ''])
  }

  function removeCity(i: number) {
    setCities(prev => prev.filter((_, idx) => idx !== i))
  }

  function updateCity(i: number, value: string) {
    setCities(prev => prev.map((c, idx) => idx === i ? value : c))
  }

  function handleCreate() {
    const validCities = cities.map(c => c.trim()).filter(Boolean)
    if (!name.trim() || validCities.length === 0) return
    onCreate(name.trim(), validCities, emoji)
    onClose()
  }

  const canCreate = name.trim() && cities.some(c => c.trim())

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">New Trip</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">

          {/* Emoji + name row */}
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

          <div className="form-row">
            <label>Cities / destinations</label>
            <div className="cities-list">
              {cities.map((city, i) => (
                <div className="city-row" key={i}>
                  <div
                    className="city-color-swatch"
                    style={{ background: CITY_COLORS[i % CITY_COLORS.length] }}
                  />
                  <input
                    type="text"
                    placeholder={`City ${i + 1}`}
                    value={city}
                    onChange={e => updateCity(i, e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleCreate()}
                  />
                  {cities.length > 1 && (
                    <button className="remove-btn" onClick={() => removeCity(i)}>×</button>
                  )}
                </div>
              ))}
            </div>
            {cities.length < CITY_COLORS.length && (
              <button className="add-city-btn" onClick={addCity}>+ Add city</button>
            )}
          </div>

          <p style={{ fontSize: 12, color: 'var(--text-3)', marginTop: -8 }}>
            Dates are set by clicking days in the calendar.
          </p>

          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate} disabled={!canCreate}>
              Create trip
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
