import { useEffect, useRef } from 'react'

export const TRAVEL_EMOJIS = [
  '✈️','🌍','🗺️','🏖️','🏔️','🗼','🎌','🏯','🗽','🌅',
  '🌄','🏕️','🚢','🚂','🚗','🎭','🍜','🍕','🏛️','🎪',
  '🌊','🏝️','🌴','🏜️','🌃','🎡','🌺','🍁','❄️','☀️',
  '🌙','🏙️','🎿','🦁','🐘','🐬','🦜','🌋','🎎','🌸',
]

interface Props {
  onSelect: (emoji: string) => void
  onClose: () => void
}

export function EmojiPicker({ onSelect, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  return (
    <div className="emoji-picker" ref={ref}>
      {TRAVEL_EMOJIS.map(e => (
        <button
          key={e}
          className="emoji-option"
          onMouseDown={() => { onSelect(e); onClose() }}
          type="button"
        >
          {e}
        </button>
      ))}
    </div>
  )
}
