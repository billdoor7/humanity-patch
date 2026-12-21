'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../dist/civic.js');
const records = require('../dist/city-snapshot.json');
const posts = require('../dist/forums.json');
const city = records.map(r=>C.ticket(r,C.sampleTime));
const forums = posts.map(C.forum);
const all = C.merge([city,forums]);

test('Backup records cover nine districts with original IDs and coordinates',()=>{
  assert.equal(city.length,30);
  assert.equal(new Set(city.map(m=>m.district)).size,9);
  assert.equal(new Set(city.map(m=>m.key)).size,30);
  for(const [i,item] of city.entries()){
    assert.ok(C.validPoint(item));
    assert.equal(item.id,records[i].casenumber);
    assert.equal(item.lat,records[i].geolocation.lat);
    assert.equal(item.lon,records[i].geolocation.lon);
    assert.equal(item.asOf,C.sampleTime);
    assert.equal(item.forum,undefined);
  }
  assert.equal(city[0].id,'00376177');
  assert.match(new URL(C.caseLink(city[0].id)).searchParams.get('where'),/casenumber='00376177'/);
});

test('Rejects unrelated categories, bad locations, malformed cases and forum links',()=>{
  for(const patch of [{type:'Sensitive request'},{casenumber:'abc'},{geolocation:null},
    {geolocation:{lat:39,lon:-118.14}},{createddate:'?'}]){
    assert.equal(C.ticket({...records[0],...patch}),null);
  }
  assert.equal(C.forum({...posts[0],url:'https://example.com/'}),null);
  assert.equal(C.forum({...posts[0],lat:0}),null);
});

test('Forum sources and personal observations never count as official city statuses',()=>{
  assert.equal(forums.length,10);
  assert.ok(forums.every(m=>m.forum && m.status==='Unverified' && m.url.includes(m.id)));
  assert.equal(all.length,city.length+forums.length);
  assert.equal(C.classify(all,'forum','all').length,forums.length);
  assert.equal(C.classify(all,'city','all').length,city.length);
  const closed={...city[0],status:'Closed Referred'};
  const updated=C.merge([all,[closed]]);
  assert.equal(updated.length,all.length);
  assert.ok(!C.classify(updated,'active','all').some(x=>x.key===closed.key));
  assert.ok(C.classify(updated,'closed','all').some(x=>x.key===closed.key));
  assert.ok(C.classify(updated,'open','all').every(m=>!m.forum&&C.active(m.status)));
});

test('Home lookup sends only house number and city and matches the street locally',()=>{
  const input='411 West Ocean Boulevard, Long Beach, CA 90802';
  const url=new URL(C.addressURL(input));
  assert.equal(url.hostname,'services.arcgis.com');
  assert.equal(url.searchParams.get('where'),"LegalComm='LONG BEACH' AND Number='411'");
  assert.ok(!url.href.toLowerCase().includes('ocean'));
  assert.equal(C.addressURL('Ocean Blvd'),null);
  assert.equal(C.addressURL("411' OR 1=1"),null);
  const match={attributes:{Number:'411',StreetName:'Ocean',PreDirAbbr:'W',PostTypeAbbr:'Blvd',ZipCode:'90802'},
    geometry:{x:-118.195884,y:33.767743}};
  const east={...match,attributes:{...match.attributes,PreDirAbbr:'E'}};
  const data={features:[match,match,east,{...match,geometry:{y:34,x:-118.1}}]};
  const result=C.candidates(data,input);
  assert.equal(result.length,1);
  assert.equal(result[0].address,'411 W Ocean Blvd, Long Beach 90802');
  assert.equal(C.candidates(data,'411 Ocean Blvd').length,2);
  assert.equal(C.candidates(data,'411 West Ocean Blvd Apt 42').length,1);
  assert.equal(C.candidates(data,'411 Main St').length,0);
  const lb={...match,attributes:{...match.attributes,StreetName:'Long Beach',PreDirAbbr:null}};
  assert.equal(C.candidates({features:[lb]},'411 Long Beach Blvd, Long Beach').length,1);
  const near=C.classify(all,'all','all',city[0],0.5);
  assert.ok(near.includes(city[0])&&near.length<all.length);
  assert.ok(near.every(m=>C.miles(city[0],m)<=0.5));
});

test('Following, un-following and updating a check award discovery and check XP once',()=>{
  const entry={item:city[0],discovered:true,star:true};
  const journal={[city[0].key]:entry};
  assert.deepEqual(C.journalScore(journal),{seen:1,checked:0,stars:1,xp:5});
  entry.star=false;
  for(const observed of C.checks){
    entry.observed=observed;
    assert.deepEqual(C.journalScore(journal),{seen:1,checked:1,stars:0,xp:20});
  }
  assert.equal(city[0].status,records[0].status);
});

test('City records show service dates, durations including zero and exact case identity',()=>{
  const raw={...records[0],age_open:0,days_to_close:null};
  const rows=m=>Object.fromEntries(C.recordFacts(m,t=>t));
  const active=rows(C.ticket(raw,C.sampleTime));
  assert.equal(active['Days open'],0);
  assert.equal(active['Case number'],'#'+raw.casenumber);
  assert.equal(active.Reported,raw.createddate);
  assert.equal(active['ZIP code'],raw.zipcode_c);
  assert.equal(active['Council district'],'6');
  assert.equal(active.Coordinates,'33.791717, -118.179282');
  assert.ok(!('Days to close' in active));
  assert.ok(!('Days open' in rows(city[0])));
  const other=rows(C.ticket({...raw,status:'Closed',closeddate:C.sampleTime,days_to_close:0},C.sampleTime));
  assert.equal(other['Days to close'],0);
  assert.equal(other.Closed,C.sampleTime);
  assert.ok(!('Days open' in other));
  const scooter=rows(C.ticket({...raw,type:'E-Scooter',escooter_issue_c:'Obstruction',
    escooter_operator_c:'Operator A',observed_time:'14:00'},C.sampleTime));
  assert.equal(scooter.Issue,'Obstruction');
  assert.equal(scooter.Operator,'Operator A');
  assert.equal(scooter.Observed,'14:00');
});

test('The reader fetches only valid case numbers and uses the public city forms for visitors',()=>{
  const fs=require('node:fs'),path=require('node:path');
  const src=name=>fs.readFileSync(path.join(__dirname,'../dist',name),'utf8');
  assert.throws(()=>C.caseLink("12345' OR true"));
  assert.throws(()=>C.caseLink(undefined));
  assert.equal(C.allRequests,'https://golongbeach.my.site.com/s/public-requests?language=en_US');
  assert.match(src('index.html'),/<a href="https:\/\/golongbeach\.my\.site\.com\/s\/\?language=en_US" id="report"[^>]*rel="noopener noreferrer"/);
  assert.match(src('city.js'),/button\('record'/);
  assert.match(src('city.js'),/getJSON\(C\.caseLink\(m\.id\)/);
  assert.doesNotMatch(src('city.js'),/ext\(C\.caseLink/);
});
