import { useState } from 'react'
import type { TripDay, PlaceEntry } from '../types'
import { PlaceModal } from './PlaceModal'

interface Props {
  ideas: PlaceEntry[]
  selectedDay: TripDay | null
  onAddIdea: (place: PlaceEntry) => void
  onUpdateIdea: (id: string, updates: Partial<PlaceEntry>) => void
  onRemoveIdea: (id: string) => void
  onScheduleIdea: (placeId: string) => void
}

export function IdeasPool({
  ideas, selectedDay, onAddIdea, onUpdateIdea, onRemoveIdea, onScheduleIdea,
}: Props) {
  const [addingIdea, setAddingIdea] = useState(false)
  const [editingIdea, setEditingIdea] = useState<PlaceEntry | null>(null)

  return (
    <div className="ideas-pool">
      <div className="ideas-header">
        <span className="ideas-header-label">Ideas</span>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setAddingIdea(true)}
        >
          + Add
        </button>
      </div>

      {ideas.length === 0 ? (
        <div style={{ padding: '12px 16px', color: 'var(--text-3)', fontSize: 13 }}>
          No ideas yet
        </div>
      ) : (
        <div className="ideas-list">
          {ideas.map(idea => (
            <div className="idea-item" key={idea.id}>
              <div className="idea-content">
                <div className="idea-name">{idea.name}</div>
                {idea.address && <div className="idea-address">{idea.address}</div>}
                {idea.notes && (
                  <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 2 }}>
                    {idea.notes}
                  </div>
                )}
              </div>
              <div className="idea-actions">
                <button
                  className="schedule-btn"
                  onClick={() => onScheduleIdea(idea.id)}
                  disabled={!selectedDay}
                  title={selectedDay ? `Add to ${selectedDay.date}` : 'Select a day first'}
                >
                  → Day
                </button>
                <button className="icon-btn" onClick={() => setEditingIdea(idea)} title="Edit">✎</button>
                <button
                  className="icon-btn danger"
                  onClick={() => onRemoveIdea(idea.id)}
                  title="Remove"
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {addingIdea && (
        <PlaceModal
          title="Add idea"
          onClose={() => setAddingIdea(false)}
          onSave={place => { onAddIdea(place); setAddingIdea(false) }}
        />
      )}

      {editingIdea && (
        <PlaceModal
          title="Edit idea"
          initial={editingIdea}
          onClose={() => setEditingIdea(null)}
          onSave={updates => {
            onUpdateIdea(editingIdea.id, updates)
            setEditingIdea(null)
          }}
        />
      )}
    </div>
  )
}
