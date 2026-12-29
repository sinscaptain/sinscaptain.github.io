"""Apply the journal only to the scrubbed public reader at Pages build time."""
from pathlib import Path
import base64, datetime, json, re, sys

ROOT = Path(__file__).resolve().parent

def validate_photos(e):
    photos=e.get('photos',[])
    if not isinstance(photos,list) or len(photos)>10:
        raise ValueError('Invalid photo list')
    ids=set()
    for p in photos:
        if not isinstance(p,dict) or set(p)!={'src','caption','alt','n'} or type(p['n']) is not int or not 1<=p['n']<=99 or p['n'] in ids:
            raise ValueError('Invalid photo')
        ids.add(p['n'])
        if any(not isinstance(p[k],str) or len(p[k])>limit for k,limit in [('caption',400),('alt',300),('src',640000)]):
            raise ValueError('Oversized photo or caption')
        prefix='data:image/jpeg;base64,'
        if not p['src'].startswith(prefix):raise ValueError('Expected embedded JPEG')
        image=base64.b64decode(p['src'][len(prefix):],validate=True)
        if not image.startswith(b'\xff\xd8\xff') or not image.endswith(b'\xff\xd9'):raise ValueError('Invalid JPEG')
    lines=e['body'].splitlines()
    markers=[int(m[1]) for line in lines if (m:=re.fullmatch(r'\[\[Photo ([1-9][0-9]?)\]\]',line.strip()))]
    if sorted(ids)!=sorted(markers) or len(markers)==len([l for l in lines if l.strip()]):
        raise ValueError('Each photo needs one marker and the essay needs text')

def entries():
    for file in sorted((ROOT / 'essays').glob('*.json')):
        e = json.loads(file.read_text('utf-8'))
        if not isinstance(e, dict) or set(e)-{'photos'} != {'title','game','body','publishedAt','format','id'}:
            raise ValueError('Invalid essay fields in '+file.name)
        if not all(isinstance(v,str) for k,v in e.items() if k!='photos') or e['format'] != 'markup1':
            raise ValueError('Expected plain formatted text in '+file.name)
        if not re.fullmatch(r'[a-z0-9][a-z0-9-]{1,118}',file.stem) or file.stem != e['id']:
            raise ValueError('Use the exported filename for '+file.name)
        if not e['title'].strip() or not e['body'].strip() or len(e['body'])>60000 or len(e['title'])>160 or len(e['game'])>120:
            raise ValueError('Missing or oversized essay in '+file.name)
        datetime.datetime.strptime(e['publishedAt'],'%Y-%m-%dT%H:%M:%S.%fZ')
        validate_photos(e)
        yield e

def assemble(s,preview=False):
    for mark in ['const readerEdition=true;', 'noindex, nofollow, noarchive, nosnippet, noimageindex', '<title>Uncalculated Risks', 'function storyHTML()', 'function essayHTML()', '<script type="application/json" id="essay-backup"', '<script type="application/json" id="pack"']:
        if s.count(mark)!=1: raise ValueError('Check reader format before building: '+mark)
    if any(mark in s for mark in ['id="sealed"', 'reader-key', 'id="journal-data"']): raise ValueError('Wrong input')
    posts=sorted(entries(),key=lambda e:e['publishedAt'],reverse=True)
    bundle=json.dumps(posts,ensure_ascii=True).replace('<',r'\u003c')
    style=(ROOT/'journal.css').read_text('utf-8')
    js=(ROOT/'photos.js').read_text('utf-8')+'\n'+(ROOT/'journal.js').read_text('utf-8')
    photo=base64.b64encode((ROOT/'patrick-and-dad.webp').read_bytes()).decode()
    s=s.replace('</head>','<style>\n'+style+'\n</style></head>',1)
    s=s.replace('<header>',f'<script type="application/json" id="journal-data">{bundle}</script>\n<template id="portrait"><img alt="Patrick and his dad smiling together" width="1536" height="1152" src="data:image/webp;base64,{photo}"></template>\n<header>',1)
    s=s.replace('Uncalculated Risks, weekly briefing','Uncalculated Risks, home').replace('href="#" onclick="event.preventDefault();go(0)"','href="#home"').replace('href="#" aria-label="Uncalculated Risks, home" onclick="event.preventDefault();go(0)"','href="#home" aria-label="Uncalculated Risks, home"')
    s=s.replace('Uncalculated Risks · Reader edition','Patrick’s tabletop gaming journal')
    s=s.replace('</nav>\n</header>','</nav>\n<div id="subnav" role="navigation" aria-label="In this section"></div></header>',1)
    if 'id="subnav"' not in s: raise ValueError('Missing navigation')
    # Retain the original data, readers and analysis views. Replace legacy routing.
    s=s[:s.index('function go(i,section=0,query={}){')]+s[s.index("window.addEventListener('beforeunload'"):]
    s=s[:s.index('function visitSection(){')]+ 'const journalPreview='+json.dumps(preview)+';\n'+js+'\n</script></body></html>\n'
    s=s[:s.index('function setView(key){')]+s[s.index('function openAnalysis(i,query='):]
    if __package__:
        from .reading import render
    else:
        from reading import render
    s=render(s,js,posts)
    s=s.replace('<head>','<head><meta name="color-scheme" content="only light"><meta name="supported-color-schemes" content="light">',1)
    # The reading view must still have explicit ink in viewers that strip <style>.
    def paint(m):
        tag,attrs=m.groups('')
        ink='#11243c'
        surface=''
        if tag=='main':
            surface='background-color:#faf7ed!important;color-scheme:only light;'
        if 'class="j-button"' in attrs:
            surface='background-color:#11243c!important;'
            ink='#ffffff'
        elif tag=='a':
            ink='#00665e'
        elif tag=='small' or tag=='figcaption':
            ink='#405260'
        if 'style=' in attrs:return m[0]
        return '<'+tag+attrs+' style="'+surface+'color:'+ink+'!important;-webkit-text-fill-color:'+ink+'!important">'
    before,tail=s.split('<main id="content"',1)
    middle,after=tail.split('<div id=msg',1)
    middle=re.sub(r'<(main|h[1-6]|p|blockquote|li|figcaption|small|a|b|strong|em|i|time)(\s[^<>]*?)?>',paint,'<main id="content"'+middle)
    return before+middle+'<div id=msg'+after

if __name__=='__main__':
    file=Path(sys.argv[1])
    target=Path(sys.argv[2]) if len(sys.argv)>2 else file
    target.write_text(assemble(file.read_text('utf-8'),'--preview' in sys.argv),'utf-8')
