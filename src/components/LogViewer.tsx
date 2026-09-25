'use client'

import { useState, useEffect } from 'react'
import type { LogEntry } from '@/lib/types'
import { getLogs, mergeLogsFromDb, clearLogs, describeEvent, getEventIcon, getEventColor, fmtLogTime } from '@/lib/log'

interface Props {
  isOpen: boolean
  onToggle: () => void
}

export default function LogViewer({ isOpen, onToggle }: Props) {
  const [entries, setEntries] = useState<LogEntry[]>([])
  const [cleared, setCleared] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setEntries(getLogs(200))
    mergeLogsFromDb().then(m => setEntries(m.slice(0, 200))).catch(() => {})
  }, [isOpen])

  function handleClear() {
    if (!confirm('Clear all activity logs? This cannot be undone.')) return
    clearLogs()
    setEntries([])
    setCleared(true)
    setTimeout(() => setCleared(false), 2000)
  }

  function downloadLog() {
    const lines = [...entries]
      .reverse()
      .map(e => `${fmtLogTime(e.ts)}  ${getEventIcon(e.type)}  ${describeEvent(e)}`)
      .join('\n')
    const blob = new Blob([lines], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `traceop-log-${new Date().toISOString().slice(0, 10)}.txt`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const mono: React.CSSProperties = { fontFamily: 'var(--font-ibm-plex-mono)' }

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ border: '1px solid var(--line)', background: 'var(--surface)', boxShadow: 'var(--shadow-sm)' }}
    >
      {/* Toggle header */}
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-5 py-3 transition-colors"
        style={{ background: 'var(--surface-alt)', cursor: 'pointer', border: 'none' }}
      >
        <div className="flex items-center gap-3">
          <span style={{ ...mono, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--ink-soft)' }}>
            Activity Log
          </span>
          {isOpen && entries.length > 0 && (
            <span
              className="text-xs px-2 py-0.5 rounded-full"
              style={{ background: 'var(--done-soft)', color: 'var(--done)', ...mono, fontSize: '10px' }}
            >
              {entries.length} events
            </span>
          )}
        </div>
        <span style={{ color: 'var(--ink-soft)', fontSize: '12px', ...mono }}>
          {isOpen ? '▲ hide' : '▼ show'}
        </span>
      </button>

      {isOpen && (
        <div className="fade-in">
          {/* Toolbar */}
          <div
            className="flex items-center justify-between px-5 py-2"
            style={{ borderBottom: '1px solid var(--line)' }}
          >
            <span style={{ ...mono, fontSize: '10px', color: 'var(--ink-soft)' }}>
              {cleared ? 'Log cleared.' : `${entries.length} entries · newest first`}
            </span>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setEntries(getLogs(200))}
                style={{ ...mono, fontSize: '10px', color: 'var(--ink-soft)', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                ↻ Refresh
              </button>
              {entries.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={downloadLog}
                    style={{ ...mono, fontSize: '10px', color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    ↓ Download
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    style={{ ...mono, fontSize: '10px', color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    ✕ Clear
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Log entries */}
          <div className="overflow-y-auto" style={{ maxHeight: '280px' }}>
            {entries.length === 0 && (
              <div className="py-8 text-center text-xs" style={{ color: 'var(--ink-soft)', ...mono }}>
                No activity yet — interactions will appear here.
              </div>
            )}
            {entries.map((entry, i) => (
              <div
                key={i}
                className="flex items-start gap-3 px-5 py-2.5"
                style={{ borderBottom: i < entries.length - 1 ? '1px solid var(--surface-alt)' : 'none' }}
              >
                <div
                  className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs mt-0.5"
                  style={{ background: getEventColor(entry.type) + '18', color: getEventColor(entry.type), fontWeight: 600 }}
                >
                  {getEventIcon(entry.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs leading-relaxed" style={{ color: 'var(--ink)' }}>
                    {describeEvent(entry)}
                  </div>
                  {entry.detail && (
                    <div className="text-xs mt-0.5 line-clamp-1" style={{ color: 'var(--ink-soft)', ...mono }}>
                      {entry.detail}
                    </div>
                  )}
                </div>
                <div className="shrink-0 text-xs whitespace-nowrap" style={{ color: 'var(--ink-soft)', ...mono, fontSize: '10px' }}>
                  {fmtLogTime(entry.ts)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
