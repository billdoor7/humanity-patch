// The same feed parsing, location and local journal rules run in Node tests and in the browser.
(function () {
  'use strict';
  const portal='https://data.longbeach.gov';
  const endpoint=portal+'/api/explore/v2.1/catalog/datasets/service-requests/records';
  const addressAPI='https://services.arcgis.com/RmCCgQtiZLDCtblq/ArcGIS/rest/services/eGIS_Addressing_ADDRESS_POINTSv2/FeatureServer/0/query';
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
  // Only use the raw endpoint for fetching data inside the record view.
  const allRequests='https://golongbeach.my.site.com/s/public-requests?language=en_US';
  function caseLink(n){
    if(typeof n!=='string'||!/^\d{5,15}$/.test(n))throw new Error('Invalid case number');
    return apiURL("casenumber='"+n+"'",1);
  }
  const days=n=>Number.isFinite(n)&&n>=0?n:null;
  function recordFacts(m,format){
    const rows=[['Case number','#'+m.id],['Reported',format(m.created)]];
    if(m.closed)rows.push(['Closed',format(m.closed)]);
    if(m.daysToClose!=null)rows.push(['Days to close',m.daysToClose]);
    if(active(m.status)&&m.ageOpen!=null)rows.push(['Days open',m.ageOpen]);
    if(m.subtype)rows.push(['Issue',m.subtype]);
    if(m.operator)rows.push(['Operator',m.operator]);
    if(m.observedTime)rows.push(['Observed',m.observedTime]);
    if(m.district)rows.push(['Council district',m.district]);
    if(m.zip)rows.push(['ZIP code',m.zip]);
    rows.push(['Coordinates',m.lat.toFixed(6)+', '+m.lon.toFixed(6)]);
    return rows;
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
      ageOpen:days(r.age_open),daysToClose:days(r.days_to_close),
      observedTime:typeof r.observed_time==='string'?r.observed_time.slice(0,80):'',
      operator:String(r.escooter_operator_c||'').slice(0,55),subtype:String(r.escooter_issue_c||'').slice(0,90)};
  }
  function forum(r){
    if(!r||!validPoint(r)||!/^[a-z0-9]+$/.test(r.id)||typeof r.url!=='string'||!r.url.startsWith('https://www.reddit.com/r/longbeach/comments/'+r.id+'/'))return null;
    return {key:'f'+r.id,id:r.id,forum:r.forum,title:r.title,kind:issueKind(r.title),lat:r.lat,lon:r.lon,place:r.place,
      summary:r.summary,status:'Unverified',created:r.date+'T12:00:00-08:00',url:r.url};
  }
  function merge(groups){
    const records=new Map();
    for(const rows of groups)for(const r of rows)if(r)records.set(r.key,r);
    return [...records.values()].sort((a,b)=>Date.parse(b.created)-Date.parse(a.created));
  }
  // Only the house number and city are used in the request. Match the street locally.
  function parseAddress(input){
    if(!/^\s*\d{1,6}\s+/.test(input))return null;
    const clean=input.toUpperCase().trim().replace(/[.']/g,'').replace(/[, ]+(?:#|UNIT\b|APT\b|SUITE\b).*$/,'')
      .replace(/[, ]+908\d{2}(?:-\d{4})?$/,'').replace(/[, ]+(?:CA|CALIFORNIA)$/,'')
      .replace(/[, ]+LONG BEACH$/,'').replace(/,$/,'').trim();
    const m=clean.match(/^(\d{1,6})\s+(.+)$/);
    return m?{number:m[1],street:normalize(m[2])}:null;
  }
  function normalize(s){
    const short={WEST:'W',EAST:'E',SOUTH:'S',NORTH:'N',BOULEVARD:'BLVD',STREET:'ST',AVENUE:'AVE',ROAD:'RD',
      COURT:'CT',LANE:'LN',PLACE:'PL',DRIVE:'DR',HIGHWAY:'HWY',PARKWAY:'PKWY',TERRACE:'TER',CIRCLE:'CIR',
      FIRST:'1ST',SECOND:'2ND',THIRD:'3RD',FOURTH:'4TH',FIFTH:'5TH',SIXTH:'6TH',SEVENTH:'7TH',EIGHTH:'8TH',NINTH:'9TH'};
    return String(s||'').toUpperCase().replace(/[.']/g,'').trim().split(/\s+/).map(t=>short[t]||t).join(' ');
  }
  function addressURL(input){
    const addr=parseAddress(input);
    if(!addr||!addr.street)return null;
    return addressAPI+'?'+new URLSearchParams({where:"LegalComm='LONG BEACH' AND Number='"+addr.number+"'",
      outFields:'Number,StreetName,PreDirAbbr,PostTypeAbbr,ZipCode',returnGeometry:true,outSR:4326,f:'json'});
  }
  function candidates(json,input){
    const addr=parseAddress(input);
    if(!addr)return [];
    const found=[];
    for(const row of json?.features||[]){
      const a=row?.attributes, p={lat:row?.geometry?.y,lon:row?.geometry?.x};
      if(!validPoint(p)||a?.Number!==addr.number||!a.StreetName)continue;
      const name=a.StreetName,dir=a.PreDirAbbr,type=a.PostTypeAbbr;
      const join=(...parts)=>parts.filter(Boolean).join(' ');
      const variants=[join(dir,name,type),join(dir,name),join(name,type),name].map(normalize);
      const rank=variants.indexOf(addr.street);
      if(rank<0)continue;
      const address=join(a.Number,dir,name,type)+', Long Beach'+(a.ZipCode?' '+a.ZipCode:'');
      if(!found.some(r=>r.address===address))found.push({...p,address,rank});
    }
    return found.sort((a,b)=>a.rank-b.rank).slice(0,8);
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
  const lib={addressURL,candidates,portal,endpoint,caseLink,recordFacts,allRequests,filters,apiURL,active,validPoint,ticket,forum,merge,center,sampleTime,
    miles,tags,checks,journalScore,classify};
  if(typeof module!=='undefined')module.exports=lib;else window.Civic=lib;
})();
