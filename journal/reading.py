"""Render the journal for file viewers that do not run JavaScript.
Never execute the archive's scripts during the build."""
import re, json, html, datetime, unicodedata, collections
from html import escape as esc
from html.parser import HTMLParser

def text(s):
    return ' '.join(html.unescape(re.sub('<[^>]*>', ' ',s)).split())

def slug(s):
    s=unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode().replace("'","")
    return re.sub('[^a-z0-9]+','-',s).strip('-')[:76]

def items(s,posts):
    for e in posts:
        parts=[]
        photos={f"[[Photo {p['n']}]]":p for p in e.get('photos',[])}
        for line in e['body'].splitlines():
            if not line.strip():continue
            if line.strip() in photos:
                p=photos[line.strip()]
                caption='<figcaption>'+esc(p['caption'])+'</figcaption>' if p['caption'] else ''
                parts.append('<figure class="j-figure"><img loading="lazy" src="'+esc(p['src'])+'" alt="'+esc(p['alt'] or p['caption'])+'">'+caption+'</figure>')
                continue
            tag='h3' if line.startswith('## ') else 'blockquote' if line.startswith('> ') else 'p'
            content=esc(line[3:] if tag=='h3' else line[2:] if tag=='blockquote' else line)
            content=re.sub(r'\*\*([^*]+)\*\*',r'<strong>\1</strong>',content)
            content=re.sub(r'\*([^*]+)\*',r'<em>\1</em>',content)
            parts.append(f'<{tag}>{content}</{tag}>')
        yield ('essays/'+e['id'],e['title'],e['game'] or 'From the desk','Patrick',e['publishedAt'][:10],''.join(parts))
    raw=s.split('function storyHTML(){return ',1)[1]
    stories=json.JSONDecoder().raw_decode(raw)[0]
    essays=raw.split('function essayHTML(){return ',1)[1].split('`',2)[1]
    when=text(re.search(r'<time[^>]*>(.*?)</time>',stories)[1])
    for category,section in [('stories',stories),('essays',essays)]:
        for idx,body in enumerate(re.findall(r'<article[^>]*>(.*?)</article>',section,re.S)):
            m=re.search(r'<h2>(.*?)</h2>',body)
            title=text(m[1])
            if category=='stories':
                topic=text(body[:m.start()]);by='Patrick';date=when
            else:
                topic=['Into the Woods','1830','Space Weirdos','Roleplaying','Family games'][idx];by='Horus';date='December 2026'
            yield (category+'/'+slug(title),title,topic,by,date,body[m.end():].strip())
    notes=re.findall(r'<details[^>]*>(.*?)</details>',essays,re.S)
    if notes:yield ('essays/how-i-read-the-numbers','How I read the numbers','Analysis','Horus','December 2026',''.join(n.replace('summary>','h3>') for n in notes))

def record_data(s):
    source=json.loads(s.split('id="pack">',1)[1].split('</script>',1)[0])['src'][2]
    raw=json.loads(source.split('id="pl-data">',1)[1].split('</script>',1)[0])
    games=json.JSONDecoder().raw_decode(re.split(r'const\s+DATA\s*=\s*',source,1)[1])[0]
    owned=[g for g in games if g['sg']=='Owned']
    plays=sorted(raw['p'],key=lambda p:p[0],reverse=True)
    end=datetime.date.fromisoformat(plays[0][0]); start=end-datetime.timedelta(6)
    week=[(p[0],raw['g'][p[1]],raw['w'][p[2]] if p[2]>=0 else '—',any(not v[0] and v[2] for v in p[6])) for p in plays if p[0]>=str(start)]
    board=source.split('data-name="online-live"',1)[1].split('<tbody>',1)[1].split('</tbody>',1)[0]
    tables=[(html.unescape(m[1]),text(m[2])) for m in re.finditer(r'<tr[^>]*>\s*<td[^>]*data-v="([^"]*)".*?</td>\s*<td[^>]*>(.*?)</td>',board,re.S)]
    return week,owned,plays,tables,start,end

def render(s,js,posts):
    articles=list(items(s,posts));week,owned,plays,tables,start,end=record_data(s)
    def link(key,title,cls='j-more'):
        return f'<a class="{cls}" href="#{esc(key)}">{esc(title)}</a>'
    def rows(data):
        return '<div class="static-list">'+''.join(f'<div><span>{esc(str(x))}</span><span>{esc(str(y))}</span></div>' for x,y in data)+'</div>'
    def chapter(key,title,body):
        return f'<section class="static-chapter" id="{esc(key)}"><span class="k">Uncalculated Risks &nbsp; ✦ &nbsp; Reading edition</span><h2>{esc(title)}</h2>{body}'+link('home','↑ Back to top')+'</section>'
    photo=s.split('<template id="portrait">',1)[1].split('</template>',1)[0]
    welcome=js.split(' <div class="j-welcome">',1)[1].split(' <div class="j-lead">',1)[0].replace('${portrait()}',photo)
    about=js.split('function aboutPage(){',1)[1].split('`',2)[1].replace('${portrait()}',photo)
    lead=next(a for a in articles if a[0].startswith('stories/'))
    dates=start.strftime('%b %-d')+' – '+end.strftime('%b %-d, %Y')
    stats=[(len(week),'Play'),(len(set(w[1] for w in week)),'Game'),(sum(w[3] for w in week),'Win')]
    figures=''.join(f'<div><strong>{n}</strong>{name}{"s" if n!=1 else ""}</div>' for n,name in stats)
    units=collections.Counter(x[0] for x in tables)
    allplays=sum(p[4] or 1 for p in plays)
    annual=sum(p[0].startswith(str(end.year)) for p in plays)
    out=f'''<div class="j-front"><div class="j-welcome">{welcome}
    <div class="j-lead"><section><span class="k">Latest story <span class="fleck">✦</span> {esc(lead[2])}</span>
    <h2>{link(lead[0],lead[1],'')}</h2><p class="j-deck">{esc(text(lead[-1].split('</p>')[0]))}</p>
    <div class="j-actions">{link(lead[0],'Read the story →','j-button')}<small>{esc(lead[3])} · {esc(lead[4])}</small></div></section>
    <aside><span class="k">Weekly briefing</span><h2>{dates}</h2><div class="j-figures">{figures}</div>{link('briefing','Full briefing →')}</aside></div>
    <div class="j-columns"><section><div class="j-line"><h2>From the journal</h2>{link('dispatches','All dispatches →')}</div>'''
    for kind in ['stories','essays']:
        a=next(row for row in articles if row!=lead and row[0].startswith(kind+'/'))
        out+='<div class="j-row"><div><span class="k">'+esc(a[2])+'</span><h2>'+link(a[0],a[1],'')+'</h2><p>'+esc(text(a[-1].split('</p>')[0])[:230])+'</p></div></div>'
    out+='</section><aside><div class="j-line"><h2>On the table</h2></div><div class="j-census"><span class="k">'+str(len(tables))+' open online games</span>'+rows(units.most_common(3))+'</div>'+link('campaigns','Visit the War Room →')+'</aside></div>'
    out+='<div class="j-ledger">'+link('timeline',f'{allplays:,} recorded plays')+link('timeline',f'{annual} finishes in {end.year}')+link('collection',f'{len(owned)} games owned')+'</div></div>'
    out+='<section id="about" class="static-chapter">'+about+link('home','↑ Back to top')+'</section>'
    out+='<section class="static-chapter" id="dispatches"><span class="k">The journal</span><h2>Dispatches</h2>'
    for group in ['stories','essays']:
        out+='<h3 id="'+group+'">'+group.capitalize()+'</h3>'
        for path,title,topic,by,stamp,body in articles:
            if path.startswith(group+'/'):
                out+='<div class="static-toc">'+link(path,title)+'<small>'+esc(topic+' · '+by)+'</small></div>'
    out+='<p class="dim">This reading view includes all the articles. Open the HTML file in a browser with JavaScript enabled for the writing desk and interactive records.</p></section>'
    for path,title,topic,by,stamp,body in articles:
        out+=f'<section class="static-chapter j-reading" id="{esc(path)}"><span class="k">{esc(topic)}</span><h2>{esc(title)}</h2><p class="dim">{esc(by+" · "+stamp)}</p><div class="j-text">{body}</div>'+link('dispatches','← All dispatches')+'</section>'
    out+=chapter('briefing','Weekly briefing',f'<p>{dates}</p>'+rows((game,datetime.date.fromisoformat(d).strftime('%b %-d')+' · '+site) for d,game,site,win in week))
    out+=chapter('campaigns','War Room',f'<p>{len(tables)} open games at the last update.</p>'+rows(units.most_common()))
    out+=chapter('collection','Collection',f'<p>{len(owned)} games on the shelf, grouped by period and theme.</p>'+rows(collections.Counter(g['e'] or 'Unclassified' for g in owned).most_common()))
    out+=chapter('timeline','Records',f'<p id="plays">{len(plays):,} log entries covering {allplays:,} plays.</p><h3>Logged finishes by year</h3>'+rows(sorted(collections.Counter(p[0][:4] for p in plays).items(),reverse=True)))
    nav=''.join(link(key,title,'') for key,title in [('home','Home'),('dispatches','Dispatches'),('campaigns','War Room'),('collection','Collection'),('timeline','Records'),('about','About')])
    return s.replace('<header>','<header id="home">',1).replace('aria-label="Sections"></nav>','aria-label="Sections">'+nav+'</nav>',1).replace('<div id=preview></div>','<div id="preview">'+out+'</div>',1)
