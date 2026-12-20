'use strict';
const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const camera=$('#camera'), world=$('#world'), sheet=$('#sheet'), cats=$('#cats');
const saveKey='humanityPatch.belmont.v1';
let state=Game.fresh(), persistent=true;
try {
  const stored=JSON.parse(localStorage.getItem(saveKey));
  if(Game.valid(stored))state=stored;
} catch {persistent=false}
const save=()=>{try{localStorage.setItem(saveKey,JSON.stringify(state));persistent=true}catch{persistent=false}};
const stats=()=>Game.stats(state);
const status=id=>state.statuses[id];
const statusLabel={new:'Discover',found:'In progress',waiting:'In repair',ready:'Verify',done:'Fixed'};
let filter='all',listMode='open',picked=null,focusReturn,noticeTimer;
const happy=makeCats(cats.querySelector('canvas'));
$$('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
$('.portrait').innerHTML=sprite('face');
$('#sun').innerHTML=sprite('sun');
const badge=(image,col,big=false)=>'<i class="badge '+(big?'big':'')+'" style="--color:'+col+'">'+sprite(image)+'</i>';
const medal=i=>badge(['leaf','sign','star'][i],['#94e6c1','#8cdcff','#ffdd6a'][i]);
const action=(act,txt,style='',id='')=>'<button data-act="'+act+'" data-id="'+id+'" class="action '+style+'">'+txt+'</button>';
const link=(act,txt,id='')=>'<button data-act="'+act+'" data-id="'+id+'" class="link">'+txt+'</button>';
const pill=(text,c='')=>'<span class="pill '+c+'">'+text+'</span>';
const coord=(el,x,y)=>{el.style.left=x+'px';el.style.top=y+'px'};
const between=(x,min,max)=>Math.max(min,Math.min(max,x));
function notice(text){
  clearTimeout(noticeTimer);$('#notice').textContent=text;
  $('#notice').classList.add('show');
  noticeTimer=setTimeout(()=>$('#notice').classList.remove('show'),2400);
}
function burst(){
  const field=$('#burst');
  field.innerHTML=Array.from({length:34},(_,i)=>'<b style="--color:'+['#ff7667','#6fd7aa','#ffc13b','#8498ed'][i%4]+';--dx:'+(Math.random()-.5)*640+'px;--dy:'+(Math.random()-.65)*620+'px"></b>').join('');
  setTimeout(()=>field.replaceChildren(),900);
}
function pop(tag,heading,html,mode=''){
  if(!sheet.open)focusReturn=document.activeElement;
  $('#eyebrow').textContent=tag.toUpperCase();
  $('#content').innerHTML='<h2 id="dialogTitle" tabindex="-1">'+heading+'</h2>'+html;
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;$('#dialogTitle').focus({preventScroll:true});
  $$('nav button').forEach(b=>b.classList.toggle('active',b.dataset.act===(mode||'home')));
}
function closeSheet(){
  if(!sheet.open)return;
  sheet.close();
  $$('nav button').forEach(b=>b.classList.toggle('active',b.dataset.act==='home'));
  if(focusReturn?.isConnected)focusReturn.focus({preventScroll:true});
  focusReturn=null;
}
sheet.addEventListener('cancel',e=>{e.preventDefault();closeSheet()});
sheet.addEventListener('click',e=>{
  const r=sheet.getBoundingClientRect();
  if(e.target===sheet&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeSheet();
});

// The camera works in native map pixels. Controls and pins stay finger-sized.
let width=0,height=0,minZ=1,z=1,cx=770,cy=530,dest=0;
const markers=missions.map(m=>{
  const b=document.createElement('button');
  b.dataset.id=m.id;b.dataset.act='mission';
  b.style.setProperty('--color',m.color);$('#pins').append(b);
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))centerOn(m.id)});
  return b;
});
const signs=[
  [313,296,'Belmont Shore'],[157,715,'Belmont Pier'],[686,807,'Granada Beach'],
  [1135,892,'Rosie’s Dog Beach'],[1332,185,'Naples'],[867,479,'Ocean Blvd']
].map(([x,y,t])=>{
  const el=document.createElement('span');el.textContent=t;el.className=y>650?'sea':'';
  $('#labels').append(el);return{x,y,t,el};
});
for(let i=0;i<46;i++){
  const b=document.createElement('b');
  const x=(i*307+127)%1500, shore=596+x*.234;
  coord(b,x,shore+32+((i*53+3)%(Math.floor(985-shore))));
  b.style.animationDelay=-(i*1.36%3)+'s';$('#sparkles').append(b);
}
function drawMap(){
  cx=between(cx,width/(2*z),1536-width/(2*z));
  cy=between(cy,height/(2*z),1024-height/(2*z));
  const left=Math.round(width/2-cx*z),top=Math.round(height/2-cy*z);
  const X=x=>Math.round(left+x*z), Y=y=>Math.round(top+y*z);
  world.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+z+')';
  const phone=width<600;
  const used=[];
  for(const m of missions){
    const el=markers[m.id],x=X(m.x),y=Y(m.y);
    coord(el,x,y);
    el.classList.toggle('cut',x<14||x>width-14||y<43||y>height+15);
    const flag=el.querySelector('.flag');
    if(flag)flag.style.translate=between(0,60-x,width-60-x)+'px 0';
    if(!el.hidden)used.push([x,y-30,32,39]);
  }
  const x=X(790),y=Y(700);
  coord(cats,x,y);
  const hide=used.some(([px,py])=>Math.abs(x-px)<64&&Math.abs(y-20-py)<40);
  cats.hidden=hide;
  if(!hide)used.push([x,y-18,52,24]);
  const showRoute=!hide&&dest===0&&!markers[0].hidden&&status(0)!=='done';
  $('#route').style.display=showRoute?'':'none';
  if(showRoute)$$('#route path').forEach(p=>p.setAttribute('d','M '+(x-23)+' '+(y-2)+' Q '+X(677)+' '+Y(784)+' '+X(590)+' '+Y(684)));
  for(const {x:mx,y:my,t,el} of signs){
    const px=X(mx),py=Y(my),w=t.length*5;
    el.hidden=px<w+5||px>width-w-5||py<15||py>height-16||
      (phone&&py>height-112)||(px<260&&py<150)||(mx===867&&z<1.18)||
      used.some(([ux,uy,uw,uh])=>Math.abs(px-ux)<uw+w&&Math.abs(py-uy)<uh+11);
    if(!el.hidden){coord(el,px,py);used.push([px,py,w,15])}
  }
  $('[data-act="in"]').disabled=z>=minZ*3.8-.001;
  $('[data-act="out"]').disabled=z<=minZ+.001;
}
function recenter(){
  width=camera.clientWidth;height=camera.clientHeight;
  minZ=Math.max(width/1536,height/1024,.48);
  z=Math.max(minZ,width<600?Math.min(.86,width/508):.72);
  cx=width<600?770:768;cy=height<440?565:526;
  drawMap();
}
function centerOn(id){
  const m=missions[id];cx=m.x;cy=m.y-Math.min(60,height/10)/z;drawMap();
}
function zoomTo(scale,x=width/2,y=height/2){
  const next=between(scale,minZ,minZ*3.8);
  cx+=(x-width/2)*(1/z-1/next);cy+=(y-height/2)*(1/z-1/next);
  z=next;drawMap();
}
function zoom(step){zoomTo(z*step)}
const fingers=new Map();
let moved=false,origin,last,skipClick=0;
function gesture(){
  const [a,b]=[...fingers.values()];
  return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]:a;
}
const point=e=>[e.clientX-camera.getBoundingClientRect().left,e.clientY-camera.getBoundingClientRect().top];
camera.onpointerdown=e=>{
  if(e.button!==0)return;
  fingers.set(e.pointerId,point(e));last=gesture();
  if(fingers.size===1){moved=false;origin=last;skipClick=0}else moved=true;
};
window.addEventListener('pointermove',e=>{
  if(!fingers.has(e.pointerId))return;
  fingers.set(e.pointerId,point(e));const g=gesture();
  if(!moved&&Math.hypot(g[0]-origin[0],g[1]-origin[1])<6)return;
  moved=true;camera.classList.add('moving');
  cx-=(g[0]-last[0])/z;cy-=(g[1]-last[1])/z;
  if(g[2]&&last[2])zoomTo(z*g[2]/last[2],g[0],g[1]);else drawMap();
  last=g;
});
function release(e){
  if(!fingers.delete(e.pointerId))return;
  if(fingers.size)last=gesture();
  else{camera.classList.remove('moving');if(moved)skipClick=Date.now()+350}
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
window.addEventListener('blur',()=>{fingers.clear();camera.classList.remove('moving')});
camera.addEventListener('click',e=>{if(Date.now()<skipClick&&e.detail)e.stopPropagation()},true);
camera.addEventListener('wheel',e=>{e.preventDefault();zoomTo(z*Math.exp(-between(e.deltaY,-120,120)*.0025),...point(e))},{passive:false});
camera.onkeydown=e=>{
  const keys={ArrowUp:()=>cy-=65/z,ArrowDown:()=>cy+=65/z,ArrowLeft:()=>cx-=65/z,ArrowRight:()=>cx+=65/z,'+':()=>zoom(1.3),'=':()=>zoom(1.3),'-':()=>zoom(.76),Home:recenter};
  if(Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]();drawMap()}
};
new ResizeObserver(recenter).observe(camera);
function nextPin(){
  const ok=m=>filter==='all'||m.category===filter;
  if(picked!==null&&ok(missions[picked])&&status(picked)!=='done')return picked;
  for(const stage of ['ready','waiting','found','new']){
    const found=missions.find(m=>ok(m)&&status(m.id)===stage);
    if(found)return found.id;
  }
  return null;
}
function render(){
  const s=stats();dest=nextPin();
  world.classList.toggle('lit',status(1)==='done');
  $('#xp').textContent=state.xp+' XP';
  $('#xpBar').style.width=s.into*2+'%';$('#level').textContent='Lv. '+s.level;
  $('#fixed').textContent=s.done+'/12 fixed';
  $('#segments').innerHTML=missions.map((_,i)=>'<span class="'+(i<s.done?'ok':'')+'"></span>').join('');
  $('#count').textContent=12-s.done;$('#unread').hidden=!s.canShip;
  $('#week').textContent='Week '+state.week;
  $('[data-act="filter"]').classList.toggle('on',filter!=='all');
  for(const m of missions){
    const el=markers[m.id],st=status(m.id);
    el.hidden=filter!=='all'&&filter!==m.category;
    el.className='pin '+st+(m.id===dest?' target':'');
    el.title=el.ariaLabel=m.title+' · '+m.place+' · '+statusLabel[st];
    el.innerHTML='<span class="head">'+sprite(st==='done'?'tick':m.icon)+'</span>'+
      (st==='waiting'||st==='ready'?'<span class="stamp">'+(st==='waiting'?icon('clock'):'!')+'</span>':'')+
      (m.id===dest&&!s.discovered&&m.id===0?'<span class="flag">Start here!</span>':'');
  }
  let text,sub,img,tag,btn,act;
  if(dest!==null){
    const m=missions[dest],st=status(dest);
    text=m.title;sub=m.place+' · '+(st==='new'?'+':'')+m.total+' XP';tag=st==='new'?'Next mission':{found:'In progress',ready:'Ready to verify',waiting:'Repair pending'}[st];
    img=badge(m.icon,m.color);btn={new:'Start',found:'Play',ready:'Verify',waiting:'View'}[st];act='mission';
  }else if(filter!=='all'){
    text='Area cleared';sub='Show all categories';tag=categories[filter].label;
    img=badge('tick','#99ecc4');btn='All';act='clear';
  }else{
    text=s.canShip?'Ship the update':'Coast is clear!';sub='12 missions complete';tag='Belmont Shore';
    img=badge('star','#ffdd75');btn='Notes';act='notes';
  }
  $('#hint').innerHTML='<button class="brief panel" data-act="'+act+'" data-id="'+dest+'">'+img+'<span class="stack"><span class="over">'+tag.toUpperCase()+'</span><strong class="pixel">'+text+'</strong><small>'+sub+'</small></span><span class="play">'+btn+'</span></button>';
  drawMap();
}

// All simulation changes pass through the rules before they are saved.
function change(id,what){
  const old=stats();
  if(!Game.apply(state,id,what))return false;
  picked=null;save();render();
  return old;
}
function openMission(id,locate=true){
  const m=missions[id];if(!m)return;
  if(filter!=='all'&&m.category!==filter){filter='all';render()}
  if(locate)centerOn(id);
  let fresh=false;
  if(status(id)==='new')fresh=!!change(id,'discover');
  const st=status(id);
  const lead='<div class="row">'+badge(st==='done'?'tick':m.icon,st==='done'?'#90efb9':m.color,true)+
    '<div><h3>'+m.place+'</h3><small>'+m.label+' · '+m.total+' XP total</small></div></div>';
  const ticket='<strong>Demo ticket #LB-'+(401+id)+'</strong>';
  let body='',tag=st==='done'?'Mission complete':m.kind==='fix'?'Hotfix':'City repair · Simulation';
  if(st==='found'){
    body=(fresh?'<div class="spread"><strong class="green">Bug discovered</strong>'+pill('+5 XP','xp')+'</div>':'')+'<p>'+m.story+'</p>';
    if(m.kind==='fix'){
      if(Array.isArray(m.task)){
        body+='<div class="group">'+m.task.map((t,i)=>action('answer',t,'alt',i)).join('')+'</div><small id="score" role="status">Choose the right location for +15 XP.</small>';
      }else{
        body+='<div class="hunt '+(m.category==='green'?'aqua':'')+'">'+[1,2,3].map(n=>'<button aria-label="'+m.task+' '+n+'" data-act="collect">'+sprite(m.task)+'</button>').join('')+'</div><div class="spread"><strong id="score" aria-live="polite">0 of 3</strong>'+pill('+15 XP','xp')+'</div>';
      }
    }else{
      body+='<div class="card">'+(m.kind==='follow'?ticket+'<small>Ticket open · No duplicate report needed.</small>':'<strong>Simulated report</strong><small>Stays in this game. Nothing goes to the city.</small>')+'</div>'+
        (m.kind==='follow'?action('follow','Follow ticket'):action('report','Simulate report · +10 XP'));
    }
  }else if(st==='waiting'){
    body+='<div class="card">'+ticket+'<h3>Repair in progress</h3><p>Skip ahead one game week to see what the crew fixed. This advances every pending repair.</p></div>'+
    action('advance','Advance one week','gold',id)+link('close','Keep exploring');
  }else if(st==='ready'){
    body+='<div class="card good">'+ticket+'<h3>Ready to verify</h3><p>'+m.task+'</p></div>'+action('verify','Verify repair · +20 XP');
  }else{
    body+='<div class="card good"><strong>Fixed · '+m.total+' XP earned</strong><p>'+m.note+'</p></div>'+action('notes','View patch notes');
  }
  if(st==='found'||st==='ready')body+=link('locate','Show on map',id);
  pop(tag,m.title,lead+body,'list');
  $('#content').dataset.mission=id;
}
function finish(id,method){
  const m=missions[id],old=change(id,method);if(!old)return;
  happy();burst();
  const s=stats();
  const earned=s.patches.map((p,i)=>p.earned&&!old.patches[i].earned?'<div class="card row">'+medal(i)+'<div><small>Patch unlocked</small><h3>'+p.name+'</h3></div></div>':'').join('');
  const next=s.canShip?action('notes','Review patch notes'):dest!==null?action('locate','Locate next mission','',dest):action('list','See all missions');
  pop('Belmont Shore · '+s.done+'/12 fixed',method==='fix'?'Hotfix complete!':'Repair verified!',
    '<div class="row">'+badge('tick','#98e7ae',true)+'<div><h3 class="green">+'+(method==='fix'?15:20)+' XP</h3><p>'+m.note+'</p></div></div>'+
    earned+(s.level>old.level?'<strong>Level up! You’re now level '+s.level+'.</strong>':'')+
    (s.done===12?'<p>Every pin is green. Even the cats look impressed.</p>':'')+next+link('close','Back to map'));
}
function weekly(id){
  if(!change(null,'advance'))return;
  if(id!==null&&status(id)==='ready')openMission(id);
  else{listMode='active';list()}
}
function timePanel(){
  const s=stats();
  pop('Simulation','Week '+state.week,
    '<div class="card"><h3>'+s.waiting+' in repair · '+s.ready+' to verify</h3><p>'+(s.waiting?'Advance the clock to finish every pending crew repair. Verify each fix to collect XP.':'Follow an existing ticket or simulate a report to advance the clock. One tap skips a whole week.')+'</p></div>'+
    (s.waiting?action('advance','Advance one week','gold'):'')+action('list','Browse missions','alt'));
}
function list(){
  const visible=missions.filter(m=>listMode==='open'?status(m.id)!=='done':listMode==='done'?status(m.id)==='done':['found','waiting','ready'].includes(status(m.id)));
  const tabs=[['open','Open'],['active','In progress'],['done','Fixed']].map(([k,v])=>'<button data-act="tab" data-value="'+k+'" class="'+(k===listMode?'on':'')+'">'+v+'</button>').join('');
  pop('Belmont Shore · '+stats().done+' of 12 fixed','Missions',
    '<div class="tabs">'+tabs+'</div><div class="group">'+(visible.map(m=>
    '<button class="legend" data-act="mission" data-id="'+m.id+'">'+badge(m.icon,m.color)+'<span class="desc"><strong>'+m.title+'</strong><small>'+m.place+' · '+m.total+' XP</small></span>'+pill(statusLabel[status(m.id)])+'</button>').join('')||
    '<p class="empty">'+(listMode==='open'?'All 12 missions are fixed. Nice work!':listMode==='active'?'Start a mission from the map to track it here.':'Complete a mission to see it here.')+'</p>')+'</div>','list');
}
function filterPanel(){
  pop('Map options','Filter pins','<div class="group">'+[['all',{label:'All missions',icon:'star',color:'#ffdc7b'}],...Object.entries(categories)].map(([k,c])=>
    '<button data-act="show" data-value="'+k+'" class="legend '+(filter===k?'on':'')+'">'+badge(c.icon,c.color)+'<span class="desc">'+c.label+'<small>'+missions.filter(m=>(k==='all'||m.category===k)&&status(m.id)!=='done').length+' open</small></span>'+(filter===k?'<i>'+icon('check')+'</i>':'')+'</button>').join('')+'</div>'+
    '<div class="pair">'+action('out','Zoom out','alt')+action('in','Zoom in','alt')+'</div>');
}
function patches(){
  const s=stats(),count=a=>a.filter(v=>v.earned).length;
  const draw=(p,b)=>'<div class="prize '+(p.earned?'':'locked')+'">'+b+'<div><strong>'+p.name+'</strong><small>'+p.detail+'</small></div><i aria-label="'+(p.earned?'Unlocked':'Locked')+'">'+icon(p.earned?'check':'lock')+'</i></div>';
  pop('Collection · '+count(s.patches)+'/3','Patches',
    '<div class="group">'+s.patches.map((p,i)=>draw(p,medal(i))).join('')+'</div>'+
    '<div class="spread"><h3>Achievements</h3>'+pill(count(s.achievements)+'/10')+'</div>'+
    '<div class="group">'+s.achievements.map(p=>draw(p,badge('star','#ffe393'))).join('')+'</div>','patches');
}
function notes(shipped=false){
  const s=stats(),num=state.releases.length;
  const lines=ids=>ids.map(id=>'<p>'+missions[id].note+'</p>').join('<hr>');
  const draft=s.unshipped.length?'<div class="card"><h3>Long Beach v0.'+(num+1)+' · Draft</h3>'+lines(s.unshipped)+'</div>':'';
  const ready=s.canShip?action('ship','Ship Long Beach v0.'+(num+1),'gold')+'<small>Shipping saves this release in your game only.</small>':
  (s.done===12?'<p>All 12 fixes shipped. Belmont Shore is up to date!</p>':'<p>'+(num?'Your next fix will start a new release.':'Fix two neighborhood bugs to ship your first release. '+s.done+' of 2 complete.')+'</p>'+action('list','Browse missions'));
  const history=state.releases.slice().reverse().map(r=>'<div class="card good"><div class="spread"><h3>Long Beach '+r.version+'</h3>'+pill('Week '+r.week)+'</div>'+lines(r.ids)+link('copy',icon('copy')+' Copy notes',state.releases.indexOf(r))+'</div>').join('');
  pop('Release log · '+num+' shipped',shipped?'Release shipped!':'Patch notes',draft+ready+history,'notes');
}
async function copyNotes(id){
  const r=state.releases[id];
  const text='Humanity Patch · Long Beach '+r.version+' (simulation)\n'+r.ids.map(i=>'• '+missions[i].note).join('\n');
  try{await navigator.clipboard.writeText(text);$('[data-act="copy"][data-id="'+id+'"]').textContent='Copied!'}
  catch{
    pop('Local release','Copy notes','<p>Select the text below to copy it.</p><textarea rows="8" readonly aria-label="Patch notes"></textarea>'+action('notes','Back to patch notes'));
    $('textarea').value=text;$('textarea').select();
  }
}
function profile(){
  const s=stats();
  pop('Player profile','Alex','<div class="row"><i class="portrait" style="width:74px">'+sprite('face')+'</i><div><h3>Level '+s.level+' · '+s.title+'</h3><p>'+state.xp+' XP · '+(50-s.into)+' to next level</p><span class="track"><span style="display:block;height:100%;background:var(--mint);width:'+s.into*2+'%"></span></span></div></div>'+
    '<div class="card"><div class="spread">Bugs discovered <b>'+s.discovered+'/12</b></div><div class="spread">Hotfixes <b>'+s.fixed+'</b></div><div class="spread">Repairs verified <b>'+s.verified+'</b></div><div class="spread">Releases shipped <b>'+state.releases.length+'</b></div></div>'+
    '<small>'+(persistent?'Progress saves in this browser on this device.':'Storage is unavailable. Progress lasts until you close or refresh this page.')+'</small>'+
    action('patches','View collection')+action('help','How to play','alt')+link('reset','Reset demo'));
}
function help(){
  pop('Humanity Patch · Demo v0.1','How to play',
    '<p>The world has bugs. Let’s fix a few.</p><div class="card"><strong>1. Find a bug</strong><p>Tap a map pin to discover a mission and earn 5 XP. Try Beach cleanup first.</p><strong>2. Patch the neighborhood</strong><p>Finish a hotfix for 15 XP. For bigger jobs, follow a ticket or simulate a report. Fast-forward a week and verify the repair for 20 XP.</p><strong>3. Ship an update</strong><p>Once you’ve fixed two bugs, open Patch notes and ship your first release.</p></div>'+
    '<p>Drag to explore, pinch or scroll to zoom, and tap the crosshair to recenter. Tap the cats for moral support.</p>'+
    '<small>Illustrated map and fictional missions. No GPS, real requests or submissions. Tickets and releases stay in this game.</small>'+action('history','Long Beach city archive','alt')+action('close','Back to map'));
}
function cityArchive(){
  const entry=(title,text,url,source)=>'<div class="card"><h3>'+title+'</h3><p>'+text+'</p><a href="'+url+'" rel="noopener noreferrer" target="_blank">'+source+'</a></div>';
  pop('Read-only · City of Long Beach','City archive',
    '<p>These records show how Belmont Shore has changed. The missions and repair times in the game are fictional.</p>'+
    entry('Rosie’s Dog Beach · 2003','Long Beach dates its off-leash beach back to 2003. The city describes 4.1 acres between Granada and Roycroft avenues.','https://longbeach.legistar.com/LegislationDetail.aspx?ID=6283965&GUID=418EAAB3-2889-4066-8C91-19E64F1F1ABA','City Council file 23-0769')+
    entry('Beach path · 2014','The council authorized design and bidding for a separate pedestrian path. The plans also called for a new ramp east of Belmont Pier.','https://longbeach.legistar.com/LegislationDetail.aspx?ID=1933471&GUID=01ECDBC7-CBE8-41C4-9A26-94E67180CF91','City Council file 14-0798')+
    entry('Second Street · 2017','A proposal for the medians between Livingston Drive and Bay Shore Avenue included new landscaping and irrigation.','https://longbeach.legistar.com/LegislationDetail.aspx?ID=3048131&GUID=E9CC8F08-B3C3-483A-8A6F-000780A1C246','City Council file 17-0407')+
    '<a href="https://data.longbeach.gov/explore/assets/service-requests/" target="_blank" rel="noopener noreferrer">Explore Go Long Beach service requests</a>'+action('help','How to play','alt'));
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]');if(!b||b.disabled)return;
  const act=b.dataset.act,val=b.dataset.value,id=b.dataset.id?Number(b.dataset.id):null;
  const current=Number($('#content').dataset.mission);
  switch(act){
    case 'home':closeSheet();filter='all';picked=null;recenter();render();break;
    case 'close':closeSheet();break;
    case 'list':listMode=stats().done===12?'done':'open';list();break;
    case 'tab':listMode=val;list();break;
    case 'mission':openMission(id);break;
    case 'collect':{
      b.disabled=true;b.innerHTML=sprite('tick');
      const n=$$('.hunt button:disabled').length;
      $('#score').textContent=n+' of 3';
      if(n===3)finish(current,'fix');break;
    }
    case 'answer':
      if(id===(current===2?0:1))finish(current,'fix');
      else{b.disabled=true;b.style.opacity='.55';$('#score').textContent='That pin would send people into the water. Try again.'}break;
    case 'locate':closeSheet();filter='all';picked=id;centerOn(id);render();break;
    case 'follow':case 'report':if(change(current,act))openMission(current,false);break;
    case 'advance':weekly(id);break;
    case 'verify':finish(current,'verify');break;
    case 'time':timePanel();break;
    case 'notes':notes();break;
    case 'copy':copyNotes(id);break;
    case 'ship':if(change(null,'ship')){happy();notes(true);burst()}break;
    case 'patches':patches();break;
    case 'profile':profile();break;
    case 'help':help();break;
    case 'history':cityArchive();break;
    case 'cats':happy();notice(['Two paws up!','The team requests snacks.','Quality control says meow.'][Math.floor(Math.random()*3)]);break;
    case 'filter':filterPanel();break;
    case 'clear':case 'show':
      filter=val||'all';picked=null;closeSheet();recenter();render();if(filter!=='all')centerOn(dest??missions.find(x=>x.category===filter).id);break;
    case 'in':case 'out':closeSheet();zoom(act==='in'?1.32:1/1.32);break;
    case 'center':picked=null;filter='all';recenter();render();break;
    case 'reset':pop('Reset progress','Start over?','<p>This clears your XP, patches, releases and mission history for this demo in this browser.</p>'+action('profile','Keep progress')+action('confirmReset','Reset demo','danger'));break;
    case 'confirmReset':state=Game.fresh();save();filter='all';picked=null;closeSheet();recenter();render();notice('Welcome back to week 1');break;
  }
});
recenter();render();
if(!persistent)notice('Progress will last for this session only.');
