import { MUSIC, type Mode } from '../../src/music/score'
import { loadSound, type Engine } from '../sound'
import { chapterTitle, renderMarkdown } from './markdown'

// The Read page: the novel's chapters from website/novel/*.md, in file-name order, one at a time, with the
// soundtrack on a switch. A chapter opened with the soundtrack on starts it again from its first bar.

/** The ebook's version, put in by vite.website.config.ts from build_epub.py. */
declare const __NOVEL_VERSION__: string

interface Chapter { slug: string; title: string; html: string; numbered: boolean }

// A prologue or an epilogue keeps its place in file-name order but takes no number in the contents.
const UNNUMBERED = /^(prologue|epilogue)\b/i

const files = import.meta.glob('../novel/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const chapters: Chapter[] = Object.keys(files).sort().map(path => {
  const slug = path.replace(/^.*\//, '').replace(/\.md$/, '')
  const title = chapterTitle(files[path], slug.replace(/^\d+[-_ ]*/, '').replace(/[-_]/g, ' '))
  return { slug, title, html: renderMarkdown(files[path]), numbered: !UNNUMBERED.test(title) }
})

/**
 * What plays under a chapter. One soundtrack for every chapter for now: the start screen's music, every part at its
 * slower tempo. A chapter can be given its own here later, by its file name without `.md`.
 */
interface Soundtrack { mode: Mode; speed: number }
const DEFAULT_SOUNDTRACK: Soundtrack = { mode: 'menu', speed: MUSIC.menuSpeed }
const SOUNDTRACKS: Record<string, Soundtrack> = {}
const soundtrackFor = (slug: string | null): Soundtrack => (slug && SOUNDTRACKS[slug]) || DEFAULT_SOUNDTRACK

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const page = $('page'), music = $<HTMLButtonElement>('music')

let engine: Engine | null = null
let musicOn = false, loading = false
let current: string | null = null

function startSoundtrack() {
  if (!engine || !musicOn) return
  const s = soundtrackFor(current)
  engine.set(s.mode, s.speed, 0, 1)
  engine.start()
}

music.addEventListener('click', () => {
  if (loading) return
  if (musicOn) { musicOn = false; engine?.stop(0.8); showMusic(); return }
  musicOn = true; loading = true; showMusic()
  loadSound().then(s => { engine = s.engine; loading = false; startSoundtrack(); showMusic() }, error => {
    console.warn('Sound unavailable', error)
    musicOn = false; loading = false; showMusic()
  })
})

function showMusic() {
  music.setAttribute('aria-pressed', String(musicOn))
  music.textContent = loading ? '♪ …' : musicOn ? '♪ ON' : '♪ OFF'
  music.setAttribute('aria-label', musicOn ? 'Soundtrack on: turn it off' : 'Soundtrack off: turn it on')
}

const link = (href: string, text: string, cls = '') => `<a class="${cls}" href="${href}">${text}</a>`

function show() {
  const slug = decodeURIComponent(location.hash.slice(1))
  const at = chapters.findIndex(c => c.slug === slug)
  const chapter = at >= 0 ? chapters[at] : null
  const changed = (chapter?.slug ?? null) !== current
  current = chapter?.slug ?? null

  if (!chapter) {
    document.title = 'Read — Lightboat'
    page.innerHTML = `<h1 class="read-title">READ</h1><p class="byline">Lightboat, a novel by Anton Kulikov</p>` + (chapters.length
      ? `<ol class="contents">${chapters.map(c => `<li${c.numbered ? '' : ' class="unnumbered"'}>${link(`#${encodeURIComponent(c.slug)}`, c.title)}</li>`).join('')}</ol>`
        + `<p class="ebook"><a class="chip" href="/lightboat.epub" download="Lightboat.epub">DOWNLOAD EPUB</a><span class="version">Version ${__NOVEL_VERSION__}</span></p>`
      : `<p class="empty">No chapters yet.</p>`)
  } else {
    document.title = `${chapter.title} — Lightboat`
    const prev = chapters[at - 1], next = chapters[at + 1]
    page.innerHTML = `<article class="chapter">${chapter.html}</article>
      <nav class="turn">
        ${prev ? link(`#${encodeURIComponent(prev.slug)}`, '← PREVIOUS', 'chip') : '<span></span>'}
        ${link('#', 'CONTENTS', 'chip')}
        ${next ? link(`#${encodeURIComponent(next.slug)}`, 'NEXT →', 'chip') : '<span></span>'}
      </nav>` + (next ? '' : `
      <aside class="after">
        <p>The Lantern’s thirty-eight days home, with nobody in the berth.</p>
        <a class="watch" href="/watch">WATCH</a>
      </aside>`)
    if (changed) startSoundtrack()               // each chapter starts the soundtrack again
  }
  if (changed) window.scrollTo(0, 0)
}

window.addEventListener('hashchange', show)
showMusic()
show()
