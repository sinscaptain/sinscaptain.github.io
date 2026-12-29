// The old hash addresses remain valid alongside shareable journal pages.
const statsRoutes=['season','plays','hours','taste','returns','statistics'];
const oldRoutes=['briefing','campaigns','opponents','timeline','collection',null,'stories','reports',null,'season','quartermaster'];
const sections=[
  ['Home',[['home','Home']]],
  ['Dispatches',[['dispatches','All dispatches'],['stories','Stories'],['essays','Essays'],['briefing','Weekly briefing']]],
  ['War Room',[['campaigns','Campaigns'],['opponents','Opponents']]],
  ['Collection',[['collection','Game library'],['quartermaster','Quartermaster']]],
  ['Records',[['timeline','Timeline'],['season','Analysis'],['reports','Reports']]],
  ['About',[['about','About Patrick']]]
];
const phrase=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,76);
const shorten=(s,n=200)=>s.length>n?s.slice(0,n).replace(/\s+\S*$/,'')+'…':s;
function collectPosts(){
 const node=document.createElement('div');node.innerHTML=storyHTML();
 const all=[], ids=new Set();
 function add(item){
  if(ids.has(item.route))return;
  ids.add(item.route);
  const tmp=document.createElement('div');tmp.innerHTML=item.html;
  item.excerpt=shorten(plain(tmp.querySelector('p')||tmp));
  const standfirst={
   'stories/i-distinctly-remember-taking-antwerp':'I took Antwerp for England on Turn 2. It’s Turn 5, and I’ve just sent Brandon back to take Antwerp for England.',
   'essays/the-road-to-duncan-field':'Nineteen evenings, three and a half years, and one Confederate brigade that ran out of steam just short of Duncan Field.',
   'essays/how-i-read-the-numbers':'How much do the games we play tell us about what we like? A look at access, repeat plays, and the trouble with counting hours.'
  };
  item.excerpt=standfirst[item.route]||item.excerpt;
  item.minutes=Math.max(1,Math.ceil(plain(tmp).split(/\s+/).length/220));
  item.kind=item.route.startsWith('stories/')?'Story':'Essay';
  all.push(item);
 }
 for(const entry of [...JSON.parse($('journal-data').textContent),...publishedEssays]){
  if(!/^[a-z0-9-]+$/i.test(entry.id))continue;
  add({route:'essays/'+entry.id,title:entry.title,by:'Patrick',date:essayDate(entry.publishedAt),sort:entry.publishedAt,topic:entry.game||'From the desk',html:'<div class="essay-body">'+withPhotos(entry)+'</div>'});
 }
 const games=['Into the Woods','1830','Space Weirdos','Roleplaying','Family games'];
 let j=0;
 for(const a of node.querySelectorAll('article')){
  const dispatch=a.closest('.dispatch'), stamp=dispatch?.querySelector('time');
  const title=plain(a.querySelector('h2')), topic=dispatch?plain(a.querySelector('.k')):games[j++]||'From the archives';
  a.querySelector('h2')?.remove();a.querySelector('.k')?.remove();
  const id=phrase(title);
  add({route:(dispatch?'stories/':'essays/')+id,title,by:dispatch?'Patrick':'Horus',date:plain(stamp)||'December 2026',sort:stamp?.dateTime||'2026-12',topic,html:a.innerHTML});
 }
 const notes=Array.from(node.querySelectorAll('details'));
 if(notes.length)add({route:'essays/how-i-read-the-numbers',title:'How I read the numbers',by:'Horus',date:'December 2026',sort:'2026-12',topic:'Analysis',html:notes.map(n=>{n.querySelector('summary').outerHTML='<h3>'+safe(plain(n.querySelector('summary')))+'</h3>';return n.innerHTML}).join('')});
 return all.sort((a,b)=>b.sort.localeCompare(a.sort));
}
const writing=collectPosts();
const ornament='<span class="fleck" aria-hidden="true">✦</span>';
const byline=p=>safe(p.by)+' &nbsp;·&nbsp; '+safe(p.date)+' &nbsp;·&nbsp; '+p.minutes+' min read';
const headLink=p=>'<a href="#'+p.route+'">'+safe(p.title)+'</a>';
function masthead(key){
 const current=statsRoutes.includes(key)?'season':key==='write'?'essays':key.split('/')[0];
 const selected=sections.find(([,links])=>links.some(([id])=>id===current))||sections[0];
 const link=([id,title],on)=>'<a href="#'+id+'"'+(on?' aria-current="page"':'')+'>'+title+'</a>';
 $('nav').innerHTML=sections.map(s=>link([s[1][0][0],s[0]],s===selected)).join('');
 $('subnav').innerHTML=selected[1].length===1?'':selected[1].map(l=>link(l,l[0]===current)).join('');
 document.body.classList.toggle('inside',key!=='home');
}
function entryRow(p){
 return '<div class="j-row"><div><span class="k">'+safe(p.topic)+'</span><h2>'+headLink(p)+'</h2><p>'+safe(p.excerpt)+'</p></div><div class="j-by">'+p.kind+' by '+safe(p.by)+'<span class="j-dot"> · </span><span>'+safe(p.date)+'</span>'+'</div></div>';
}
const portrait=()=>$('portrait').innerHTML;
function frontPage(){
 const {week,end,year,annual,plays,live,owned}=data;
 const lead=writing.find(p=>p.kind==='Story')||writing[0],weekStart=shift(end,-6),freq=rank(live.map(x=>x.g)).slice(0,3);
 const range=date(weekStart).replace(', '+end.slice(0,4),'')+' – '+date(end);
 const second=writing.find(p=>p.kind==='Essay'&&p!==lead);
 const other=writing.find(p=>p.kind==='Story'&&p!==lead);
 root.innerHTML=`
 <div class="j-front">
 <div class="j-welcome">
 <div><span class="k">A note from Patrick</span>
 <h1>Pull up a chair.</h1><p>I’m Patrick. Mom taught me Gin Rummy. I was playing miniature wargames before I could drive.</p>
 <p>When COVID hit, I picked up a new hobby. Somewhere along the way, I got into a Civil War game that took three and a half years to finish. We had two kids before it was over.</p>
 <p>I lost.</p>
 <p>I keep a fairly ridiculous spreadsheet of the games I play. This is where I put the good stuff that doesn’t fit.</p>
 <a class="j-more" href="#about">More about me →</a></div>
 <a class="j-photo" href="#about" aria-label="About Patrick and the photo with Dad">${portrait()}</a></div>
 <div class="j-lead">
  <section>
   <span class="k">Latest ${lead.kind.toLowerCase()} ${ornament} ${safe(lead.topic)}</span>
   <h2>${headLink(lead)}</h2>
   <p class="j-deck">${safe(lead.excerpt)}</p>
   <div class="j-actions"><a class="j-button" href="#${lead.route}">Read the ${lead.kind.toLowerCase()} <span aria-hidden="true">→</span></a><small>${byline(lead)}</small></div>
  </section>
  <aside>
   <span class="k">Weekly briefing</span><h2>${range}</h2>
   <div class="j-figures">${[[week.length,'Plays'],[uniq(week.map(p=>p.g)).length,'Games'],[count(week,x=>x.win),'Wins']].map(([n,l])=>'<div><strong>'+n+'</strong>'+(n===1?l.slice(0,-1):l)+'</div>').join('')}</div>
   <p>${safe(rank(week.map(x=>x.g)).slice(0,3).map(([g,n])=>g+(n>1?' × '+n:'')).join(' · '))}</p>
   <a class="j-more" href="#briefing">Full briefing →</a>
  </aside>
 </div>
 <div class="j-columns">
  <section><div class="j-line"><h2>From the journal</h2><a class="j-more" href="#dispatches">All dispatches →</a></div>
  ${[other,second].filter(Boolean).map(entryRow).join('')}</section>
  <aside><div class="j-line"><h2>On the table</h2></div>
   <div class="j-census"><span class="k">${live.length} open online games</span>
   ${freq.map(([g,n])=>'<p><span>'+safe(g)+'</span><strong>'+n+'</strong></p>').join('')}</div>
   <a class="j-more" href="#campaigns">Visit the War Room →</a>
  </aside>
 </div>
 <div class="j-ledger">${[[num(sum(plays.map(p=>p.qty))),'recorded plays','plays'],[num(annual.length),'finishes in '+year,'season'],[num(owned.length),'games owned','collection']].map(([n,l,k])=>'<a href="#'+k+'"><b>'+n+'</b> '+l+'</a>').join('')}</div></div>`;
}
function aboutPage(){
 root.innerHTML=`<div class="j-about"><section><span class="k">About the author</span><h1>Hi, I’m Patrick.</h1>
 <p class="j-deck">I’m an industrial engineer, a husband, a dad, and the guy who will happily explain why Shaver’s brigade never made it to Duncan Field.</p>
 <div class="j-text">
 <p>I’ll take a good two-handed game of cribbage just about any day of the week. I like to imagine a couple of guys in a Sumerian tavern playing the Royal Game of Ur, having pretty much the same conversation my friends and I have over a game of backgammon. I suspect their beer was chunkier.</p>
 <p>In college I ran a Blood Bowl league for four years. These days you’re as likely to find me moving cardboard cavalry around a hex map as trying to convince five other people that England has perfectly reasonable intentions in the Low Countries.</p>
 <h2>Why keep a log?</h2>
 <p>I played one scenario of <i>Into the Woods</i> over nineteen evenings in three and a half years. We had two kids in the time it took me to lose that game.</p>
 <p>That’s one line in a spreadsheet. I wanted somewhere to put the other eighteen evenings.</p>
 <p><a href="#essays/the-road-to-duncan-field">Read about Duncan Field →</a></p></div></section>
 <aside><figure>${portrait()}<figcaption>Dad and I share more than just a love of gaming - here’s us headed to a RUSH concert in 2026</figcaption></figure>
 <div class="j-note"><span class="k">About the numbers</span><p>The log counts a campaign when we finish it. A game of cribbage and a three-year war can each get one line. I use aliases for the people across the table.</p><a class="j-more" href="#plays">Explore the play log →</a></div></aside></div>`;
}
function directory(key){
 const essays=key==='essays',all=key==='dispatches';
 const items=writing.filter(p=>all||p.route.startsWith(key+'/'));
 root.innerHTML=`<div class="j-directory">
 <span class="k">Uncalculated Risks ${ornament} The journal</span>
 <div class="j-line"><h1>${all?'Dispatches':essays?'Essays':'Stories'}</h1><span class="j-count">${items.length} ${items.length===1?'piece':'pieces'}</span></div>
 <p class="j-deck">${all?'Stories from the table and a longer look at the games we keep coming back to.':essays?'What a play count leaves out. The December 2026 series is Horus’s take on my games and the stories I’ve told.':'Field reports from my side of the table.'}</p>
 ${essays?authorLink():''}
 <div class="j-index">${items.map(entryRow).join('')}</div></div>`;
}
function articlePage(p){
 if(!p){root.innerHTML='<h1>Article not found</h1><p><a href="#dispatches">Browse the journal →</a></p>';return}
 const group=p.route.split('/')[0],list=writing.filter(x=>x.kind===p.kind),next=list[(list.indexOf(p)+1)%list.length];
 root.innerHTML=`<div class="j-reading"><a class="j-more" href="#${group}">← All ${group}</a>
 <div class="j-heading"><span class="k">${p.kind} ${ornament} ${safe(p.topic)}</span>
 <h1>${safe(p.title)}</h1><div class="j-line"><span>${byline(p)}</span><button class="j-copy" id="copy-link">Copy link</button></div></div>
 <div id="copy-status" role="status"></div><div class="j-text">${p.html}</div>
 <div class="j-ending">${ornament}</div>${next!==p?'<div class="j-next"><span class="k">Next '+p.kind.toLowerCase()+'</span><h2>'+headLink(next)+' →</h2></div>':''}</div>`;
 $('copy-link').onclick=async()=>{
  const url=(journalPreview||location.protocol==='file:'?'https://patrick.oleary.one/games/':location.origin+location.pathname)+'#'+p.route;
  const status=$('copy-status');status.textContent='';
  try{await navigator.clipboard.writeText(url);status.textContent=journalPreview?'Copied the future address. It will work after publication.':'Link copied.'}
  catch{status.innerHTML=(journalPreview?'Address after publication':'Select and copy')+'<input aria-label="Article link" readonly>';const box=status.lastChild;box.value=url;box.select()}
 };
}

// A draft never leaves this browser through a network request. Only a GitHub
// maintainer can commit an exported essay to the publication branch.
const deskKey=journalPreview?'ur-preview-desk-v1':'ur-writing-desk-v1';
function authorLink(){
 let show=journalPreview;
 try{show=show||localStorage.getItem('ur-desk-shortcut')==='yes'}catch{}
 return show?'<a class="j-button" href="#write">Writing desk →</a>':'';
}
async function desk(){
 const marker=document.createElement('p');marker.textContent='Opening your writing desk…';root.replaceChildren(marker);
 let drafts=[],available=true,db,revision=0,busy=false;
 try{drafts=JSON.parse(localStorage.getItem(deskKey)||'[]');localStorage.setItem('ur-desk-shortcut','yes')}catch{available=false}
 try{
  const store=await openDesk(),saved=await readDesk(store);
  db=store;available=true;
  drafts=[...saved.sort((a,b)=>b.edited-a.edited),...drafts.filter(d=>!saved.some(x=>x.id===d.id))];
 }catch{}
 if(!marker.isConnected)return;
 for(const d of drafts){delete d.edited;d.photos??=[]}
 root.innerHTML=`<div class="j-desk"><span class="k">Essays ${ornament} Patrick’s notebook</span><h1>Writing desk</h1>
 <p>Drafts stay in this browser. Export a draft to take the text and photos with you. Finishing an essay prepares a file for publication.</p>
 <div class="tools"><select aria-label="Saved drafts" id="j-drafts"></select><button id="j-new">New essay</button><button id="j-load">Import draft</button><input type="file" hidden accept=".json,application/json" id="j-file"></div>
 <form id="essay-form" class="essay-editor">
 <label>Title<input id="essay-title" maxlength="160" placeholder="Give your essay a title" required></label>
 <label>Game or subject <small>(optional)</small><input id="essay-game" maxlength="120" placeholder="Here I Stand · England"></label>
 <div class="essay-tools" role="group" aria-label="Formatting"><button type="button" data-kind="bold"><b>Bold</b></button><button type="button" data-kind="italic"><i>Italic</i></button><button type="button" data-kind="h3">Heading</button><button type="button" data-kind="quote">Quote</button>
 <button type="button" id="j-add"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="3" width="20" height="18" rx="2"/><circle cx="8" cy="9" r="2"/><path d="M2 18l6-5 3 3 5-6 6 7"/></svg>Add photos</button>
 <input id="j-pick" hidden type="file" accept="image/*" multiple></div>
 <small id="j-tip">Put the cursor where you want a photo, then choose Add photos. Up to 10 per essay.</small>
 <textarea aria-label="Essay text" id="essay-body" maxlength="60000" rows="10" placeholder="What happened at the table?" required></textarea>
 <div class="j-line"><small id="j-saved" role="status"></small><small id="j-count"></small></div>
 <div id="j-images"></div>
 <p id="essay-error" role="alert"></p>
 <div class="tools"><button type="button" id="j-proof" class="primary">Preview</button><button type="button" id="j-save">Export draft</button>
 <button type="submit">Finish essay</button></div>
 </form>
 <div id="j-out" hidden></div><div id="j-preview" hidden></div></div>`;
 let current;
 const form=$('essay-form'),body=$('essay-body'),selector=$('j-drafts'),out=$('j-out'),proof=$('j-preview');
 function updateList(){
  selector.replaceChildren(...drafts.map(d=>new Option(d.title||'Untitled draft',d.id)));
  selector.value=current.id;
 }
 function show(d){
  current=d;out.hidden=true;proof.hidden=true;$('j-proof').textContent='Preview';
  for(const k of ['title','game','body'])$('essay-'+k).value=d[k];
  revision++;updateList();photoCards();paint();$('essay-error').textContent='';
  $('j-saved').textContent=available?'Local draft':'Storage unavailable. Export a copy before leaving.';
 }
 function blank(){
  const d={title:'',body:'',game:'',photos:[],id:'draft-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6),format:'markup1'};
  drafts.unshift(d);show(d)
 }
 function paint(){
  const n=withoutPhotos(body.value).trim().split(/\s+/).filter(Boolean).length;
  $('j-count').textContent=n+(n===1?' word · ':' words · ')+Math.max(1,Math.ceil(n/220))+' min read';
  if(!proof.hidden)proof.innerHTML='<div class="j-reading"><span class="k">Preview · Patrick</span><h1>'+safe(current.title||'Untitled')+'</h1><p>'+safe(current.game)+'</p><div class="j-text"><div class="essay-body">'+withPhotos(current)+'</div></div></div>';
 }
 function saveLocal(){
  const ticket=++revision;
  for(const k of ['title','game','body'])current[k]=$('essay-'+k).value;
  out.hidden=true;paint();$('essay-error').textContent='';
  selector.selectedOptions[0].textContent=current.title||'Untitled draft';
  if(db){
   $('j-saved').textContent='Saving…';
   const done=()=>ticket===revision&&form.isConnected;
   writeDesk(db,current).then(()=>{
    if(done()){$('j-saved').textContent='Saved in this browser';essayAtRisk=false}
   }).catch(()=>{
    if(done()){essayAtRisk=true;$('j-saved').textContent='Couldn’t save. Export a copy before leaving.'}
   });
   return;
  }
  try{
   if(!available)throw Error();
   const disk=JSON.parse(localStorage.getItem(deskKey)||'[]');
   const other=disk.filter(d=>d.id!==current.id);
   localStorage.setItem(deskKey,JSON.stringify([current,...other]));
   $('j-saved').textContent='Saved in this browser';essayAtRisk=false
  }catch{essayAtRisk=true;$('j-saved').textContent='Couldn’t save. Export a copy before leaving.'}
 }
 const picker=$('j-pick'),tray=$('j-images'),tip=$('j-tip'),hint=tip.textContent;
 function lock(state,msg){
  busy=state;
  form.closest('.j-desk').querySelectorAll('button,input,select,textarea').forEach(el=>el.disabled=state);
  tip.textContent=msg||hint;
  if(!state)$('j-add').disabled=current.photos.length>=photoLimit;
 }
 function place(nums,move=false){
  let pos=body.selectionEnd,txt=body.value;
  if(move){
   const t=token(nums[0]);
   pos=txt.slice(0,pos).replaceAll(t,'').length;
   txt=txt.replaceAll(t,'');
  }
  const before=txt.slice(0,pos),after=txt.slice(pos);
  const inserted=(before&&!before.endsWith('\n')?'\n':'')+nums.map(token).join('\n')+'\n';
  if(txt.length+inserted.length>body.maxLength){$('essay-error').textContent='Make some room in the essay for the photo marker.';return false}
  body.value=before+inserted+after;body.setSelectionRange(pos+inserted.length,pos+inserted.length);
  return true;
 }
 function photoCards(){
  tray.replaceChildren();
  $('j-add').disabled=current.photos.length>=photoLimit;
  if(!current.photos.length)return;
  const help=document.createElement('small');
  help.textContent='Each photo appears on its numbered line. To move it, tap a spot in the text and choose Move here.';
  tray.append(help);
  for(const p of current.photos){
   const card=document.createElement('div');card.className='j-attachment';
   card.innerHTML='<img alt=""><div><div class="j-line"><strong>Photo '+p.n+'</strong><button type="button">Move here</button><button type="button">Remove</button></div>'+
    '<label>Caption<input maxlength="400" placeholder="What was happening?"></label>'+
    '<label>Alt text<input maxlength="300" placeholder="Describe the photo for screen readers"></label></div>';
   card.querySelector('img').src=p.src;
   card.querySelectorAll('input').forEach((input,i)=>{
    const field=i?'alt':'caption';input.value=p[field];input.oninput=()=>p[field]=input.value;
    input.setAttribute('aria-label',(i?'Alt text':'Caption')+' for photo '+p.n);
   });
   const [move,remove]=card.querySelectorAll('button');
   move.onclick=()=>{if(place([p.n],true)){saveLocal();body.focus()}};
   remove.onclick=()=>{
    if(!confirm('Remove photo '+p.n+' and its caption from this draft?'))return;
    body.value=body.value.replaceAll(token(p.n),'');
    current.photos=current.photos.filter(x=>x!==p);photoCards();saveLocal();
   };
   tray.append(card);
  }
 }
 $('j-add').onclick=()=>picker.click();
 picker.onchange=async()=>{
  const files=Array.from(picker.files);picker.value='';
  if(!files.length||busy)return;
  if(current.photos.length+files.length>photoLimit){$('essay-error').textContent='This essay has room for '+(photoLimit-current.photos.length)+' more photos.';return}
  const add=[];let n=1;
  out.hidden=true;
  try{
   for(const file of files){
    lock(true,'Preparing photo '+(add.length+1)+' of '+files.length+'…');
    while(current.photos.some(p=>p.n===n))n++;
    add.push(await preparePhoto(file,n++));
    if(!form.isConnected)return;
   }
   if(!place(add.map(p=>p.n)))return;
   current.photos.push(...add);photoCards();saveLocal();
   tray.scrollIntoView({block:'nearest'});
  }catch{if(form.isConnected)$('essay-error').textContent='No photos added. Try a JPEG, PNG or WebP image under 32 MB.'}
  finally{if(form.isConnected)lock(false)}
 };

 function exportFile(item){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(item,null,2)],{type:'application/json'}));
  a.download=item.id+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 function safeSwitch(){return !essayAtRisk||confirm('This browser could not save your changes. Leave this draft?')}
 selector.onchange=()=>{if(safeSwitch()){essayAtRisk=false;show(drafts.find(d=>d.id===selector.value))}else selector.value=current.id};
 $('j-new').onclick=()=>{if(safeSwitch()){essayAtRisk=false;blank();$('essay-title').focus()}};
 $('j-load').onclick=()=>$('j-file').click();
 $('j-file').onchange=async ev=>{
  try{
   const f=ev.target.files[0];if(!f||!safeSwitch())return;
   lock(true,'Opening draft…');if(f.size>7400000)throw Error();
   const e=JSON.parse(await f.text());
   if(!['title','body','game'].every(k=>typeof e[k]==='string')||e.body.length>60000||e.title.length>160||e.game.length>120)throw Error();
   const photos=await importPhotos(e.photos);
   if(!form.isConnected)return;
   essayAtRisk=false;blank();current.photos=photos;photoCards();
   for(const k of ['title','body','game'])$('essay-'+k).value=e[k];saveLocal()
  }catch{if(form.isConnected)$('essay-error').textContent='Choose a valid JSON draft exported by this desk.'}finally{ev.target.value='';if(form.isConnected)lock(false)}
 };
 form.oninput=e=>{if(e.target!==$('j-pick'))saveLocal()};
 form.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>formatEssay(body,b.dataset.kind));
 $('j-save').onclick=()=>exportFile(current);
 $('j-proof').onclick=()=>{proof.hidden=!proof.hidden;$('j-proof').textContent=proof.hidden?'Preview':'Hide preview';paint();if(!proof.hidden)proof.scrollIntoView()};
 form.onsubmit=ev=>{
  ev.preventDefault();if(busy)return;
  const issue=photoIssue(current);
  if(issue){$('essay-error').textContent=issue;return}
  if(!current.title.trim()||!withoutPhotos(current.body).trim()){$('essay-error').textContent='Add a title and essay text.';return}
  const id=(phrase(current.title)||'essay')+'-'+current.id.slice(6);
  const final={...current,id,publishedAt:new Date().toISOString()};
  const illustrated=!!final.photos.length;
  if(!illustrated)delete final.photos;
  if(writing.some(p=>p.route==='essays/'+id)){$('essay-error').textContent='That essay is already published. Start a new draft for a different piece.';return}
  out.hidden=false;
  out.innerHTML='<div class="j-note"><span class="k">Publication check</span><h2>'+safe(final.title)+'</h2>'+
    (illustrated?'<p>The finished file includes your text, photos and captions. Download it and attach it in chat for review. Nothing is published automatically.</p>':journalPreview?'<p>Copy the essay into chat or attach the downloaded file. Tell Horus when you want to publish it. This preview cannot post to the live site.</p>':'<p>Download the finished essay and send it to Horus with “publish this.” To publish it yourself, upload <strong>'+id+'.json</strong> in the essays folder. Review the file and commit to main to publish it publicly. Your local draft will stay here.</p>')+
    '<div class="tools">'+(illustrated?'':'<button id="j-clipboard" class="primary">Copy for chat</button>')+'<button id="j-ready" class="'+(illustrated?'primary':'')+'">Download finished essay</button>'+(journalPreview?'':'<a class="j-more" target="_blank" rel="noopener noreferrer" href="https://github.com/sinscaptain/sinscaptain.github.io/upload/main/journal/essays">Upload on GitHub ↗</a>')+'</div></div>';
  $('j-ready').onclick=()=>exportFile(final);
  if(!illustrated)$('j-clipboard').onclick=async()=>{
   const txt=[final.title,final.game,final.body].filter(Boolean).join('\n\n');
   try{await navigator.clipboard.writeText(txt);$('j-clipboard').textContent='Copied for chat'}
   catch{
    let box=$('j-fallback');
    if(!box){box=document.createElement('textarea');box.id='j-fallback';box.setAttribute('aria-label','Select and copy this essay');box.style.width='100%';out.append(box)}
    box.value=txt;box.select();$('j-clipboard').textContent='Select and copy below'
   }
  };
  out.scrollIntoView();
 };
 if(drafts.length)show(drafts[0]);else blank();
}
let shown='';
function setView(k){
 if(shown===k)return;
 try{history.pushState(null,'','#'+k);shown=k}catch{}
}
function go(i,section=0,query={}){
 const k=i===9?statsRoutes[section]:oldRoutes[i];
 navigate(k||'home',query,true);
}
function navigate(k,query={},push=false){
 if(essayAtRisk&&shown==='write'&&!confirm('This browser couldn’t save your draft. Leave anyway?')){
  try{history.replaceState(null,'','#write')}catch{}return
 }
 essayAtRisk=false;
 if(push)setView(k);
 shown=k;
 const stats=statsRoutes.indexOf(k),idx=stats>=0?9:oldRoutes.indexOf(k);
 tab=idx;$('msg').textContent='';masthead(k);
 if(k==='home')frontPage();
 else if(k==='about')aboutPage();
 else if(k==='write')desk();
 else if(['dispatches','stories','essays'].includes(k))directory(k);
 else if(/^(stories|essays)\//.test(k))articlePage(writing.find(p=>p.route===k));
 else if(idx>=0){
  [briefing,campaigns,people,timeline,shelf,null,null,reports,null,analysis,quartermaster][idx](Math.max(stats,0),query);
  if(idx===0&&writing.length){
   const p=writing[0];$('featured-story').innerHTML='<span class=k>'+byline(p)+'</span><h2>'+safe(p.title)+'</h2><p>'+safe(p.excerpt)+'</p><a class="j-more" href="#'+p.route+'">Read the '+p.kind.toLowerCase()+' →</a>';
  }
 }else{root.innerHTML='<h1>Page not found</h1><a href="#home">Return to the homepage →</a>'}
 document.title=k==='home'?'Uncalculated Risks · Patrick’s gaming archive':(plain(root.querySelector('h1'))||'Journal')+' · Uncalculated Risks';
 $('foot').textContent=num(data.plays.length)+' log entries   /   '+num(sum(data.plays.map(p=>p.qty)))+' plays   /   '+data.games.length+' collection records';
 window.scrollTo(0,0);$('content').focus({preventScroll:true});
}
function visitSection(){
 let k=location.hash.slice(1)||'home';
 if(k==='content'){if(!shown)navigate('home');return}
 navigate(k);
}
document.querySelector('.skip').onclick=e=>{e.preventDefault();$('content').focus();$('content').scrollIntoView()};
window.addEventListener('hashchange',visitSection);
planStart();visitSection();document.documentElement.classList.add('ready');$('preview').replaceChildren();
