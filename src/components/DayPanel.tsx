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
  const done = dayData.tasks.filter(t => t.done).length
  const total = dayData.tasks.length

  return (
    <div
      className="rounded-xl relative overflow-hidden"
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--line)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      {/* Top accent strip */}
      <div
        className="absolute top-0 left-0 right-0"
        style={{
          height: 2,
          background: isToday
            ? 'linear-gradient(90deg, var(--accent), var(--gold))'
            : 'var(--line)',
          borderRadius: '12px 12px 0 0',
        }}
      />

      {/* Panel header */}
      <div
        className="flex items-center justify-between px-5 pt-5 pb-3"
        style={{ borderBottom: '1px solid var(--line)' }}
      >
        <div className="flex items-center gap-3">
          <div>
            <div
              className="font-semibold"
              style={{
                fontFamily: 'var(--font-space-grotesk)',
                fontSize: '15px',
                color: 'var(--ink)',
                letterSpacing: '-0.01em',
              }}
            >
              {isToday ? "Today's Focus" : `Day ${viewDay}`}
            </div>
            <div
              style={{
                fontFamily: 'var(--font-ibm-plex-mono)',
                fontSize: '10px',
                color: 'var(--ink-muted)',
                marginTop: 1,
                letterSpacing: '0.04em',
              }}
            >
              DAY {viewDay} · {done}/{total} TASKS
            </div>
          </div>

          {isToday && (
            <span
              style={{
                fontFamily: 'var(--font-ibm-plex-mono)',
                fontSize: '9px',
                letterSpacing: '0.08em',
                padding: '2px 8px',
                borderRadius: 999,
                background: 'rgba(139,92,246,0.12)',
                color: 'var(--accent-bright)',
                border: '1px solid rgba(139,92,246,0.25)',
              }}
            >
              TODAY
            </span>
          )}
        </div>

        {/* Day nav */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPrev}
            disabled={viewDay <= 1}
            className="px-2.5 py-1 rounded-lg text-xs disabled:opacity-25 transition-all"
            style={{
              fontFamily: 'var(--font-ibm-plex-mono)',
              background: 'var(--surface-alt)',
              color: 'var(--ink-soft)',
              border: '1px solid var(--line)',
              cursor: viewDay <= 1 ? 'default' : 'pointer',
            }}
          >
            ←
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={viewDay >= TOTAL_DAYS}
            className="px-2.5 py-1 rounded-lg text-xs disabled:opacity-25 transition-all"
            style={{
              fontFamily: 'var(--font-ibm-plex-mono)',
              background: 'var(--surface-alt)',
              color: 'var(--ink-soft)',
              border: '1px solid var(--line)',
              cursor: viewDay >= TOTAL_DAYS ? 'default' : 'pointer',
            }}
          >
            →
          </button>
        </div>
      </div>

      {/* Two-column body: tasks | notes */}
      <div
        className="grid"
        style={{ gridTemplateColumns: '1fr 360px', minHeight: 160 }}
      >
        {/* Tasks */}
        <div className="px-5 py-4" style={{ borderRight: '1px solid var(--line)' }}>
          <div
            className="uppercase tracking-widest mb-3"
            style={{
              fontFamily: 'var(--font-ibm-plex-mono)',
              fontSize: '9px',
              color: 'var(--ink-muted)',
              letterSpacing: '0.12em',
            }}
          >
            Tasks
          </div>
          <div className="flex flex-col gap-0">
            {dayData.tasks.map((task, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 py-2.5 group"
                style={{
                  borderBottom: idx < dayData.tasks.length - 1
                    ? '1px solid var(--surface-alt)'
                    : 'none',
                }}
              >
                <input
                  type="checkbox"
                  id={`task-${viewDay}-${idx}`}
                  checked={task.done}
                  onChange={e => onToggleTask(idx, e.target.checked)}
                  className="mt-0.5 shrink-0 cursor-pointer"
                  style={{ accentColor: 'var(--done)', width: 14, height: 14 }}
                />
                <label
                  htmlFor={`task-${viewDay}-${idx}`}
                  className="text-sm leading-snug flex-1 cursor-pointer"
                  style={{
                    color: task.done ? 'var(--ink-muted)' : 'var(--ink)',
                    textDecoration: task.done ? 'line-through' : 'none',
                    fontFamily: 'var(--font-inter), Inter, sans-serif',
                  }}
                >
                  {task.text}
                </label>
                <button
                  type="button"
                  onClick={() => onOpenAI({ mode: 'coach', taskText: task.text, dayNumber: viewDay })}
                  title="Get AI coaching"
                  className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity px-1.5 py-0.5 rounded text-xs"
                  style={{
                    background: 'var(--accent-soft)',
                    color: 'var(--accent-bright)',
                    fontFamily: 'var(--font-ibm-plex-mono)',
                    fontSize: '10px',
                    border: '1px solid rgba(139,92,246,0.2)',
                  }}
                >
                  AI
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div className="px-4 py-4 flex flex-col gap-2">
          <div
            className="uppercase tracking-widest"
            style={{
              fontFamily: 'var(--font-ibm-plex-mono)',
              fontSize: '9px',
              color: 'var(--ink-muted)',
              letterSpacing: '0.12em',
            }}
          >
            Notes · Day {viewDay}
          </div>
          <textarea
            value={dayData.notes}
            onChange={e => onNotesChange(e.target.value)}
            onBlur={onNotesSave}
            placeholder="Replies received, ideas, blockers…"
            className="flex-1 w-full text-sm rounded-lg px-3 py-2.5 resize-none"
            style={{
              border: '1px solid var(--line)',
              background: 'var(--bg)',
              color: 'var(--ink)',
              fontFamily: 'var(--font-inter), Inter, sans-serif',
              minHeight: 120,
              lineHeight: 1.6,
              outline: 'none',
            }}
            onFocus={e => {
              const el = e.currentTarget
              el.style.borderColor = 'rgba(139,92,246,0.4)'
              el.style.boxShadow = '0 0 0 2px rgba(139,92,246,0.1)'
            }}
            onBlurCapture={e => {
              const el = e.currentTarget
              el.style.borderColor = 'var(--line)'
              el.style.boxShadow = 'none'
              onNotesSave()
            }}
          />
        </div>
      </div>
    </div>
  )
}
