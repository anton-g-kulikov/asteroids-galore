"""Build Lightboat.epub (EPUB 3, with an EPUB 2 toc.ncx) from website/novel/*.md.

Usage, from the repo root: python3 -I website/build_epub.py website/novel website/public/lightboat.epub

Add --kindle as a third argument for the edition sold on the Kindle Store: no cover page besides the cover image
(Amazon shows the image itself), no version line, and a copyright page after the title page. Write that one
outside website/public, which is served: python3 -I website/build_epub.py website/novel _meta/kindle/lightboat-kindle.epub --kindle
"""
import html, re, sys, uuid, zipfile, datetime, pathlib
import xml.etree.ElementTree as ET

src = pathlib.Path(sys.argv[1])
out = pathlib.Path(sys.argv[2])
KINDLE = '--kindle' in sys.argv[3:]

TITLE = 'Lightboat'
AUTHOR = 'Anton Kulikov'
VERSION = '1.19'   # shown on the title page and kept in the metadata; raise it when the text changes
COVER = next((p for p in (pathlib.Path(__file__).parent / f'epub-cover.{e}' for e in ('jpg', 'png')) if p.exists()), None)
LANG = 'en-GB'
BOOK_ID = 'urn:uuid:' + str(uuid.uuid5(uuid.NAMESPACE_URL, 'lightboat-novel-kindle' if KINDLE else 'lightboat-novel'))
COPYRIGHT = [f'Copyright © 2026 {AUTHOR}', 'All rights reserved.',
             'This is a work of fiction. Names, characters, places and events are the product of the author\'s imagination.']
MODIFIED = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')

# Parts as laid out in the Claude Doc's Chapters tab.
PAPERS = {16, 17}   # the two corporate papers: short lines, set left-aligned
PARTS = {1: 'Part One: The Registry', 7: 'Part Two: Nobody\'s List', 11: 'Part Three: The Heart'}

CSS = '''body { font-family: serif; line-height: 1.5; margin: 0 5%; }
h1 { font-size: 1.6em; font-weight: normal; text-align: center; margin: 3em 0 0.3em; }
p.num { text-align: center; font-size: 0.9em; letter-spacing: 0.2em; margin-top: 4em; }
p.num + h1 { margin-top: 0.3em; }
h1 + p, h2 + p { text-indent: 0; margin-top: 2em; }
p { margin: 0; text-indent: 1.5em; text-align: justify; }
p.flush { text-indent: 0; margin-top: 0.8em; }
.paper p { text-align: left; }
.part { text-align: center; margin-top: 35%; }
.part h1 { margin-top: 0; }
.title { text-align: center; margin-top: 30%; }
.title h1 { font-size: 2.4em; letter-spacing: 0.1em; margin-top: 0; }
.title p.author { text-align: center; text-indent: 0; letter-spacing: 0.2em; margin-top: 1.5em; }
.title p.version { text-align: center; text-indent: 0; font-size: 0.8em; letter-spacing: 0.1em; margin-top: 2em; }
.copyright { margin-top: 40%; }
.copyright p { text-align: center; text-indent: 0; font-size: 0.85em; margin-top: 0.8em; }
.cover { margin: 0; padding: 0; text-align: center; }
.cover img { max-width: 100%; max-height: 100%; }
'''

def inline(t):
    t = html.escape(t, quote=False)
    return re.sub(r'\*([^*]+)\*', r'<em>\1</em>', t)

def page(title, body):
    return ('<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n'
            f'<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="{LANG}" lang="{LANG}">\n'
            f'<head><meta charset="utf-8"/><title>{html.escape(title)}</title>'
            '<link rel="stylesheet" type="text/css" href="style.css"/></head>\n'
            f'<body>\n{body}\n</body>\n</html>\n')

files = sorted(src.glob('[0-9][0-9]-*.md'))
items = []   # (id, href, title, xhtml, kind, part)
if COVER and not KINDLE:
    items.append(('cover', 'cover.xhtml', 'Cover',
                  page('Cover', f'<section class="cover" epub:type="cover"><img src="{COVER.name}" alt="{TITLE}"/></section>'), 'front', None))
items.append(('title', 'title.xhtml', TITLE,
              page(TITLE, f'<section class="title" epub:type="titlepage"><h1>{TITLE}</h1><p class="author">{AUTHOR}</p>' + ('' if KINDLE else f'<p class="version">Version {VERSION}</p>') + '</section>'), 'front', None))
if KINDLE:
    items.append(('copyright', 'copyright.xhtml', 'Copyright',
                  page('Copyright', '<section class="copyright" epub:type="copyright-page">' + ''.join(f'<p>{html.escape(l, quote=False)}</p>' for l in COPYRIGHT) + '</section>'), 'front', None))
for f in files:
    n = int(f.name[:2])
    lines = [l for l in f.read_text().split('\n\n') if l.strip()]
    head = lines[0].strip()
    assert head.startswith('# '), f
    title = head[2:].strip()
    is_epilogue = title.startswith('Epilogue')
    if n in PARTS:
        pt = PARTS[n]
        items.append((f'part{n:02d}', f'part{n:02d}.xhtml', pt,
                      page(pt, f'<section class="part" epub:type="part"><h1>{html.escape(pt)}</h1></section>'), 'part', None))
    body = []
    if not is_epilogue:
        body.append(f'<p class="num">{n}</p>')
    body.append(f'<h1>{inline(title)}</h1>')
    for para in lines[1:]:
        # A line that ends in a backslash is a hard line break, as on the Read page.
        rows = [l.strip() for l in para.strip().split('\n')]
        cls = ' class="flush"' if re.match(r'^\d+\. ', rows[0]) else ''
        text = ''.join(inline(l[:-1].rstrip()) + '<br/>' if l.endswith('\\') else inline(l) + ' ' for l in rows).strip()
        body.append(f'<p{cls}>{text}</p>')
    label = title if is_epilogue else f'{n}. {title}'
    items.append((f'c{n:02d}', f'c{n:02d}.xhtml', label,
                  page(title, ('<section class="paper" epub:type="chapter">\n' if n in PAPERS else '<section epub:type="chapter">\n') + '\n'.join(body) + '\n</section>'), 'chapter', None))

# nav.xhtml, nested by part
nav = ['<nav epub:type="toc" id="toc"><h1>Contents</h1><ol>']
open_part = False
for iid, href, label, _, kind, _ in items:
    if kind == 'front':
        continue
    if kind == 'part':
        if open_part:
            nav.append('</ol></li>')
        nav.append(f'<li><a href="{href}">{html.escape(label)}</a><ol>')
        open_part = True
    elif label.startswith('Epilogue'):
        if open_part:
            nav.append('</ol></li>')
            open_part = False
        nav.append(f'<li><a href="{href}">{html.escape(label)}</a></li>')
    else:
        nav.append(f'<li><a href="{href}">{html.escape(label)}</a></li>')
if open_part:
    nav.append('</ol></li>')
nav.append('</ol></nav>')
nav.append('<nav epub:type="landmarks" hidden="hidden"><ol>'
           + ('<li><a epub:type="cover" href="cover.xhtml">Cover</a></li>' if COVER and not KINDLE else '') +
           '<li><a epub:type="titlepage" href="title.xhtml">Title</a></li>'
           '<li><a epub:type="bodymatter" href="part01.xhtml">Start</a></li></ol></nav>')
nav_xhtml = page('Contents', '\n'.join(nav))

# toc.ncx for older readers
pts, k = [], 0
for iid, href, label, _, kind, _ in items:
    if kind == 'front':
        continue
    k += 1
    pts.append(f'<navPoint id="np{k}" playOrder="{k}"><navLabel><text>{html.escape(label)}</text></navLabel><content src="{href}"/></navPoint>')
ncx = ('<?xml version="1.0" encoding="utf-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">'
       f'<head><meta name="dtb:uid" content="{BOOK_ID}"/></head><docTitle><text>{TITLE}</text></docTitle><docAuthor><text>{AUTHOR}</text></docAuthor>'
       '<navMap>' + ''.join(pts) + '</navMap></ncx>\n')

manifest = ['<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
            '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',
            '<item id="css" href="style.css" media-type="text/css"/>']
spine = []
if COVER:
    mime = 'image/png' if COVER.suffix == '.png' else 'image/jpeg'
    manifest.append(f'<item id="cover-image" href="{COVER.name}" media-type="{mime}" properties="cover-image"/>')
for iid, href, *_ in items:
    manifest.append(f'<item id="{iid}" href="{href}" media-type="application/xhtml+xml"/>')
    spine.append(f'<itemref idref="{iid}"/>')
opf = ('<?xml version="1.0" encoding="utf-8"?>\n'
       '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="en-GB">'
       '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">'
       f'<dc:identifier id="bookid">{BOOK_ID}</dc:identifier><dc:title>{TITLE}</dc:title><dc:creator>{AUTHOR}</dc:creator>'
       f'<dc:language>{LANG}</dc:language><meta property="dcterms:modified">{MODIFIED}</meta>'
       + ('' if KINDLE else f'<meta property="schema:version">{VERSION}</meta>')
       + ('<meta name="cover" content="cover-image"/>' if COVER else '') + '</metadata>'
       '<manifest>' + ''.join(manifest) + '</manifest>'
       '<spine toc="ncx">' + ''.join(spine) + '</spine></package>\n')
container = ('<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">'
             '<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>\n')

docs = {'OEBPS/content.opf': opf, 'OEBPS/nav.xhtml': nav_xhtml, 'OEBPS/toc.ncx': ncx, 'META-INF/container.xml': container}
for iid, href, _, x, *_ in items:
    docs['OEBPS/' + href] = x
for name, text in docs.items():
    ET.fromstring(text.encode())  # every XML file must parse

with zipfile.ZipFile(out, 'w') as z:
    z.writestr(zipfile.ZipInfo('mimetype'), 'application/epub+zip', compress_type=zipfile.ZIP_STORED)
    for name, text in docs.items():
        z.writestr(name, text, compress_type=zipfile.ZIP_DEFLATED)
    z.writestr('OEBPS/style.css', CSS, compress_type=zipfile.ZIP_DEFLATED)
    if COVER:
        z.write(COVER, 'OEBPS/' + COVER.name, compress_type=zipfile.ZIP_STORED)

words = sum(len(re.sub('<[^>]+>', ' ', x).split()) for _, _, _, x, k, _ in items if k == 'chapter')
print(('kindle edition;' if KINDLE else 'version ' + VERSION + ';'), 'cover', (COVER.name if COVER else 'none') + ';', out, out.stat().st_size, 'bytes;', len([i for i in items if i[4] == 'chapter']), 'chapters;', words, 'words')
