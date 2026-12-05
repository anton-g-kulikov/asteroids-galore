import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// The website (getlightboat.web.app), built apart from the game into dist-website/.
// The Read page bundles the novel's chapters from website/novel/. Its Listen page plays the game's own music engine from src/music, so it always plays the soundtrack as built.
const page = (name: string) => fileURLToPath(new URL(`./website/${name}`, import.meta.url))

export default defineConfig({
  root: 'website',
  base: '/',
  build: {
    outDir: '../dist-website',
    emptyOutDir: true,
    rollupOptions: { input: { index: page('index.html'), read: page('read.html'), listen: page('listen.html') } },
  },
})
