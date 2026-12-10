// Installed on Android with `display: fullscreen`, Chrome sometimes lays the
// page out below where the status bar was, leaving that strip of the window
// unpainted (the page's own background is black everywhere it reaches). Asking
// for fullscreen on the page itself makes the browser lay it over the whole
// screen. Browsers allow that only on a tap or a key, so the first one asks.
// A finger counts as a tap for the browser only when it lifts (pointerup); a
// mouse counts when it presses (pointerdown). Asked at any other moment the
// browser refuses, so `pointer` asks only at the moment that counts. A refusal
// is not final: leaving the app and coming back loses fullscreen and brings
// the strip back, so the next tap asks again.
// In a browser tab nothing is asked: that would surprise a player who only
// opened a link. Where the Fullscreen API is missing (iPhone), nothing happens.

export interface FullscreenEnv {
  readonly fullscreenEnabled: boolean
  readonly fullscreenElement: unknown
  /** True when the page runs in this display mode (`matchMedia('(display-mode: …)')`). */
  displayMode(mode: 'fullscreen' | 'standalone'): boolean
  /** Asks for fullscreen on the whole page. */
  request(): Promise<void>
}

export interface FullscreenKeeper {
  /** A key pressed, or a moment the browser takes as a tap. */
  tap(): void
  /** A pointer pressed (`down`) or lifted (`up`): asks only at the moment the browser takes as a tap. */
  pointer(phase: 'down' | 'up', pointerType: string): void
}

export function createFullscreenKeeper(env: FullscreenEnv): FullscreenKeeper {
  const tap = () => {
    if (!env.fullscreenEnabled || env.fullscreenElement) return
    if (!env.displayMode('fullscreen') && !env.displayMode('standalone')) return
    try {
      env.request().catch(() => {})
    } catch {
      // refused: the next tap asks again
    }
  }
  return {
    tap,
    pointer(phase, pointerType) {
      if ((pointerType === 'mouse') === (phase === 'down')) tap()
    },
  }
}

/** The page's own environment. */
export function browserFullscreen(): FullscreenEnv {
  return {
    get fullscreenEnabled() { return !!document.fullscreenEnabled },
    get fullscreenElement() { return document.fullscreenElement },
    displayMode: mode => !!window.matchMedia?.(`(display-mode: ${mode})`).matches,
    request: () => document.documentElement.requestFullscreen({ navigationUI: 'hide' }),
  }
}
