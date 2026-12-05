import { describe, expect, it } from 'vitest'
import { chapterTitle, renderMarkdown } from '../../website/read/markdown'

describe('renderMarkdown', () => {
  it('turns blank-line separated text into paragraphs, joining wrapped lines', () => {
    expect(renderMarkdown('One line\nwrapped on.\n\nAnother.')).toBe('<p>One line wrapped on.</p>\n<p>Another.</p>')
  })

  it('renders headings of three levels', () => {
    expect(renderMarkdown('# One\n\n## Two\n\n### Three')).toBe('<h1>One</h1>\n<h2>Two</h2>\n<h3>Three</h3>')
  })

  it('renders italics and bold, with stars or underscores', () => {
    expect(renderMarkdown('*the Lantern* and _m00n_, **now** and __here__'))
      .toBe('<p><em>the Lantern</em> and <em>m00n</em>, <strong>now</strong> and <strong>here</strong></p>')
  })

  it('leaves underscores inside a word alone', () => {
    expect(renderMarkdown('snake_case_name')).toBe('<p>snake_case_name</p>')
  })

  it('escapes HTML, so the text can never become markup', () => {
    expect(renderMarkdown('<script>x</script> & "q"')).toBe('<p>&lt;script&gt;x&lt;/script&gt; &amp; &quot;q&quot;</p>')
  })

  it('renders a scene break from ---, *** or * * *', () => {
    expect(renderMarkdown('A.\n\n---\n\nB.\n\n* * *\n\nC.')).toBe('<p>A.</p>\n<hr>\n<p>B.</p>\n<hr>\n<p>C.</p>')
  })

  it('renders a quote, its lines joined and its paragraphs kept', () => {
    expect(renderMarkdown('> **LANTERN**\n> Pilot, I woke you.\n>\n> Second.'))
      .toBe('<blockquote><p><strong>LANTERN</strong> Pilot, I woke you.</p>\n<p>Second.</p></blockquote>')
  })

  it('renders a list', () => {
    expect(renderMarkdown('- one\n- *two*')).toBe('<ul><li>one</li><li><em>two</em></li></ul>')
  })

  it('keeps a hard line break made with two trailing spaces or a backslash', () => {
    expect(renderMarkdown('Line one  \nLine two\\\nLine three')).toBe('<p>Line one<br>Line two<br>Line three</p>')
  })

  it('accepts Windows line endings', () => {
    expect(renderMarkdown('# T\r\n\r\nText.')).toBe('<h1>T</h1>\n<p>Text.</p>')
  })
})

describe('chapterTitle', () => {
  it('is the first heading', () => {
    expect(chapterTitle('Some words.\n\n# Woken\n\nText', 'fallback')).toBe('Woken')
  })

  it('falls back when there is no heading', () => {
    expect(chapterTitle('Just text.', '01 woken')).toBe('01 woken')
  })
})
