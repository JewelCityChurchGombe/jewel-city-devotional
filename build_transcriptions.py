#!/usr/bin/env python3
"""Rebuild transcriptions.html for the WORD devotional app.

Usage: python3 build_transcriptions.py <transcript-slug>
The featured transcript is the one today's devotional was drawn from; it is
embedded in full so members can scroll and read it inside the app. All other
published messages follow as links, and a final link opens the church
website's sermon page. Run after each nightly edition is published.
"""
import html, json, pathlib, re, sys

CHURCH_SITE = pathlib.Path('/workspace/church-site')
OUT = pathlib.Path(__file__).resolve().parent / 'transcriptions.html'

def parse_list():
    s = (CHURCH_SITE / 'media.html').read_text()
    blocks = re.findall(r'<a class="sermon-card" href="transcripts/([^"]+)">([\s\S]*?)</a>', s)
    items = []
    for href, inner in blocks:
        slug = href[:-5] if href.endswith('.html') else href
        if not (CHURCH_SITE / 'transcripts' / f'{slug}.html').exists():
            continue
        d = re.search(r'<span class="s-date">([^<]*)</span>', inner)
        t = re.search(r'<span class="s-tag">([^<]*)</span>', inner)
        h = re.search(r'<h3>([\s\S]*?)</h3>', inner)
        p = re.search(r'<p>([\s\S]*?)</p>', inner)
        if not (d and h and p):
            continue
        items.append({
            'u': slug,
            'd': html.unescape(d.group(1)).strip(),
            't': html.unescape(t.group(1)).strip() if t else '',
            'h': html.unescape(re.sub(r'\s+', ' ', h.group(1))).strip(),
            'p': html.unescape(re.sub(r'\s+', ' ', p.group(1))).strip(),
        })
    return items

ALLOWED = {'p','h1','h2','h3','h4','h5','h6','strong','em','b','i','u','ul','ol','li','blockquote','br','hr','span'}

def sanitize(fragment):
    # drop script/style blocks entirely
    fragment = re.sub(r'<(script|style)[\s\S]*?</\1>', '', fragment, flags=re.I)
    def repl(m):
        tag, close, name = m.group(1), m.group(2) or '', m.group(3).lower()
        if name in ALLOWED:
            return f'</{name}>' if close else f'<{name}>'
        return '' if not close else ''
    frag = re.sub(r'<(/?)([a-zA-Z0-9]+)[^>]*?(/?)>', lambda m: f'</{m.group(2).lower()}>' if m.group(1) else (f'<{m.group(2).lower()}>' if m.group(2).lower() in ALLOWED else ''), fragment)
    frag = re.sub(r'\n{3,}', '\n\n', frag)
    return frag.strip()

def extract_featured(slug):
    page = (CHURCH_SITE / 'transcripts' / f'{slug}.html').read_text()
    kick = re.search(r'<p class="kicker"[^>]*>([^<]*)</p>', page)
    title = re.search(r'<div class="container transcript-head">[\s\S]*?<h1>([\s\S]*?)</h1>', page)
    body = re.search(r'<div class="transcript-body">([\s\S]*?)</div>\s*</div>\s*</section>', page)
    if not (title and body):
        raise SystemExit(f'could not extract featured transcript: {slug}')
    date, tag = '', ''
    if kick:
        parts = [x.strip() for x in html.unescape(kick.group(1)).split('·')]
        if parts: date = parts[0]
        if len(parts) > 1: tag = ' · '.join(parts[1:])
    return {
        'slug': slug,
        'date': date,
        'tag': tag,
        'title': html.unescape(re.sub(r'\s+', ' ', title.group(1))).strip(),
        'body': sanitize(body.group(1)),
    }

def build(featured, items):
    more = [i for i in items if i['u'] != featured['slug']]
    data = json.dumps(more, ensure_ascii=False)
    tag_html = f"<span class='tr-tag'>{esc(featured['tag'])}</span>" if featured['tag'] else ''
    page = f"""<!doctype html>
<html lang='en'>
<head>
<meta charset='utf-8'>
<meta name='viewport' content='width=device-width, initial-scale=1'>
<title>Transcriptions · Word of Righteousness Devotional</title>
<meta name='description' content='The full, transcribed message behind today's devotional, ready to read.'>
<link rel='preconnect' href='https://fonts.googleapis.com'>
<link rel='preconnect' href='https://fonts.gstatic.com' crossorigin>
<link href='https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,500&family=Inter:wght@400;500;600&display=swap' rel='stylesheet'>
<link rel='stylesheet' href='styles.css'>
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="manifest.json">
<meta name="theme-color" content="#6E1220">
</head>
<body>
<header class='site'>
<img class='brand-mark' src='wor-logo-gold.png' alt='Word of Righteousness'>
<p class='eyebrow'>Word of Righteousness</p>
<h1>The Daily Devotional</h1>
<p class='tagline'>A daily portion from the messages preached among us</p>
<nav><a href='index.html'>Today</a><a href='archive.html'>Archive</a><a href='transcriptions.html' class='active'>Transcriptions</a></nav>
</header>
<main>
<section class='card' id='feat'>
<p class='tr-eyebrow'>Today's devotional was drawn from this message</p>
<h3 class='tr-feat-title'>{esc(featured['title'])}</h3>
<p class='tr-meta'><span>{esc(featured['date'])}</span>{tag_html}</p>
<div class='tr-full'>
{featured['body']}
</div>
<p class='tr-back'><a href='index.html'>← Read today's devotional</a></p>
</section>
<section class='card'>
<h3 class='block-label'>More messages</h3>
<p class='tr-count' id='tr-count'></p>
<ul id='tr-list' class='tr-list'></ul>
<p class='all-link'><a href='https://jewelcitychurchgombe.github.io/media.html'>Read more transcripts on the Jewel City Church website →</a></p>
</section>
</main>
<footer class='site-foot'><p>© 2026 Word of Righteousness</p><p><a href='https://github.com/JewelCityChurchGombe/jewel-city-devotional/releases/download/v1.0/word-devotional.apk'>Install the Android app</a></p></footer>
<script>
const TRANSCRIPTS = {data};
const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
document.getElementById('tr-count').textContent = TRANSCRIPTS.length + ' more messages';
document.getElementById('tr-list').innerHTML = TRANSCRIPTS.map(e =>
  `<li><a class='tr-item' href='https://jewelcitychurchgombe.github.io/transcripts/${{e.u}}.html'>`+
  `<span class='tr-meta'><span>${{esc(e.d)}}</span>${{e.t?`<span class='tr-tag'>${{esc(e.t)}}</span>`:''}}</span>`+
  `<h4>${{esc(e.h)}}</h4><p>${{esc(e.p)}}</p><span class='tr-go'>Read transcript →</span></a></li>`
).join('');
</script>
</body>
</html>
"""
    # esc is not defined in page scope for the featured block; escape server-side instead
    OUT.write_text(page)

def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')

if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('usage: build_transcriptions.py <transcript-slug>')
    slug = sys.argv[1].strip().removesuffix('.html')
    featured = extract_featured(slug)
    items = parse_list()
    if not any(i['u'] == slug for i in items):
        print(f'note: {slug} not yet listed on the church sermons page')
    build(featured, items)
    print(f'built transcriptions.html: featured {slug} ({featured["title"]}), {len(items)-1} more messages')
