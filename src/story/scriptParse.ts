// Reads the transmissions out of the story script (_meta/story-script.md), so the Writer's text is
// the one copy of what is said. A transmission is a run of quoted lines: the first is the sender in
// bold, optionally followed by an italic note such as "(faint)"; each line after it is a paragraph.
// A quote with no sender is a card (the opening, the endings): each line is a paragraph, a bold year
// alone (`**2047**`) is a heading, written `# 2047`, and a bare `>` only separates paragraphs. Each
// block keeps the headings it sits under and the last plain paragraph before it, which is how the
// script marks its tellings ("**Another freighter went in.**", "If the Pilot drops it:").

import type { Voice } from './view'

export interface ScriptBlock {
  /** The `##` heading it sits under, e.g. `m00n`, `Endings`. */
  section: string
  /** The `###` heading, e.g. `After the first trip to m00n`, `The commission`; empty when there is none. */
  part: string
  /** The last plain paragraph before it within the same part, trimmed; empty when there is none. */
  before: string
  /** As the script signs it (`PILOT`, `MINER 0117, m00n`); null for a card. */
  sender: string | null
  voice: Voice
  faint: boolean
  /** Paragraphs; on a card a heading is `# 2047`. */
  lines: string[]
}

/** On a card, a paragraph that starts with this is a heading (the drawing does not show the mark). */
export const HEADING = '# '

/** Who a sender is, by how the script signs them (see "Who speaks"). A card has no voice of its own: it is given the ship's. */
export function voiceOf(sender: string | null): Voice {
  if (sender === null || sender === 'LANTERN') return 'lantern'
  if (sender === 'PILOT' || sender === 'CAPTAIN') return 'pilot'
  return 'miner'
}

export function parseScript(text: string): ScriptBlock[] {
  const blocks: ScriptBlock[] = []
  let section = '', part = '', before = ''
  let cur: ScriptBlock | null = null
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd()
    if (line === '>' && cur) continue                                   // a paragraph break inside a quote
    if (line.startsWith('> ')) {
      const body = line.slice(2).trim()
      const bold = /^\*\*(.+?)\*\*\s*(\*\((.+)\)\*)?$/.exec(body)
      const year = bold && /^\d+$/.test(bold[1]) ? bold[1] : null
      if (!cur) {
        const sender = bold && !year ? bold[1] : null
        cur = { section, part, before, sender, voice: voiceOf(sender), faint: /faint/.test(bold?.[3] ?? ''), lines: [] }
        blocks.push(cur)
        if (sender !== null) continue
      }
      cur.lines.push(year && cur.sender === null ? HEADING + year : body)
      continue
    }
    cur = null
    if (line.startsWith('### ')) { part = line.slice(4).trim(); before = '' }
    else if (line.startsWith('## ')) { section = line.slice(3).trim(); part = ''; before = '' }
    else if (line.trim()) before = line.trim()
  }
  return blocks
}

/**
 * The Lantern's line in place of a miner who never spoke, by the moon (see "When a miner is not aboard"):
 * the table's rows in moon order, null where the script says "Nothing".
 */
export function parseStandIns(text: string): (string | null)[] {
  const at = text.indexOf('## When a miner is not aboard')
  if (at < 0) return []
  const rows = text.slice(at).split('\n## ')[0].split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| What') && !l.startsWith('|---'))
  return rows.map(r => /\|\s*"(.+)"\s*\|\s*$/.exec(r)?.[1] ?? null)
}

/** The words around a number when it is one or none (see "When a count is one, or none"); `none` is null where the line is not shown. */
export interface CountWords { written: string; one: string; none: string | null }

/** The table "When a count is one, or none", longest first, so "[N] people were aboard it." is found before "[N] people". */
export function parseCountWords(text: string): CountWords[] {
  const at = text.indexOf('## When a count is one, or none')
  if (at < 0) return []
  const quoted = (cell: string) => /^\s*"(.+)"\s*$/.exec(cell)?.[1] ?? null
  return text.slice(at).split('\n## ')[0].split('\n')
    .filter(l => l.startsWith('| "'))
    .map(l => { const [, w, one, none] = l.split('|'); return { written: quoted(w)!, one: quoted(one)!, none: quoted(none) } })
    .filter(c => c.written && c.one)
    .sort((a, b) => b.written.length - a.written.length)
}
