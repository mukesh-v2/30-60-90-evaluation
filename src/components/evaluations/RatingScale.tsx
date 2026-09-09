'use client'

export interface RatingOption {
  value: string
  label: string
  color: string // 'red' | 'orange' | 'blue' | 'green'
  score: number
}

interface Props {
  options: RatingOption[]
  value:   string
  onChange: (value: string) => void
}

const SEGMENT_SELECTED: Record<string, string> = {
  red:    'bg-red-500 text-white',
  orange: 'bg-orange-500 text-white',
  blue:   'bg-blue-500 text-white',
  green:  'bg-green-500 text-white',
}

const SEGMENT_IDLE: Record<string, string> = {
  red:    'bg-red-50    text-red-700    hover:bg-red-100',
  orange: 'bg-orange-50 text-orange-700 hover:bg-orange-100',
  blue:   'bg-blue-50   text-blue-700   hover:bg-blue-100',
  green:  'bg-green-50  text-green-700  hover:bg-green-100',
}

const DOT_COLOR: Record<string, string> = {
  red:    'bg-red-500',
  orange: 'bg-orange-500',
  blue:   'bg-blue-500',
  green:  'bg-green-500',
}

export default function RatingScale({ options, value, onChange }: Props) {
  return (
    <div className="w-full">
      <div className="flex w-full rounded-xl overflow-hidden border border-gray-200 shadow-sm">
        {options.map((opt, i) => {
          const selected = value === opt.value
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={selected}
              className={`flex-1 min-w-0 px-2 py-2.5 text-center text-[11px] font-semibold leading-tight transition-all ${
                selected ? SEGMENT_SELECTED[opt.color] : SEGMENT_IDLE[opt.color]
              } ${i > 0 ? 'border-l border-white/60' : ''}`}
            >
              {opt.label}
            </button>
          )
        })}
      </div>

      {/* Pointer under the selected segment */}
      <div className="flex w-full">
        {options.map(opt => (
          <div key={opt.value} className="flex-1 flex justify-center">
            <span className={`text-gray-400 text-xs leading-none ${value === opt.value ? '' : 'invisible'}`}>&#9650;</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// Shows the score → label mapping once per section, since the scale itself no
// longer prints the score on every segment.
export function RatingLegend({ options }: { options: RatingOption[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 px-5 py-3 border-t border-gray-100 bg-gray-50">
      {options.map(opt => (
        <span key={opt.value} className="flex items-center gap-1.5 text-xs text-gray-500">
          <span className={`w-2.5 h-2.5 rounded-full ${DOT_COLOR[opt.color]}`} />
          <strong className="text-gray-600">{opt.score}</strong> = {opt.label}
        </span>
      ))}
    </div>
  )
}
