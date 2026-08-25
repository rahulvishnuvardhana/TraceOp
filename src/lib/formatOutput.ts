// Lightweight markdown-ish -> styled HTML renderer for streamed AI output.
// Shared by the professor AI drawer and the co-op assessment drawer.

export function formatOutput(raw: string): string {
  const lines = raw.split('\n')
  const out: string[] = []
  let inUl = false
  let tableLines: string[] = []

  function esc(s: string) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  }
  function inline(s: string) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+?)\*/g, '<em>$1</em>')
      .replace(/`([^`\n]+?)`/g, '<code style="background:var(--surface-alt);padding:1px 5px;border-radius:3px;font-family:var(--font-ibm-plex-mono);font-size:11px">$1</code>')
  }
  function flushUl() {
    if (inUl) { out.push('</ul>'); inUl = false }
  }
  function flushTable() {
    if (!tableLines.length) return
    const rows = tableLines.filter(l => !/^\|[\s\-:|]+\|$/.test(l.trim()))
    if (!rows.length) { tableLines = []; return }
    const tSt = 'border-collapse:collapse;width:100%;margin:10px 0;font-size:12px'
    const thSt = 'padding:7px 10px;text-align:left;font-family:var(--font-ibm-plex-mono);font-size:10px;letter-spacing:0.05em;text-transform:uppercase;color:var(--ink-muted);border-bottom:2px solid var(--line)'
    const tdSt = 'padding:7px 10px;border-bottom:1px solid var(--surface-alt);vertical-align:top;line-height:1.5'
    out.push(`<table style="${tSt}"><thead><tr>`)
    rows[0].trim().slice(1, -1).split('|').forEach(h => out.push(`<th style="${thSt}">${inline(h.trim())}</th>`))
    out.push('</tr></thead><tbody>')
    for (let i = 1; i < rows.length; i++) {
      out.push('<tr>')
      rows[i].trim().slice(1, -1).split('|').forEach(c => out.push(`<td style="${tdSt}">${inline(c.trim())}</td>`))
      out.push('</tr>')
    }
    out.push('</tbody></table>')
    tableLines = []
  }

  for (const line of lines) {
    const t = line.trim()

    if (t.startsWith('|') && t.endsWith('|')) { flushUl(); tableLines.push(line); continue }
    flushTable()

    if (t.startsWith('# ') && !t.startsWith('## ')) {
      flushUl()
      out.push(`<h1 style="font-family:var(--font-space-grotesk);font-size:17px;font-weight:700;color:var(--ink);margin:18px 0 4px;border-bottom:1px solid var(--line);padding-bottom:6px;letter-spacing:-0.02em">${inline(t.slice(2))}</h1>`)
      continue
    }
    if (t.startsWith('## ')) {
      flushUl()
      out.push(`<h2 style="font-family:var(--font-space-grotesk);font-size:14px;font-weight:700;color:var(--accent-bright);margin:16px 0 4px;letter-spacing:-0.01em">${inline(t.slice(3))}</h2>`)
      continue
    }
    if (t.startsWith('### ')) {
      flushUl()
      out.push(`<h3 style="font-family:var(--font-space-grotesk);font-size:13px;font-weight:600;color:var(--ink);margin:12px 0 3px">${inline(t.slice(4))}</h3>`)
      continue
    }
    if (t === '---' || t === '***' || t === '___') {
      flushUl()
      out.push('<hr style="border:none;border-top:1px solid var(--line);margin:14px 0"/>')
      continue
    }
    if (t.startsWith('- ') || t.startsWith('• ')) {
      if (!inUl) { out.push('<ul style="margin:5px 0 8px;padding-left:20px;list-style:disc">'); inUl = true }
      out.push(`<li style="margin:4px 0;line-height:1.6">${inline(t.slice(2))}</li>`)
      continue
    }
    const numM = t.match(/^(\d+)\.\s+(.+)/)
    if (numM) {
      flushUl()
      out.push(`<p style="margin:4px 0;line-height:1.65;padding-left:2px"><strong style="color:var(--accent-bright);font-family:var(--font-ibm-plex-mono);font-size:11px">${numM[1]}.</strong> ${inline(numM[2])}</p>`)
      continue
    }
    if (t === '') { flushUl(); out.push('<div style="height:7px"></div>'); continue }

    flushUl()
    out.push(`<p style="margin:3px 0;line-height:1.65">${inline(line)}</p>`)
  }

  flushUl()
  flushTable()
  return out.join('\n')
}
