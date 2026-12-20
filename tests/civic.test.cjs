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
