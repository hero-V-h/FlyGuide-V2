#!/usr/bin/env python3
"""Fly photos: Wikimedia Commons -> assets/flies/*.webp and assets/flies/credits.json.

Usage: python3 scripts/fetch-photos.py <cache folder>     (needs Pillow and curl)
Reads src/data/fly-photos.json. Asks for Wikimedia's own resized copies, one request at a time,
and waits as long as it is told to when asked to slow down. Cached files are not fetched again.
"""
import html, json, os, re, subprocess, sys, time, urllib.parse
from PIL import Image
CACHE = sys.argv[1]; OUT = 'assets/flies'; UA = 'FlyGuidePhotoFetch/1.0 (one-off image fetch)'
os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT + '/small', exist_ok=True)

def get(url, dest):
    if os.path.exists(dest): return
    part, head = dest + '.part', dest + '.head'
    for _ in range(8):
        r = subprocess.run(['curl', '-sS', '-m', '30', '-A', UA, '-D', head, '-o', part, '-w', '%{http_code}', url], capture_output=True, text=True)
        if r.stdout == '200': os.rename(part, dest); os.remove(head); time.sleep(1); return
        waits = re.findall(r'(?im)^retry-after: *(\d+)', open(head).read()) if os.path.exists(head) else []
        if r.stdout != '429': sys.exit(f'{r.stdout} {r.stderr.strip()} {url}')
        time.sleep(int(waits[-1]) + 3 if waits else 30)
    sys.exit('Still told to slow down after 8 tries: ' + url)

text = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s or ''))).strip()
photos = {k: v for k, v in json.load(open('src/data/fly-photos.json')).items() if k[0] != '_'}
files = {v['file']: v['y'] for v in photos.values()}
info = os.path.join(CACHE, 'info.json')
get('https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode(dict(action='query', prop='imageinfo', iiprop='url|extmetadata', iiurlwidth='960', format='json', formatversion='2', titles='|'.join('File:' + f for f in files))), info)
pages = {p['title'][5:]: p for p in json.load(open(info))['query']['pages']}
credits = {}
for f, y in files.items():
    i = pages[f]['imageinfo'][0]; meta = lambda k: text(i['extmetadata'].get(k, {}).get('value'))
    name = re.sub(r'[^a-z0-9]+', '-', os.path.splitext(f)[0].lower()).strip('-')
    raw = os.path.join(CACHE, name + '.img'); get(i['thumburl'], raw)
    im = Image.open(raw).convert('RGB'); w, h = im.size; ch = min(h, w // 2)
    top = max(0, min(h - ch, round(h * y - ch / 2)))
    im = im.crop((0, top, w, top + ch))
    im.resize((560, 280), Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=62, method=6)
    im.resize((400, 200), Image.LANCZOS).save(f'{OUT}/small/{name}.webp', quality=52, method=6)   # phase 1 build, which has a tighter size limit
    lic = meta('LicenseShortName')
    if not re.match(r'(CC BY(-SA)? \d|CC0|Public domain)', lic): sys.exit(f'Check the licence of {f}: {lic}')
    credits[f] = {'img': name, 'by': meta('Artist'), 'licence': lic, 'licenceUrl': meta('LicenseUrl'), 'page': i['descriptionurl']}
json.dump(credits, open(f'{OUT}/credits.json', 'w'), indent=1, ensure_ascii=False, sort_keys=True)
print('done:', len(photos), 'flies,', len(credits), 'photos,', sum(os.path.getsize(f"{OUT}/{c['img']}.webp") for c in credits.values()) // 1024, 'KB')
