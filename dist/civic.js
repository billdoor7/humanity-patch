// The same feed parsing, location and local journal rules run in Node tests and in the browser.
(function () {
  'use strict';
  const portal='https://data.longbeach.gov';
  const endpoint=portal+'/api/explore/v2.1/catalog/datasets/service-requests/records';
  const addressAPI='https://gis.longbeach.gov/fed/rest/services/Locators/CLB_AddressPoints_WGS/GeocodeServer/findAddressCandidates';
  const sampleTime='2026-12-20T23:00:00Z';
  const center={lat:33.801,lon:-118.165};
  const active=s=>['New','In Progress'].includes(s);
  const publicType=/^(graffiti|dumped items|trash & debris|street repair|sidewalk repair|vegetation|tree maintenance|park maintenance|light|damaged drinking fountain|running water|shoes on a utility wire|e-scooter|pothole|street light|traffic signal|street signs?|storm drain|beach maintenance|bike lane|curb repair|illegal dumping|damaged signs?|water leak|street sweeping)$/i;
  function validPoint(p){
    return !!p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&p.lat>=33.705&&p.lat<=33.889&&p.lon>=-118.259&&p.lon<=-118.055;
  }
  function miles(a,b){
    const rad=Math.PI/180;
    const d=Math.sin((a.lat-b.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lon-b.lon)*rad/2)**2;
    return 7917.6*Math.asin(Math.sqrt(d));
  }
  function issueKind(text){
    if(/tree|vegetation|park maintenance|landscap/i.test(text))return 'green';
    if(/concer|crossing|access|sidewalk|repair|pothole|pavement|traffic/i.test(text))return 'roads';
    if(/trash|dump|litter|debris/i.test(text))return 'trash';
    if(/graffiti/i.test(text))return 'paint';
    if(/water|fountain/i.test(text))return 'water';
    return 'utilities';
  }
  const tags={green:['Parks & trees','leaf','#96e7a7'],roads:['Streets & walks','cone','#ffc47c'],
    trash:['Trash & litter','bin','#ff998a'],paint:['Graffiti','paint','#c6b2ff'],
    water:['Water','water','#94dbfa'],utilities:['Lights & other','lamp','#ffda59']};
  function apiURL(where,limit=100,order='createddate DESC'){
    const params=new URLSearchParams({where:'geolocation IS NOT NULL AND ('+where+')',order_by:order,limit});
    return endpoint+'?'+params;
  }
  const filters=[
    ["status IN ('New','In Progress')",100],
    ["status IN ('New','In Progress') AND type IN ('Street Repair','Sidewalk Repair','Light','Park Maintenance','Vegetation','Tree Maintenance','Damaged Drinking Fountain','Running Water')",90],
    ["status IN ('Closed','Closed Referred')",60,'closeddate DESC']
  ];
  function caseLink(n){
    return apiURL("casenumber='"+n+"'",1);
  }
  function ticket(r,asOf){
    if(!r||typeof r.casenumber!=='string'||!/^\d{5,15}$/.test(r.casenumber)||!publicType.test(r.type)||
       !validPoint(r.geolocation)||!Number.isFinite(Date.parse(r.createddate))||typeof r.status!=='string'||!r.status.trim())return null;
    const district=String(r.citydistrict_c||'').match(/^(?:CD\s*)?([1-9])$/i)?.[1]||'';
    const zip=/^908\d\d$/.test(r.zipcode_c)?String(r.zipcode_c):'';
    return {key:'c'+r.casenumber,id:r.casenumber,title:r.type,kind:issueKind(r.type),
      lat:r.geolocation.lat,lon:r.geolocation.lon,district,zip,
      place:[district?'District '+district:'Long Beach',zip].filter(Boolean).join(' · '),
      status:r.status.slice(0,60),created:r.createddate,closed:r.closeddate||null,asOf,
      operator:String(r.escooter_operator_c||'').slice(0,55),subtype:String(r.escooter_issue_c||'').slice(0,90)};
  }
  function forum(r){
    if(!r||!validPoint(r)||!/^[a-z0-9]+$/.test(r.id)||!r.url.startsWith('https://www.reddit.com/r/longbeach/comments/'+r.id+'/'))return null;
    return {key:'f'+r.id,id:r.id,forum:r.forum,title:r.title,kind:issueKind(r.title),lat:r.lat,lon:r.lon,place:r.place,
      summary:r.summary,status:'Unverified',created:r.date+'T12:00:00-08:00',url:r.url};
  }
  function merge(groups){
    const records=new Map();
    for(const rows of groups)for(const r of rows)if(r)records.set(r.key,r);
    return [...records.values()].sort((a,b)=>Date.parse(b.created)-Date.parse(a.created));
  }
  function candidates(json){
    const found=[];
    for(const c of json?.candidates||[]){
      const p={lat:c.location?.y,lon:c.location?.x};
      if(!validPoint(p)||!c.address||c.score<70||found.some(r=>miles(r,p)<0.003))continue;
      found.push({...p,address:c.address.slice(0,140),score:c.score});
    }
    return found;
  }
  function addressURL(input){
    const q=input.trim().replace(/(?:,?\s+908\d{2}(?:-\d{4})?)?$/i,'').replace(/,?\s+(?:ca|california)$/i,'').replace(/,?\s+long beach$/i,'').replace(/,\s*$/,'');
    return addressAPI+'?'+new URLSearchParams({SingleLine:q,maxLocations:5,outSR:4326,f:'json'});
  }
  const checks=['Still there','Looks resolved','Unsure'];
  function journalScore(journal){
    let stars=0,seen=0,checked=0;
    for(const entry of Object.values(journal)){
      if(!entry||!entry.item)continue;
      if(entry.star)stars++;
      if(entry.discovered)seen++;
      if(checks.includes(entry.observed))checked++;
    }
    return {stars,seen,checked,xp:5*seen+15*checked};
  }
  function classify(items,source,kind,home,radius){
    return items.filter(item=>(source==='all'||(source==='active'&&(item.forum||active(item.status)))||
      (source==='open'&&!item.forum&&active(item.status))||(source==='closed'&&!item.forum&&!active(item.status))||
      (source==='forum'&&item.forum)||(source==='city'&&!item.forum))&&
      (kind==='all'||kind===item.kind)&&(!radius||home&&miles(home,item)<=radius));
  }
  const lib={addressURL,candidates,portal,endpoint,caseLink,filters,apiURL,active,validPoint,ticket,forum,merge,center,sampleTime,
    miles,tags,checks,journalScore,classify};
  if(typeof module!=='undefined')module.exports=lib;else window.Civic=lib;
})();
