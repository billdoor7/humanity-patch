'use strict';
(() => {
const C=window.Civic, $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const layer=$('#marks'),root=$('#map'),sheet=$('#sheet'),content=$('#content');
const HOME='humanityPatch.longBeach.home.v2',NOTES='humanityPatch.longBeach.journal.v2';
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const txt=(el,s)=>$(el).textContent=s;
const date=(s,clock=false)=>new Date(s).toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'America/Los_Angeles',...(clock?{hour:'numeric',minute:'2-digit'}:{})});
const pretty=s=>s.toLocaleString('en-US',{hour:'numeric',minute:'2-digit'});
const hour=t=>pretty(new Date(t));
function read(key){
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
function write(key,value){
  try{
    if(value===null)localStorage.removeItem(key);
    else localStorage.setItem(key,JSON.stringify(value));
    return true;
  }catch{return false}
}
let home=read(HOME);if(!C.validPoint(home))home=null;
let journal=read(NOTES);
if(!journal||typeof journal!=='object'||Array.isArray(journal))journal={};
for(const [k,v] of Object.entries(journal)){
  if(!/^[cf][a-z0-9]+$/.test(k)||v?.item?.key!==k||!C.validPoint(v.item)||!C.tags[v.item.kind])delete journal[k];
}
const beach=read('humanityPatch.belmont.v1');
const beachXP=Game.valid(beach)?beach.xp:0;
let city=[],forums=[],shown=[],areaRows=[],loadedAt,loading=false,partial=false;
let source='active',kind='all',radius=0,selected=null,areaLabel='Long Beach';
let map,pendingView,picking=false,beforePick,fromSearch,groups=[],arranged=[],spotlight=null;
let displayed=new Map(),previous,notifyTimer,sessionSave=true,groupItems=[],homeDraft='',querySeq=0;
const zones=[
 ['Downtown',33.769,-118.192],['Alamitos Beach',33.768,-118.172],['Belmont Shore',33.759,-118.134],
 ['Naples',33.755,-118.123],['Bluff Park',33.762,-118.16],['Rose Park',33.777,-118.157],
 ['North Long Beach',33.867,-118.184],['Bixby Knolls',33.831,-118.184],['Wrigley',33.800,-118.196],
 ['West Long Beach',33.805,-118.215],['Cambodia Town',33.782,-118.174],['Zaferia',33.786,-118.150],
 ['Los Altos',33.794,-118.122],['El Dorado',33.812,-118.09],['CSULB',33.783,-118.114],['East Village',33.769,-118.184]
];
Object.assign(outlines,{
  external:'M5 19 19 5M6 5h13v13',
  record:'M6 3h9l4 4v14H5V3zM14 3v5h5M9 12h6m-6 4h6',
  house:'M3 11l9-8 9 8v10h-6v-7H9v7H3z',
  chevron:'M5 9l7 7 7-7',
  refresh:'M20 10a8 8 0 0 0-14-4L3 9m0-6v6h6m-5 5a8 8 0 0 0 14 4l3-3m0 6v-6h-6',
  follow:'M5 3h14v18l-7-5-7 5z',
  forum:'M4 3h16v14h-9l-5 4v-4H3V3zM7 8h10m-10 4h6'
});
Object.assign(sprites,{
  paint:['....kkkkk.....','....krrrk.....','...kkkkkkk....','..kwwwwwwwk...','..kccccccck...','..kkkkkkkkk...','..krrrrrokk...','..kryyyyrkk...','..krryrrrkk...','..kryyyyrkk...','..krrrrrokk...','..kkkkkkkkk...','..kwwwwwwwk...','...kkkkkkk....'],
  home:['.......kk........','......krrk..kkk..','.....krrrrk.kbk..','....krrrrrrkkbk..','...krrorororrkk..','..krrororororrk..','.krrroororororrk.','krrrrrrrrrrrrrrrk','kkkwwwwwwwwwwwkkk','..kwwwkkkwwwwwk..','..kwkkssskwkkwk..','..kwkyssskwssk...','..kwkkkkkkwkkwk..','..kwwkbbbkwwwwk..','..kwwkbybkwwwwk..','..kwwkbbbkwwwwk..','.kkkkkkkkkkkkkkk.'],
  chat:['.kkkkkkkkkkkkk.','kwwwwwwwwwwwwwk','kwwwwwwwwwwwwwk','kwssssssssssswk','kwssssssssssswk','kwskksskksskkwk','kwskksskksskkwk','kwssssssssssswk','kwssssssssssswk','kwwwwwwwwwwwwwk','.kkkwsskkkkkkk.','...kwsk........','...kwk.........','...kk..........']
});
$$('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
$('.portrait').innerHTML=sprite('face');
$('#homeMark').innerHTML=sprite('home')+'<strong>Home</strong>';$('#cross').innerHTML=sprite('home');
const pet=makeCats($('#buddies canvas'));
const shapes={};
function art(s){return shapes[s]??(shapes[s]=sprite(s))}
const ico=s=>'<i>'+icon(s)+'</i>';
const badge=(s,color)=>'<i class="badge" style="--color:'+color+'">'+art(s)+'</i>';
const info=m=>m.forum?['Community','chat','#90ddff']:C.tags[m.kind];
const stamp=m=>badge(info(m)[1],info(m)[2]);
const button=(act,label,k='',cls='')=>'<button class="action '+cls+'" data-act="'+act+'" data-key="'+esc(k)+'">'+label+'</button>';
const link=(act,label,k='')=>'<button class="link" data-act="'+act+'" data-key="'+esc(k)+'">'+label+'</button>';
const ext=(url,label,cls='')=>'<a class="'+cls+'" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+label+'</a>';
const chip=(label,cls='')=>'<span class="pill '+cls+'">'+esc(label)+'</span>';
const entry=(m)=>journal[m.key]||{};

const allItems=()=>C.merge([city,areaRows,forums]);
const itemBy=k=>allItems().find(x=>x.key===k)||displayed.get(k)||journal[k]?.item;
function msg(s){
  clearTimeout(notifyTimer);txt('#notice',s);$('#notice').classList.add('show');
  notifyTimer=setTimeout(()=>$('#notice').classList.remove('show'),2800);
}
function activeTab(name){
  $$('nav button').forEach(b=>b.classList.toggle('active',b.dataset.act===name));
}
function modal(title,eyebrow,html,tab='city'){
  if(!sheet.open)previous=document.activeElement;
  ++querySeq;txt('#eyebrow',eyebrow.toUpperCase());
  content.innerHTML='<h2 id="dialogTitle" tabindex="-1">'+esc(title)+'</h2>'+html;
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;$('#dialogTitle').focus({preventScroll:true});activeTab(tab);
}
function close(){
  querySeq++;
  if(sheet.open){sheet.close();if(previous?.isConnected)previous.focus({preventScroll:true})}
  displayed.clear();
  if(!picking)activeTab('city');
}
sheet.addEventListener('cancel',e=>{e.preventDefault();close()});
sheet.addEventListener('click',e=>{
  const b=sheet.getBoundingClientRect();
  if(e.target===sheet&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))close();
});
function score(){
  const xp=beachXP+C.journalScore(journal).xp;
  txt('#level','Lv. '+(1+Math.floor(xp/50)));txt('#xp',xp+' XP');$('#xpBar').style.width=xp%50*2+'%';
}
function distance(m,p=home){
  const amount=C.miles(p,m);
  return amount<0.1?'Under 0.1 mi':amount.toFixed(1)+' mi';
}
function byProximity(items){
  const ref=home||map?.center()||C.center;
  return items.slice().sort((a,b)=>C.miles(a,ref)-C.miles(b,ref));
}
async function getJSON(url,ms=11000,cache='default'){
  const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),ms);
  try{
    const r=await fetch(url,{signal:ctrl.signal,credentials:'omit',cache});
    if(!r.ok)throw new Error('Unavailable');
    return await r.json();
  }finally{clearTimeout(timeout)}
}
async function cityQuery(where,limit,order){
  const data=await getJSON(C.apiURL(where,limit,order));
  if(!Array.isArray(data.results))throw new Error('Bad city response');
  const now=new Date().toISOString();
  return data.results.map(r=>C.ticket(r,now)).filter(Boolean);
}
function feedUI(){
  const f=$('#fresh');
  f.className='fresh '+(loading?'loading':loadedAt?'live':'off');
  f.querySelector('span').textContent=loading?'Checking city feed…':loadedAt?(partial?'Partial update · ':'City feed · ')+hour(loadedAt):'City snapshot · Dec 20, 2026';
}
function updateBookmarks(records){
  let updated=false;
  for(const m of records)if(journal[m.key]){journal[m.key].item=m;updated=true}
  if(updated)sessionSave=write(NOTES,journal);
}
async function refresh(){
  if(loading)return;
  loading=true;feedUI();
  const tracked=Object.values(journal).filter(e=>e.star&&!e.item.forum&&/^\d+$/.test(e.item.id)).map(e=>e.item.id).slice(-50);
  const jobs=C.filters.map(args=>cityQuery(...args));
  if(tracked.length)jobs.push(cityQuery('casenumber IN ('+tracked.map(id=>"'"+id+"'").join(',')+')',50));
  const data=await Promise.allSettled(jobs);
  const records=C.merge(data.filter(x=>x.status==='fulfilled').map(x=>x.value));
  if(records.length){
    partial=data.some(x=>x.status==='rejected');
    const live=records.some(m=>C.active(m.status));
    city=live?records:C.merge([city,records]);
    if(!live)partial=true;
    areaRows=[];loadedAt=Date.now();updateBookmarks(records);
  }else if(loadedAt){partial=true;msg('Refresh failed. Keeping the last city data.')}
  loading=false;feedUI();render();
}
async function load(){
  const [sample,posts]=await Promise.allSettled([getJSON('city-snapshot.json'),getJSON('forums.json')]);
  if(sample.value)city=sample.value.map(r=>C.ticket(r,C.sampleTime)).filter(Boolean);
  if(posts.value)forums=posts.value.map(C.forum).filter(Boolean);
  render();refresh();
}
async function searchArea(){
  if(!map||loading)return;
  search.disabled=true;
  // Snap outwards to a coarse neighborhood box so the center/home point is never a request parameter.
  const c=map.center(),scale=360/(256*2**map.zoom());
  const x=Math.max(root.clientWidth*scale/2,.005),y=Math.max(root.clientHeight*scale*.42,.005);
  const lo=n=>(Math.floor(n*100)/100).toFixed(2),hi=n=>(Math.ceil(n*100)/100).toFixed(2);
  const box=[lo(c.lat-y),lo(c.lon-x),hi(c.lat+y),hi(c.lon+x)].join(',');
  const state=source==='closed'?"status IN ('Closed','Closed Referred')":"status IN ('New','In Progress')";
  loading=true;feedUI();
  try{
    areaRows=await cityQuery(state+' AND in_bbox(geolocation,'+box+')',100);
    updateBookmarks(areaRows);msg(areaRows.length?areaRows.length+' local tickets loaded':'No matching tickets in this area');
    selected=null;
  }catch{msg('Local search unavailable. Existing pins are still here.')}
  finally{loading=false;search.disabled=false;feedUI();render()}
}


// Draw game pins over either street renderer. A group stays anchored to one actual record.
const search=document.createElement('button');
search.className='areaSearch panel';search.dataset.act='local';search.textContent='Search this area';search.hidden=true;root.append(search);
function overviewZoom(){
  return Math.max(10.5,Math.min(12.55,Math.log2(Math.min(root.clientWidth*.88/.19,root.clientHeight*.78/.19)*360/256)));
}
function go(point,z,label){
  if(label!==undefined)areaLabel=label;
  if(map)map.go(point,z,picking);
  else pendingView={point,z};
  txt('#region',areaLabel);
}
function overview(){
  selected=null;areaLabel='Long Beach';go(C.center,overviewZoom(),areaLabel);render();
}
function focusIssue(m){
  close();selected=m.key;
  if(!shown.some(x=>x.key===m.key)){
    source=m.forum?'forum':C.active(m.status)?'open':'closed';kind='all';radius=0;
    if(!allItems().find(x=>x.key===m.key))areaRows.push(m);
  }
  go(m,16.6,'Long Beach');render();
}
function setPos(el,p){
  const {x,y}=map.project(p);el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';
}
function moving(){
  if(!map)return;
  for(const {el,item} of arranged)setPos(el,item);
  if(home)setPos($('#homeMark'),home);
}
function settled(){
  if(!map)return;
  const z=map.zoom();
  $('[data-act="minus"]').disabled=z<10.51;
  $('[data-act="plus"]').disabled=z>18.99;
  if(!picking){
    const p=map.center();
    if(z>12.7){
      const nearest=zones.map(([name,lat,lon])=>({name,lat,lon})).sort((a,b)=>C.miles(a,p)-C.miles(b,p))[0];
      areaLabel=home&&C.miles(p,home)<.15?'Near home':C.miles(p,nearest)<.95?nearest.name:'Long Beach';
    }else areaLabel='Long Beach';
    txt('#region',areaLabel);
    arrange();
  }
}
function arrange(){
  if(!map||picking)return;
  const w=root.clientWidth,h=root.clientHeight;
  const near=shown.map(m=>({item:m,...map.project(m)})).filter(({x,y})=>x>=10&&x<=w-10&&y>32&&y<h+7);
  const center=map.center();
  const pick=near.find(p=>p.item.key===selected);
  const relevant=near.filter(p=>p.y>115&&p.y<h-107&&p.x>28&&p.x<w-42);
  // Favor a city case in the central part of the screen, then the closest report.
  const rank=p=>C.miles(p.item,center)*(p.item.forum?1.2:1);
  const first=pick||relevant.sort((a,b)=>rank(a)-rank(b))[0]||near[0];
  if(first){near.splice(near.indexOf(first),1);near.unshift(first)}
  const groupsHere=[];
  const dist=w<650?57:68;
  for(const p of near){
    const g=groupsHere.find(o=>Math.hypot(o.x-p.x,o.y-p.y)<dist);
    if(g)g.items.push(p.item);
    else groupsHere.push({...p,items:[p.item]});
  }
  groups=groupsHere.map(g=>g.items);arranged=[];
  const frag=document.createDocumentFragment();
  for(const [index,g] of groupsHere.entries()){
    const m=g.item,b=document.createElement('button'),entryHere=entry(m);
    const n=g.items.length,watched=entryHere.star,checked=entryHere.observed;
    b.className='pin'+(m.forum?' community':C.active(m.status)?'':' resolved')+(checked?' checked':'')+(m===first?.item?' spot':'');
    b.dataset.act='mark';b.dataset.key=index;b.style.setProperty('--color',info(m)[2]);
    b.setAttribute('aria-label',n>1?n+' issues near '+m.place:(m.forum?'Community report ':'City case '+m.id+' ')+m.title);
    b.title=n>1?n+' nearby issues':m.title+' · '+m.status;
    b.innerHTML='<span class="head">'+art(checked?'tick':info(m)[1])+'</span>'+
      (n>1?'<span class="num">'+n+'</span>':watched?'<span class="num watched">'+icon('follow')+'</span>':'');
    setPos(b,m);frag.append(b);arranged.push({el:b,item:m});
  }
  layer.replaceChildren(frag);
  $('#homeMark').hidden=!home;if(home)setPos($('#homeMark'),home);
  search.hidden=loading||map.zoom()<13||source==='forum'||root.clientHeight<380;
  card(first?.item);
}
function card(m){
  spotlight=m;
  const b=$('#spot');
  const pos=m?(m.forum?'Forum · '+m.forum:'City · #'+m.id):'Long Beach';
  const label=m?m.title:shown.length?'Explore the city':'No matches';
  const desc=m?(m.forum?'Unverified · '+m.place:m.status+' · '+(home?distance(m)+' from home':m.place)):
    shown.length?'Pan or zoom out to see reports':'Try a different filter';
  const act=m?'detail':shown.length?'overview':'filters';
  b.innerHTML='<button class="brief panel" data-act="'+act+'" data-key="'+esc(m?.key)+'">'+
    (m?stamp(m):badge('sign','#9adfff'))+'<span class="stack"><span class="over">'+esc(pos.toUpperCase())+
    '</span><strong class="pixel">'+esc(label)+'</strong><small>'+esc(desc)+'</small></span><span class="play">'+(m?'View':shown.length?'City':'Filter')+'</span></button>';
}
function render(){
  shown=C.classify(allItems(),source,kind,home,radius);
  const posts=shown.filter(x=>x.forum).length;
  txt('#totals',(shown.length-posts)+' city · '+posts+' forum');
  $('[data-act="filters"]').classList.toggle('on',source!=='active'||radius>0||kind!=='all');
  score();arrange();
}
function pickPoint(p){if(picking&&C.validPoint(p))go(p,map.zoom())}
function setMap(m){
  map=m;
  if($('#vectorCredit').hidden)$('#loadingMap').hidden=true;
  if(pendingView){map.go(pendingView.point,pendingView.z,picking);pendingView=null}
  settled();
}
function issueRow(m,extra=''){
  displayed.set(m.key,m);
  const suffix=home?' · '+distance(m):'';
  return '<button class="listItem" data-act="detail" data-key="'+esc(m.key)+'">'+stamp(m)+'<span><strong>'+esc(m.title)+'</strong><small>'+
    esc((m.forum?'Forum · ':m.status+' · ')+m.place+suffix)+'</small><small class="minor">'+
    esc(extra||(m.forum?m.forum:'City #'+m.id)+' · '+date(m.created))+'</small></span><i class="chev">'+icon('chevron')+'</i></button>';
}
function listRows(items,q=''){
  const query=q.trim().toLowerCase().replace(/^#/,'');
  const matches=items.filter(m=>[m.id,m.place,m.title,m.status,m.forum,m.summary].join(' ').toLowerCase().includes(query));
  txt('#listTotal',matches.length+' result'+(matches.length===1?'':'s')+(home?' · Nearest home first':' · Nearest map center first'));
  $('#results').innerHTML=matches.map(m=>issueRow(m)).join('')||'<p class="empty">No issues match. Try a different search or filter.</p>';
}
function browse(items=shown,group=false){
  const sorted=byProximity(items);groupItems=group?items:[];
  modal(group?'Nearby issues':'Issues',group?'Map group':'Long Beach · Current filters',
    (group?button('closer','Zoom to this group','','alt'):button('filters','Filter issues','','alt'))+
    '<input type="search" id="term" aria-label="Search visible records" placeholder="Case number, ZIP, topic or district" maxlength="120"><small id="listTotal"></small><div class="group" id="results"></div>','issues');
  listRows(sorted);$('#term').oninput=e=>listRows(sorted,e.target.value);
}
function areas(){
  modal('Explore Long Beach','Jump to a neighborhood',
    button('overview','Show the whole city')+(home?button('centerHome','Go home','','alt'):'')+
    '<div class="grid">'+zones.map(([name],i)=>'<button data-act="zone" data-key="'+i+'">'+name+'</button>').join('')+'</div>'+
    '<small>Zoom in and choose Search this area to load more city tickets nearby.</small>');
}
const modes=[['active','Open + forums'],['open','Open city tickets'],['forum','Forums only'],['closed','Closed city cases'],['all','All reports'],['city','City only']];
function filters(){
  const options=(list,val)=>list.map(([id,name])=>'<option value="'+id+'" '+(String(val)===id?'selected':'')+'>'+name+'</option>').join('');
  modal('Map filters','Tickets and community reports',
    '<div class="block"><label for="origin">Source and status</label><select id="origin">'+options(modes,source)+'</select></div>'+
    '<div class="block"><label for="category">Issue type</label><select id="category">'+options([['all','All categories'],...Object.entries(C.tags).map(([k,[v]])=>[k,v])],kind)+'</select></div>'+
    (home?'<div class="block"><label for="radius">Distance from home</label><select id="radius">'+options([['0','Anywhere'],['0.5','Half a mile'],['1','1 mile'],['2','2 miles'],['5','5 miles']],radius)+'</select></div>':
    '<small>Set a home pin to filter by distance.</small>')+
    '<p class="text">Open includes New and In Progress. Closed cases can include referrals. Forum reports have no verified status.</p>'+
    button('apply','Apply filters')+link('clear','Reset filters'));
  function count(){
    const total=C.classify(allItems(),$('#origin').value,$('#category').value,home,Number($('#radius')?.value||0)).length;
    $('[data-act="apply"]').textContent='Show '+total+' issues';
  }
  $$('#content select').forEach(el=>el.onchange=count);count();
}


function details(m,reply=''){
  if(!m)return msg('Open the updated list to see the latest reports.');
  displayed.set(m.key,m);
  const e=entry(m),local=e.observed,forum=!!m.forum;
  const fact=(label,value)=>'<dt>'+label+'</dt><dd>'+esc(value)+'</dd>';
  const observed=local?'<div class="checkline">'+ico('check')+'<strong>'+esc(local)+'</strong></div><small>'+esc(date(e.checkedAt,true))+' · Private check</small>':'';
  const archive=m.asOf===C.sampleTime;
  const headline=forum?'Community · '+m.forum:'Go Long Beach · Case #'+m.id;
  const status=chip(m.status,forum?'forum':C.active(m.status)?'active':'')+
    (forum?chip('Approximate location'):archive?chip('Dec 20 snapshot','archive'):'');
  const record=forum?'<p>'+esc(m.summary)+'</p>':
    '<dl class="facts">'+fact('Reported',date(m.created,true))+
    (m.closed?fact('Closed',date(m.closed,true)):'')+'</dl>';
  const base='https://www.reddit.com/r/longbeach/comments/'+encodeURIComponent(m.id)+'/';
  const sourceAction=forum?ext(m.url?.startsWith(base)?m.url:base,'Read the original discussion'+icon('external'),'action alt'):
    button('record',icon('record')+'View city record · #'+esc(m.id),m.key,'alt');
  modal(m.title,headline,
    '<div class="badgeRow">'+stamp(m)+'<div><h3>'+esc(m.place)+'</h3><small>'+esc(forum?date(m.created):'City coordinates')+
    (home?' · '+distance(m)+' from home':'')+'</small></div></div><div class="meta">'+status+'</div>'+record+
    (forum?'<small>This is a resident’s account. The pin marks the area described. There is no matching city case implied.</small>':
      (archive?'<small>This saved status may have changed.</small>':'')+
      (!C.active(m.status)?'<small>Closing or referring a case doesn’t confirm a repair.</small>':''))+
    sourceAction+
    '<div class="pair">'+button('locate','Show on map',m.key)+button('star',e.star?'Following':'Follow',m.key,e.star?'gold':'alt')+'</div>'+
    (reply?'<p class="green" role="status">'+esc(reply)+'</p>':'')+
    '<div class="card">'+observed+button('check',local?'Update my check':'Log a check · +'+(e.discovered?15:20)+' XP',m.key,'alt')+
    '<small>Your observation stays on this browser. It never changes a city ticket or forum post.</small></div>'+
    ext($('#report').href,(forum?'Report an issue to Long Beach':'Report a new issue')+icon('external'),'cityLink')+
    (groupItems.some(x=>x.key===m.key)?link('group','Back to nearby issues'):'')+link('issues','Browse all issues'),'issues');
}
function saveJournal(m,patch){
  const before=C.journalScore(journal);
  journal[m.key]={...entry(m),item:m,discovered:true,...patch};
  sessionSave=write(NOTES,journal);
  const gain=C.journalScore(journal).xp-before.xp;
  if(gain)pet();
  render();
  return sessionSave?(gain?'+'+gain+' XP · Saved in My patches.':'Saved in this browser.'):'Browser storage unavailable. Saved for this session only.';
}
function observe(m){
  modal('What did you see?',m.title,
    '<p>Only record what you could observe safely from a public place. Don’t go into traffic or handle hazards.</p>'+
    '<div class="group">'+C.checks.map((label,i)=>button('observed',label,m.key+':'+i,entry(m).observed===label?'':'alt')).join('')+'</div>'+
    '<small>Your first check earns 15 XP plus 5 XP if this is your first interaction here. Edits earn no extra XP.</small>'+link('detail','Back to the issue',m.key),'journal');
}
function recordBody(m){
  const snapshot=m.asOf===C.sampleTime;
  const facts=C.recordFacts(m,t=>date(t,true)).map(([key,value])=>
    '<dt>'+esc(key)+'</dt><dd>'+esc(value)+'</dd>').join('');
  return '<div class="badgeRow">'+stamp(m)+'<div><h3>'+esc(m.title)+'</h3>'+
    '<small>City of Long Beach · 311</small></div>'+chip(m.status,C.active(m.status)?'active':'')+'</div>'+
    '<dl class="facts">'+facts+'</dl>'+
    '<small>'+(snapshot?'Saved snapshot':'City data retrieved')+' · '+esc(date(m.asOf,true))+' PT</small>'+
    (C.active(m.status)?'':'<small>Closing or referring a case doesn’t confirm a repair.</small>');
}
function cityRecord(m){
  if(!m||m.forum)return;
  displayed.set(m.key,m);
  modal('City record','Go Long Beach · #'+m.id,
    '<section id="recordBody">'+recordBody(m)+'</section>'+
    '<div class="recordUpdate"><small id="recordStatus" role="status"></small>'+
      link('recheck',icon('refresh')+'Refresh',m.key)+'</div>'+
    '<div class="card lookup"><h3>More on Go Long Beach</h3>'+
    '<small>For any public description or photos, paste <strong class="copyable">'+esc(m.id)+'</strong> into <b>Search by Request Number</b>. Press Enter, then choose <b>List View</b> and <b>See Details</b>.</small>'+
    '<div class="pair">'+button('copyCase','Copy number',m.key,'alt')+
      ext(C.allRequests,'All Requests'+icon('external'),'action')+'</div>'+
    '<small id="copyResult" role="status"></small></div>'+
    '<div class="pair">'+button('detail','Back to issue',m.key,'alt')+button('locate','Show on map',m.key,'alt')+'</div>'+
    ext($('#report').href,'Report a new issue'+icon('external'),'cityLink'),'issues');
  recheck(m);
}
async function copyCase(m){
  const result=$('#copyResult');
  try{
    await navigator.clipboard.writeText(m.id);
    result.textContent='Copied '+m.id+'. Paste it in All Requests.';
  }catch{
    result.textContent='Select and copy '+m.id+' from the text above.';
  }
}
async function recheck(m){
  if(!m||m.forum||!$('#recordStatus'))return;
  const request=++querySeq;
  const control=$('[data-act="recheck"]');
  control.disabled=true;
  txt('#recordStatus','Checking with the city…');
  try{
    const data=await getJSON(C.caseLink(m.id),10000,'no-store');
    const fresh=C.ticket(data.results?.find(row=>row.casenumber===m.id),new Date().toISOString());
    if(!fresh)throw new Error('Case unavailable');
    if(request!==querySeq)return;
    city=C.merge([city,[fresh]]);areaRows=areaRows.filter(r=>r.key!==fresh.key);
    displayed.set(m.key,fresh);
    updateBookmarks([fresh]);render();
    $('#recordBody').innerHTML=recordBody(fresh);
    txt('#recordStatus','Checked with the city just now.');
  }catch{
    if(request===querySeq)txt('#recordStatus','Live update unavailable. Showing the last known record.');
  }finally{
    if(request===querySeq)control.disabled=false;
  }
}
function myPatches(mode='star'){
  const current=C.journalScore(journal);
  const values=Object.values(journal).filter(v=>mode==='star'?v.star:v.observed);
  const rows=values.sort((a,b)=>(b.checkedAt||0)-(a.checkedAt||0)).map(v=>issueRow(v.item,v.observed?v.observed+' · '+date(v.checkedAt):'')).join('');
  const badges=[['Coastal scout','Follow your first report.',current.seen>0,'sign','#8ad9ff'],['Field notes','Log your first observation.',current.checked>0,'leaf','#96e7a7'],['Neighborhood regular','Check five different spots.',current.checked>=5,'star','#ffda59']];
  modal('My patches','Long Beach · '+current.xp+' XP',
    '<div class="tabs"><button data-act="journal" class="'+(mode==='star'?'on':'')+'">Following · '+current.stars+'</button><button data-act="checks" class="'+(mode==='checks'?'on':'')+'">My checks · '+current.checked+'</button></div>'+
    (sessionSave?'':'<p class="message">Private storage is unavailable. This session’s changes may be lost.</p>')+
    '<div class="group">'+(rows||'<p class="empty">'+(mode==='star'?'Follow a city ticket or community report to save it here.':'Log a check from an issue to start your field notes.')+'</p>')+'</div>'+
    button('issues','Explore issues')+'<h3>City patches</h3><div class="group">'+badges.map(([name,desc,earned,image,color])=>
    '<div class="prize '+(earned?'':'locked')+'">'+badge(image,color)+'<div><strong>'+name+'</strong><small>'+desc+'</small></div>'+ico(earned?'check':'lock')+'</div>').join('')+'</div>'+
    '<small>A green check is your own observation. It does not mean that the city fixed the issue.</small>'+link('profile','Profile and beach game'),'journal');
}
function profile(){
  const j=C.journalScore(journal);
  modal('Alex','Humanity Patch · Profile',
    '<div class="row"><i class="portrait" style="width:70px">'+art('face')+'</i><div><h3>Level '+(1+Math.floor((j.xp+beachXP)/50))+' · '+(j.xp+beachXP)+' XP</h3><small>'+j.xp+' city XP · '+beachXP+' beach XP</small></div></div>'+
    button('journal','My patches')+button('home',home?'Manage home':'Set home','','alt')+
    '<h3>Belmont Shore</h3><a class="banners" href="belmont.html"><img alt="Illustrated beach game" src="shore.webp"><span>Play the beach demo</span></a>'+
    '<small>The original 12 missions are a simulation with separate progress. Your city map profile includes XP from both modes.</small>'+
    link('about','Map key and sources'));
}
function about(){
  modal('Map key','Humanity Patch · Long Beach',
    '<div class="group">'+Object.values(C.tags).map(([name,s,c])=>'<div class="badgeRow">'+badge(s,c)+'<strong>'+name+'</strong></div>').join('')+
    '<div class="badgeRow">'+badge('chat','#90ddff')+'<strong>Forum report · unverified</strong></div>'+
    '<div class="badgeRow">'+badge('tick','#a1eab6')+'<strong>My own check</strong></div></div>'+
    '<p>Numbers group nearby issues. Tap a group for a list or zoom in. Gray markers indicate inactive city cases. Use the filters to include them.</p>'+
    '<p>Earn 5 XP the first time you follow a report and 15 XP for your first check at that spot. Checking without following earns both at once.</p>'+
    button('sources','Data and refresh')+button('profile','Profile and beach game','','alt'));
}
function sources(){
  const cityState=loading?'Checking city records…':loadedAt?(partial?'Partial results · ':'Updated ')+date(loadedAt,true):'Backup from Dec 20, 2026. Status may have changed.';
  modal('Data sources','Long Beach · Read-only',
    '<div class="card"><h3>Go Long Beach</h3><p>'+esc(cityState)+'</p><small>City of Long Beach · CC BY. Selected public works reports from the city’s 311 service. The map loads recent open requests and a smaller set of closed cases. It is not a complete backlog.</small>'+
    ext(C.portal+'/explore/assets/service-requests/','Open the city dataset')+'</div>'+
    button('refresh','Refresh city tickets')+
    '<div class="card"><h3>Report an issue</h3><small>Use Go Long Beach for non-emergency issues. Choose a category and review your request on the city site. The game sends no home pin or private checks.</small>'+
    ext($('#report').href,'Open New Request'+icon('external'),'action')+
    ext('https://www.longbeach.gov/golongbeach/','City instructions and mobile app'+icon('external'),'cityLink')+'</div>'+
    '<p>Zoom in and tap Search this area for up to 100 more city cases. This sends a rounded map area to the city. It doesn’t send your home label.</p>'+
    '<div class="card"><h3>Neighborhood forums</h3><p>'+forums.length+' selected r/longbeach reports through December 2026.</p><small>Manually reviewed summaries, pinned to approximate public locations. Each links to its thread. They do not have official case numbers or confirmed status.</small></div>'+
    '<small>Dates use Pacific time. Street map providers receive the area you view. Your home pin, follows and observations stay in this browser.</small>'+
    link('about','Map key'));
}


// House number lookup happens only after Search is pressed.
// No home data is placed in deep links, the tracker, or issue source URLs.
let addresses=[];
function homePanel(edit=false){
  if(home&&!edit){
    const nearby=byProximity(shown).slice(0,4);
    modal('My home','Private · This browser',
      '<div class="card"><div class="badgeRow">'+badge('home','#a5efc2')+'<div><h3>Home pin saved</h3><small>Only “Home” appears on the map.</small></div></div>'+
      '<details><summary>Show my saved location</summary><p>'+esc(home.address||'Pin only')+'</p><small>'+home.lat.toFixed(5)+', '+home.lon.toFixed(5)+'</small></details></div>'+
      button('centerHome','Go home')+'<div class="pair">'+button('editHome','Change home','','alt')+button('removeHome','Remove','','alt')+'</div>'+
      '<h3>Closest matching reports</h3><div class="group">'+(nearby.map(m=>issueRow(m)).join('')||'<p class="empty">No reports match your filters.</p>')+'</div>'+
      '<small>Distances are straight-line estimates among loaded reports. Zoom in and use Search this area to check for more.</small>'+link('filters','Filter by distance'),'home');
    return;
  }
  addresses=[];homeDraft='';
  modal(home?'Change home':'Set home','Long Beach · Private marker',
    '<form class="searchForm" id="addressForm"><label class="lab" for="address">Long Beach street address</label>'+
    '<input type="text" id="address" placeholder="Number and street name" autocomplete="off" autocapitalize="words" maxlength="120" spellcheck="false" required>'+
    '<small>Search sends only the house number and city to LA County’s ArcGIS service. Your browser matches the street. Leave off the apartment number.</small>'+
    '<button class="action" id="searchAddress" type="submit">Search address</button>'+
    '<div id="matches" class="group" role="status"></div></form><hr>'+
    '<h3>Prefer to place a pin?</h3><small>Drop a pin without sending any address. If you entered an address above, you can keep it as a private label.</small>'+
    button('manual','Place pin on map','','alt')+
    '<small>Saved in this browser’s site storage only. Anyone who uses this browser profile can view it. You can change or remove it anytime.</small>','home');
  $('#addressForm').onsubmit=findAddress;
  $('#address').oninput=()=>{++querySeq;$('#matches').replaceChildren();addresses=[];$('#searchAddress').disabled=false;txt('#searchAddress','Search address')};
}
async function findAddress(e){
  e.preventDefault();const raw=$('#address').value.trim();
  const url=C.addressURL(raw);
  if(!url){txt('#matches','Enter a street number and street name.');return}
  const token=++querySeq;
  const b=$('#searchAddress');b.disabled=true;b.textContent='Searching…';$('#matches').replaceChildren();
  try{
    const data=await getJSON(url,15000);
    if(token!==querySeq)return;
    if(data.error)throw new Error('Unavailable');
    addresses=C.candidates(data,raw);
    $('#matches').innerHTML=addresses.length?'<small>Confirm the match on the map before saving.</small>'+addresses.map((p,i)=>
      '<button type="button" class="listItem" data-act="candidate" data-key="'+i+'">'+ico('pin')+'<span>'+esc(p.address)+'</span><i class="chev">'+icon('chevron')+'</i></button>').join(''):
      '<p class="message">No match. Try a street number with its direction, or place a pin below.</p>';
  }catch{if(token===querySeq)txt('#matches','The county address lookup is unavailable. You can set this address by placing a pin below.')}
  finally{if(token===querySeq){b.disabled=false;b.textContent='Search address'}}
}
function startPicking(p,address){
  beforePick=map?{point:map.center(),z:map.zoom()}:{point:C.center,z:overviewZoom()};
  homeDraft=address.trim().slice(0,140);fromSearch=!!p;
  picking=true;close();activeTab('home');
  root.classList.add('picking');$('#cross').hidden=false;$('#pinControls').hidden=false;
  $('#pinControls strong').textContent=fromSearch?'Confirm home location':'Place your home';
  $('#pinControls small').textContent=homeDraft?'Drag to adjust. Saves your address and pin locally.':'Drag the map or tap a spot. Only the pin is saved.';
  if(p||home)go(p||home,17.3);
  $('[data-act="saveHome"]').disabled=!map;
}
function endPick(){
  picking=false;root.classList.remove('picking');$('#cross').hidden=true;$('#pinControls').hidden=true;
  homeDraft='';addresses=[];activeTab('city');content.replaceChildren();render();
}
function cancelPick(){
  endPick();go(beforePick.point,beforePick.z);
}
function saveHome(){
  if(!map||!picking)return;
  const p=map.center();
  if(!C.validPoint(p))return msg('Place the pin in the Long Beach area.');
  const next={lat:p.lat,lon:p.lon,address:homeDraft};
  if(!write(HOME,next)){msg('Site storage unavailable. Home could not be saved.');return}
  home=next;endPick();go(home,15.3,'Near home');pet();msg('Home saved in this browser');
}
function removeHome(){
  if(!write(HOME,null))return modal('Cannot remove home','Browser storage','<p>Access to site storage is blocked. Check your browser settings.</p>');
  home=null;radius=0;close();content.replaceChildren();overview();msg('Home removed');
}
function zoom(step){if(map)go(map.center(),map.zoom()+step)}
document.addEventListener('keydown',e=>{if(picking&&e.key==='Escape')cancelPick()});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
  const a=b.dataset.act,k=b.dataset.key;
  if(picking&&!['cancel','saveHome','plus','minus'].includes(a))cancelPick();
  const m=k&&/^[cf][a-z0-9]+$/.test(k)?itemBy(k):null;
  switch(a){
    case 'close':close();if(!picking)content.replaceChildren();break;
    case 'city':case 'overview':close();overview();break;
    case 'plus':zoom(1);break;
    case 'minus':zoom(-1);break;
    case 'areas':areas();break;
    case 'zone':{
      const [label,lat,lon]=zones[Number(k)];selected=null;close();go({lat,lon},14,label);break;
    }
    case 'filters':filters();break;
    case 'clear':source='active';kind='all';radius=0;close();overview();break;
    case 'apply':
      source=$('#origin').value;kind=$('#category').value;radius=Number($('#radius')?.value||0);
      selected=null;close();render();if(radius&&home)go(home,radius<=1?14:12.7,'Near home');else overview();break;
    case 'sources':sources();break;
    case 'refresh':close();refresh();break;
    case 'local':searchArea();break;
    case 'about':about();break;
    case 'pet':pet();msg('The neighborhood watch is on paw patrol.');break;
    case 'issues':browse();break;
    case 'mark':{
      const items=groups[Number(k)];if(!items)return;
      if(items.length===1){groupItems=[];details(items[0])}else browse(items,true);
      break;
    }
    case 'group':browse(groupItems,true);break;
    case 'closer':close();if(groupItems[0])go(groupItems[0],Math.min(19,map.zoom()+2));break;
    case 'detail':details(m);break;
    case 'locate':if(m)focusIssue(m);break;
    case 'star':if(m){const text=saveJournal(m,{star:!entry(m).star});details(m,text)}break;
    case 'check':if(m)observe(m);break;
    case 'observed':{
      const [key,i]=k.split(':'),item=itemBy(key);if(!item)return;
      const text=saveJournal(item,{observed:C.checks[i],checkedAt:Date.now()});details(item,text);break;
    }
    case 'record':cityRecord(m);break;
    case 'copyCase':if(m&&!m.forum)copyCase(m);break;
    case 'recheck':if(m)recheck(m);break;
    case 'journal':myPatches();break;
    case 'checks':myPatches('checks');break;
    case 'profile':profile();break;
    case 'home':homePanel();break;
    case 'editHome':homePanel(true);break;
    case 'centerHome':close();if(home){selected=null;go(home,15.3,'Near home')}break;
    case 'removeHome':modal('Remove home?','This browser','<p>Delete the saved address and pin? Your observations and followed tickets will stay.</p>'+button('deleteHome','Remove home','','danger')+button('home','Keep home','','alt'),'home');break;
    case 'deleteHome':removeHome();break;
    case 'candidate':if(addresses[k])startPicking(addresses[k],addresses[k].address);break;
    case 'manual':startPicking(null,$('#address').value);break;
    case 'cancel':cancelPick();break;
    case 'saveHome':saveHome();break;
  }
});
score();card(null);load();
streetMap($('#streets'),C.center,overviewZoom(),moving,settled,pickPoint,m=>{
  $('[data-act="saveHome"]').disabled=false;setMap(m);
});
})();
