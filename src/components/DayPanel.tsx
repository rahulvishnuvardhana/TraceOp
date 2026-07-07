'use client'

import type { DayData, AIContext } from '@/lib/types'
import { TOTAL_DAYS } from '@/lib/utils'

interface Props {
  viewDay: number
  dayData: DayData
  todayDay: number
  onPrev: () => void
  onNext: () => void
  onToggleTask: (idx: number, done: boolean) => void
  onNotesChange: (notes: string) => void
  onNotesSave: () => void
  onOpenAI: (ctx: AIContext) => void
}

export default function DayPanel({
  viewDay,
  dayData,
  todayDay,
  onPrev,
  onNext,
  onToggleTask,
  onNotesChange,
  onNotesSave,
  onOpenAI,
}: Props) {
  const isToday = viewDay === todayDay
  const heading = isToday ? `Today's Tasks (Day ${viewDay})` : `Day ${viewDay} Tasks`

  return (
    <div
      className="rounded-xl p-4"
      style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}
    >
      {/* Header + nav */}
      <div className="flex items-center justify-between mb-3">
        <h3
          className="text-sm uppercase tracking-wide font-semibold"
          style={{ fontFamily: 'var(--font-space-grotesk)', color: 'var(--ink)' }}
        >
          {heading}
        </h3>
        <div className="flex gap-1">
          <button
            onClick={onPrev}
            disabled={viewDay <= 1}
            className="px-2.5 py-1 rounded text-xs disabled:opacity-30 transition-colors"
            style={{
              fontFamily: 'var(--font-ibm-plex-mono)',
              background: 'var(--surface-alt)',
              color: 'var(--ink)',
            }}
          >
            ←
          </button>
          <button
            onClick={onNext}
            disabled={viewDay >= TOTAL_DAYS}
            className="px-2.5 py-1 rounded text-xs disabled:opacity-30 transition-colors"
            style={{
              fontFamily: 'var(--font-ibm-plex-mono)',
              background: 'var(--surface-alt)',
              color: 'var(--ink)',
            }}
          >
            →
          </button>
        </div>
      </div>

      {/* Task list */}
      <div className="flex flex-col">
        {dayData.tasks.map((task, idx) => (
          <div
            key={idx}
            className="flex items-start gap-2 py-2.5 group"
            style={{ borderBottom: idx < dayData.tasks.length - 1 ? '1px solid var(--surface-alt)' : 'none' }}
          >
            <input
              type="checkbox"
              id={`task-${viewDay}-${idx}`}
              checked={task.done}
              onChange={e => onToggleTask(idx, e.target.checked)}
              className="mt-0.5 shrink-0 cursor-pointer"
              style={{ accentColor: 'var(--done)', width: '15px', height: '15px' }}
            />
            <label
              htmlFor={`task-${viewDay}-${idx}`}
              className="text-sm leading-relaxed flex-1 cursor-pointer"
              style={{ color: task.done ? 'var(--ink-soft)' : 'var(--ink)', textDecoration: task.done ? 'line-through' : 'none' }}
            >
              {task.text}
            </label>
            {/* AI coach button */}
            <button
              onClick={() =>
                onOpenAI({ mode: 'coach', taskText: task.text, dayNumber: viewDay })
              }
              title="Get AI coaching for this task"
              className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity px-1.5 py-0.5 rounded text-xs"
              style={{
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                fontFamily: 'var(--font-ibm-plex-mono)',
              }}
            >
              ?
            </button>
          </div>
        ))}
      </div>

      {/* Notes */}
      <div className="mt-3">
        <div
          className="text-xs uppercase tracking-widest mb-1"
          style={{ fontFamily: 'var(--font-ibm-plex-mono)', color: 'var(--ink-soft)' }}
        >
          Notes for day {viewDay}
        </div>
        <textarea
          value={dayData.notes}
          onChange={e => onNotesChange(e.target.value)}
          onBlur={onNotesSave}
          placeholder="Jot down anything — replies received, ideas, blockers…"
          rows={3}
          className="w-full text-xs rounded-lg px-3 py-2 resize-y"
          style={{
            border: '1px solid var(--line)',
            background: 'var(--bg)',
            color: 'var(--ink)',
            fontFamily: 'var(--font-inter), Inter, sans-serif',
          }}
        />
      </div>
    </div>
  )
}
