# The website

getlightboat.com (also reachable at getlightboat.web.app; `www` redirects to it, and `/play` redirects to the game at play.getlightboat.com): the title and three buttons, READ, LISTEN and PLAY. Built with Vite apart from the game (`vite.website.config.ts`, into `dist-website/`), and deployed with it as the `website` hosting target.

- `npm run dev:website` serves it locally; `npm run build` builds it together with the game.
- **Listen** (`listen.html`, `listen.ts`) plays the game's own music engine and sound effects from `src/music` and `src/audio`.
- **Read** (`read.html`, `read/`) shows the novel, a chapter at a time, with the soundtrack on a switch that starts it again at each chapter.

## The novel's chapters

One Markdown file a chapter in `website/novel/`, named so that file-name order is reading order: `01-woken.md`, `02-….md`. The part after the number is the chapter's address (`/read#01-woken`), so keep it once published.

- The chapter's title is its first heading (`# Woken`).
- What is rendered: headings (`#` to `###`), paragraphs, `*italics*`, `**bold**`, quotes (`>`), lists (`- `), scene breaks (`---`, `***` or `* * *`) and hard line breaks (two spaces or `\` at a line's end). Anything else shows as plain text; HTML is never rendered.
- The contents page links the whole novel as an ebook, `public/lightboat.epub`. It is a built file, so rebuild it after changing a chapter, from the repo root: `python3 -I website/build_epub.py website/novel website/public/lightboat.epub`. The script puts in the part titles (chapters 1, 7 and 11), and leaves a chapter whose title starts "Epilogue" unnumbered. Its `VERSION` is on the book's title page and under the Read page's ebook button: raise it when the text changes. A cover goes in by itself once there is an `epub-cover.jpg` or `epub-cover.png` beside the script.
- Each chapter plays the start screen's music by default. A chapter can be given its own soundtrack in `SOUNDTRACKS` in `read/read.ts`.
