import { ADULTS, FOLLOW, LOG, LOG_DAY, VOYAGE, WATER_AT_START, listName, outOn, tabsUsed, waterLeft } from './voyage'

// The Watch page: the flight home a day at a time, stepped or played. The day is in the address (/watch#12).
// Everything shown comes from voyage.ts; this file only draws it.

const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T
const scrub = $<HTMLInputElement>('scrub'), play = $<HTMLButtonElement>('play')
const DAYS = VOYAGE.days
const PLAY_MS = 900
const still = matchMedia('(prefers-reduced-motion: reduce)')

let day = 1
let follow = 0                     // which of FOLLOW
let timer: number | undefined

// The water chart: day 0 (139) at the left, day 38 (2.2) at the right.
const wx = (d: number) => 10 + (d / DAYS) * 340
const wy = (v: number) => 10 + (1 - v / WATER_AT_START) * 110
const points = Array.from({ length: DAYS + 1 }, (_, d) => `${wx(d).toFixed(1)} ${wy(waterLeft(d)).toFixed(1)}`)

// Fixed parts, drawn once.
const crew = $('crew'), stay = $('stay'), strip = $('strip'), followRow = $('follow')
// One square for each person, always in the same place: the list in order, then those who stay in.
crew.innerHTML = Array.from({ length: ADULTS }, (_, i) => `<li data-place="${i + 1}"></li>`).join('')
stay.innerHTML = VOYAGE.stayIn.map(who => `<li data-who="${who}"></li>`).join('')
strip.innerHTML = '<li></li>'.repeat(DAYS)
followRow.innerHTML = FOLLOW.map((p, i) => `<button class="who" type="button" data-i="${i}" aria-pressed="false">${p.name}</button>`).join('')
const markLine = $('markLine'), markBox = $('markBox')
markLine.setAttribute('x1', String(wx(LOG_DAY)))
markLine.setAttribute('x2', String(wx(LOG_DAY)))
markBox.setAttribute('x', String(wx(LOG_DAY) - 4))
markBox.setAttribute('transform', `rotate(45 ${wx(LOG_DAY)} 129)`)
// The list: a row for each place and for those who stay in, a column for each day.
const dayNumbers = Array.from({ length: DAYS }, (_, i) => i + 1)
$('rota').innerHTML =
  `<thead><tr><th></th>${dayNumbers.map(d => d === LOG_DAY ? `<th class="mark" data-day="${d}" title="Day ${d}: the log">◇</th>` : `<th data-day="${d}">${d === 1 || d % 5 === 0 ? d : ''}</th>`).join('')}</tr></thead><tbody>`
  + Array.from({ length: ADULTS }, (_, i) => i + 1).map(p =>
    `<tr${p === 1 ? ' class="her"' : ''}><th>${listName(p)}</th>${dayNumbers.map(d => `<td data-day="${d}"${outOn(d).includes(p) ? ' class="on"' : ''}></td>`).join('')}</tr>`).join('')
  + VOYAGE.stayIn.map(who => `<tr class="stay"><th>${who}</th>${dayNumbers.map(d => `<td data-day="${d}"></td>`).join('')}</tr>`).join('')
  + '</tbody>'
const rotaCells = [...document.querySelectorAll<HTMLElement>('#rota [data-day]')]
// A tap on the list goes to that day.
$('rota').addEventListener('click', e => {
  const d = (e.target as HTMLElement).closest<HTMLElement>('[data-day]')?.dataset.day
  if (d) { stop(); go(Number(d)) }
})

// Back to the book's last chapter, where the link to this page is.
const chapters = Object.keys(import.meta.glob('../novel/*.md')).sort()
const lastChapter = chapters.at(-1)?.replace(/^.*\//, '').replace(/\.md$/, '')
if (lastChapter) $<HTMLAnchorElement>('back').href = `/read#${encodeURIComponent(lastChapter)}`

document.querySelector<HTMLElement>('.mark22')!.style.left = `${((LOG_DAY - 1) / (DAYS - 1)) * 100}%`

/** Whether the followed person is out on a day. */
function followedOut(d: number): boolean {
  const p = FOLLOW[follow]
  return 'place' in p ? outOn(d).includes(p.place) : false
}

function show() {
  const out = outOn(day), outSet = new Set(out)
  const inPlaces = Array.from({ length: ADULTS }, (_, i) => i + 1).filter(p => !outSet.has(p))
  const inCount = inPlaces.length + VOYAGE.stayIn.length
  const p = FOLLOW[follow]
  const followedPlace = 'place' in p ? p.place : null

  $('day').textContent = String(day)
  scrub.value = String(day)
  $('inCount').textContent = String(inCount)
  $('outCount').textContent = String(out.length)

  // Each person in their own square: bright when out this day. The followed one is ringed.
  for (const cell of crew.children as HTMLCollectionOf<HTMLElement>) {
    const place = Number(cell.dataset.place), isOut = outSet.has(place)
    cell.className = (isOut ? 'out' : '') + (place === followedPlace ? ' ringed' : '')
    cell.title = `${place === 1 ? '1263' : `Place ${place} on the list`}: ${isOut ? 'out' : 'in a cradle'}`
  }
  for (const cell of stay.children as HTMLCollectionOf<HTMLElement>) {
    cell.className = 'stayIn' in p && cell.dataset.who === p.name ? 'ringed' : ''
    cell.title = `${cell.dataset.who === 'CHILD' ? 'A child' : cell.dataset.who}: in a cradle the whole run`
  }

  // Following one person through the run.
  for (const b of followRow.querySelectorAll<HTMLElement>('button')) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === follow))
  $('followName').textContent = p.name
  $('followState').textContent = 'stayIn' in p ? '· IN A CRADLE THE WHOLE RUN' : followedOut(day) ? '· OUT THIS DAY' : '· IN A CRADLE THIS DAY'
  ;[...strip.children].forEach((cell, i) => { cell.className = (followedOut(i + 1) ? 'out' : '') + (i + 1 === day ? ' now' : '') })

  // Water and tabs.
  const water = waterLeft(day)
  $('water').textContent = water.toFixed(1)
  $('line').setAttribute('d', 'M' + points.slice(0, day + 1).join(' L'))
  $('ahead').setAttribute('d', day < DAYS ? 'M' + points.slice(day).join(' L') : '')
  $('area').setAttribute('d', 'M' + points.slice(0, day + 1).join(' L') + ` L${wx(day).toFixed(1)} 120 L10 120 Z`)
  $('dot').setAttribute('cx', wx(day).toFixed(1))
  $('dot').setAttribute('cy', wy(water).toFixed(1))
  $('chart').setAttribute('aria-label', `Water left: ${water.toFixed(1)} person-days at the end of day ${day} of ${DAYS}, from 139 at m06n.`)
  $('tabsAll').textContent = String(tabsUsed(day))

  // The log: the day's record, and the days the book marks.
  $('record').textContent = `DAY ${day}. ${inCount} in cradles, ${out.length} out. Water ${water.toFixed(1)}. Tabs ${VOYAGE.outPerDay}. The berth empty.`
  const said = $('said')
  said.textContent = LOG[day] ?? ''
  said.hidden = !LOG[day]
  $('four').hidden = day !== LOG_DAY
  $('earth').hidden = day !== DAYS

  for (const c of rotaCells) c.classList.toggle('now', Number(c.dataset.day) === day)

  $<HTMLButtonElement>('prev').disabled = day === 1
  $<HTMLButtonElement>('next').disabled = day === DAYS
  history.replaceState(null, '', `#${day}`)
}

function go(d: number) {
  day = Math.min(DAYS, Math.max(1, Math.round(d) || 1))
  show()
}

function stop() {
  clearInterval(timer); timer = undefined
  play.textContent = 'PLAY'; play.setAttribute('aria-pressed', 'false')
}

play.addEventListener('click', () => {
  if (timer !== undefined) return stop()
  if (day === DAYS) go(1)
  play.textContent = 'PAUSE'; play.setAttribute('aria-pressed', 'true')
  timer = window.setInterval(() => {
    go(day + 1)
    if (day === DAYS) stop()
  }, still.matches ? PLAY_MS * 2 : PLAY_MS)
})

$('prev').addEventListener('click', () => { stop(); go(day - 1) })
$('next').addEventListener('click', () => { stop(); go(day + 1) })
scrub.addEventListener('input', () => { stop(); go(Number(scrub.value)) })
followRow.addEventListener('click', e => {
  const i = (e.target as HTMLElement).closest<HTMLElement>('[data-i]')?.dataset.i
  if (i !== undefined) { follow = Number(i); show() }
})

const fromAddress = () => go(Number(location.hash.slice(1)) || 1)
window.addEventListener('hashchange', () => { stop(); fromAddress() })
fromAddress()
