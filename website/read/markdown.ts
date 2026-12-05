// A small Markdown renderer for the novel's chapters: the parts prose uses and nothing more.
// Headings (# to ###), paragraphs, *italics* and **bold**, quotes, lists, scene breaks (---, ***, * * *)
// and hard line breaks. Everything is escaped first, so a chapter can never put markup on the page.

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function inline(text: string): string {
  return escape(text)
    .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, '<strong>$2</strong>')
    .replace(/\*(?=\S)(.+?)(?<=\S)\*/g, '<em>$1</em>')
    .replace(/(?<![\p{L}\p{N}])_(?=\S)(.+?)(?<=\S)_(?![\p{L}\p{N}])/gu, '<em>$1</em>')
}

/** One paragraph's lines: joined with a space, or with a break where a line ends in two spaces or a backslash. */
function lines(ls: string[]): string {
  return ls.map((l, i) => {
    const last = i === ls.length - 1
    const hard = !last && (/ {2,}$/.test(l) || /\\$/.test(l))
    const text = inline(l.replace(/\\$/, '').trim())
    return text + (last ? '' : hard ? '<br>' : ' ')
  }).join('')
}

const isBreak = (l: string) => /^ {0,3}([-*_])( *\1){2,} *$/.test(l)

export function renderMarkdown(source: string): string {
  const all = source.replace(/\r\n?/g, '\n').split('\n')
  const out: string[] = []
  let i = 0
  while (i < all.length) {
    const line = all[i]
    if (!line.trim()) { i++; continue }
    const heading = /^(#{1,3})\s+(.*?)\s*#*\s*$/.exec(line)
    if (heading) { const n = heading[1].length; out.push(`<h${n}>${inline(heading[2])}</h${n}>`); i++; continue }
    if (isBreak(line)) { out.push('<hr>'); i++; continue }
    if (/^>/.test(line)) {
      const inner: string[] = []
      while (i < all.length && /^>/.test(all[i])) inner.push(all[i++].replace(/^> ?/, ''))
      out.push(`<blockquote>${renderMarkdown(inner.join('\n'))}</blockquote>`)
      continue
    }
    if (/^[-*+] /.test(line)) {
      const items: string[] = []
      while (i < all.length && /^[-*+] /.test(all[i])) items.push(`<li>${inline(all[i++].slice(2).trim())}</li>`)
      out.push(`<ul>${items.join('')}</ul>`)
      continue
    }
    const para: string[] = []
    while (i < all.length && all[i].trim() && !/^(#{1,3}\s|>|[-*+] )/.test(all[i]) && !isBreak(all[i])) para.push(all[i++])
    out.push(`<p>${lines(para)}</p>`)
  }
  return out.join('\n')
}

/** A chapter's title: its first heading, or the fallback when it has none. */
export function chapterTitle(source: string, fallback: string): string {
  const m = /^#{1,3}\s+(.*?)\s*#*\s*$/m.exec(source.replace(/\r\n?/g, '\n'))
  return m ? m[1].replace(/[*_]/g, '') : fallback
}
