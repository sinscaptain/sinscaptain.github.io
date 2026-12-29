// One numbered line places a photo. A draft and its exports contain the actual JPEGs.
const photoLimit=10, photoLine=/^\s*\[\[Photo ([1-9]\d?)\]\]\s*$/;
const token=n=>'[[Photo '+n+']]';
function withoutPhotos(s){return s.split(/\r?\n/).filter(line=>!photoLine.test(line)).join('\n')}
function withPhotos(e){
 if(!e.photos?.length)return essayContent(e);
 const lines=e.body.split(/\r?\n/),html=[];
 let text=[];
 function flush(){
  if(text.length)html.push(essayContent({...e,body:text.join('\n')}));
  text=[];
 }
 for(const line of lines){
  const n=line.match(photoLine)?.[1],p=n&&e.photos.find(p=>p.n===Number(n));
  if(!p){text.push(line);continue}
  flush();
  html.push('<figure class="j-figure"><img loading="lazy" decoding="async" src="'+safe(p.src)+'" alt="'+safe(p.alt||p.caption)+'">'+
    (p.caption?'<figcaption>'+safe(p.caption)+'</figcaption>':'')+'</figure>');
 }
 flush();return html.join('');
}
function photoIssue(e){
 const nums=e.body.split(/\r?\n/).map(l=>l.match(photoLine)).filter(Boolean).map(m=>Number(m[1]));
 for(const p of e.photos||[])if(nums.filter(n=>n===p.n).length!==1)
  return 'Place '+token(p.n)+' on a line by itself once. Use “Move here” to put it at the cursor, or remove the photo.';
 if(nums.length!==(e.photos||[]).length)return 'A photo marker has no image. Remove the extra marker or add the missing photo.';
 return '';
}
async function loadPhoto(src){
 const im=new Image();
 im.src=src;
 await im.decode();
 if(!im.naturalWidth||!im.naturalHeight)throw Error();
 return im;
}
async function preparePhoto(file,n){
 if(file.size>32*1024*1024||!(/^image\/(jpeg|png|webp|gif|avif|heic|heif)$/i.test(file.type)||(!file.type&&/\.(jpe?g|png|webp|gif|avif|heic|heif)$/i.test(file.name))))throw Error();
 const url=URL.createObjectURL(file);
 try{
  const im=await loadPhoto(url),canvas=document.createElement('canvas');
  // Re-encode pixels locally so filenames, EXIF and GPS tags stay out of the essay.
  for(const [edge,q] of [[1800,.86],[1600,.8],[1280,.76],[1024,.7],[800,.62]]){
   const scale=Math.min(1,edge/Math.max(im.naturalWidth,im.naturalHeight));
   canvas.width=Math.max(1,Math.round(im.naturalWidth*scale));canvas.height=Math.max(1,Math.round(im.naturalHeight*scale));
   const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(im,0,0,canvas.width,canvas.height);
   const src=canvas.toDataURL('image/jpeg',q);
   if(src.startsWith('data:image/jpeg;base64,/9j/')&&src.length<=640000)return {n,src,caption:'',alt:''};
  }
  throw Error();
 }finally{URL.revokeObjectURL(url)}
}
async function importPhotos(list=[]){
 if(!Array.isArray(list)||list.length>photoLimit)throw Error();
 const clean=[];
 for(const p of list){
  if(!Number.isInteger(p.n)||p.n<1||p.n>99||clean.some(x=>x.n===p.n)||
    typeof p.caption!=='string'||typeof p.alt!=='string'||p.caption.length>400||p.alt.length>300||
    typeof p.src!=='string'||p.src.length>640000||!/^data:image\/jpeg;base64,\/9j\/[0-9a-zA-Z+/]*={0,2}$/.test(p.src))throw Error();
  const im=await loadPhoto(p.src);
  if(Math.max(im.naturalWidth,im.naturalHeight)>1800)throw Error();
  clean.push({n:p.n,src:p.src,caption:p.caption,alt:p.alt});
 }
 return clean;
}
// Keep the text-only drafts made by older versions. IndexedDB has room for photos.
let deskDB;
function openDesk(){
 if(!deskDB)deskDB=new Promise((ok,fail)=>{
  const req=indexedDB.open(deskKey,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('drafts',{keyPath:'id'});
  req.onerror=req.onblocked=()=>fail(Error());
  req.onsuccess=()=>ok(req.result);
 });
 return deskDB;
}
function readDesk(db){
 return new Promise((ok,fail)=>{
  const req=db.transaction('drafts').objectStore('drafts').getAll();
  req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(Error());
 });
}
function writeDesk(db,draft){
 return new Promise((ok,fail)=>{
  const tx=db.transaction('drafts','readwrite');
  tx.oncomplete=ok;tx.onabort=tx.onerror=()=>fail(Error());
  tx.objectStore('drafts').put({...draft,edited:Date.now()});
 });
}
