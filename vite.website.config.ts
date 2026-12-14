import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// The website (getlightboat.web.app), built apart from the game into dist-website/.
// The Read page bundles the novel's chapters from website/novel/. Its Listen page plays the game's own music engine from src/music, so it always plays the soundtrack as built.
const page = (name: string) => fileURLToPath(new URL(`./website/${name}`, import.meta.url))

// The novel's version, shown under the Read page's ebook button: the one build_epub.py puts in the book itself.
const novelVersion = /^VERSION = '([^']+)'/m.exec(readFileSync(page('build_epub.py'), 'utf8'))?.[1]
if (!novelVersion) throw new Error("No VERSION = '…' line in website/build_epub.py")

export default defineConfig({
  root: 'website',
  base: '/',
  define: { __NOVEL_VERSION__: JSON.stringify(novelVersion) },
  build: {
    outDir: '../dist-website',
    emptyOutDir: true,
    rollupOptions: { input: { index: page('index.html'), read: page('read.html'), listen: page('listen.html'), watch: page('watch.html') } },
  },
})
