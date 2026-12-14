import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import worker from './worker.mjs';
import { periodValue, languageValue, periodWindow, periodChange } from './analytics-periods.mjs';

await import('../assets/outbound-hosts.js');
const policy=globalThis.CR_WIKI_OUTBOUND_POLICY;
const index=JSON.parse(fs.readFileSync('dist/search-index.json','utf8'));

test('outbound classifier accepts configured roots and their real subdomains only',()=>{
  const expected={
    'curseforge.com':'curseforge','www.curseforge.com':'curseforge','curseforge.com.attacker.invalid':'external','notcurseforge.com':'external',
    'discord.com':'discord','cdn.discord.com':'discord','discord.gg':'discord','discord.gg.attacker.invalid':'external',
    'github.com':'github','docs.github.com':'github','bisecthosting.com':'bisecthosting','panel.bisecthosting.com':'bisecthosting',
    'gitbook.io':'gitbook','realms.gitbook.io':'gitbook','modrinth.com':'modrinth','cdn.modrinth.com':'modrinth',
    'patreon.com':'patreon','www.patreon.com':'patreon','patreon.com.attacker.invalid':'external','example.invalid':'external'
  };
  for(const [hostname,destination] of Object.entries(expected)) assert.equal(policy.classifyHostname(hostname),destination,hostname);
  assert.deepEqual([...policy.destinations],['curseforge','discord','github','bisecthosting','gitbook','modrinth','patreon','external']);
});

test('period and language filters clamp inputs and use exact adjacent windows',()=>{
  const now=Date.parse('2026-12-13T12:00:00.000Z');
  const range=periodWindow('7d',now);
  assert.equal(range.start,'2026-12-06T12:00:00.000Z');
  assert.equal(range.end,'2026-12-13T12:00:00.000Z');
  assert.equal(range.previousStart,'2026-11-29T12:00:00.000Z');
  assert.equal(range.previousEnd,range.start);
  const partialHour=periodWindow('7d',Date.parse('2026-12-13T12:34:56.789Z'));
  assert.equal(partialHour.end,'2026-12-13T12:00:00.000Z','the active UTC hour is excluded');
  assert.equal(partialHour.start,'2026-12-06T12:00:00.000Z');
  assert.equal(partialHour.previousEnd,partialHour.start,'adjacent comparisons use the same hour boundary');
  assert.equal(periodValue('7d'),'7d');
  assert.equal(periodValue('not-a-period'),'28d');
  assert.equal(languageValue('fr'),'fr');
  assert.equal(languageValue('de'),'all');
  assert.equal(periodChange(150,100),50);
  assert.equal(periodChange(0,0),null);
});

function makeDb({notFoundCount=0,existingNotFoundPaths=[]}={}){
  const writes=[];
  const notFoundKeys=new Set(existingNotFoundPaths.map(path=>`not_found\u0000${path}\u0000en`));
  for(let i=notFoundKeys.size;i<notFoundCount;i++)notFoundKeys.add(`not_found\u0000/__fixture_${i}\u0000en`);
  let batchQueue=Promise.resolve();
  const keyFor=(event,path,language)=>`${event}\u0000${path}\u0000${language}`;
  return {
    writes,
    notFoundKeys,
    batches:0,
    async batch(statements){
      this.batches++;
      const previous=batchQueue;let release;batchQueue=new Promise(resolve=>{release=resolve;});await previous;
      const beforeWrites=writes.length,beforeKeys=new Set(notFoundKeys);
      try{const results=[];for(const statement of statements)results.push(await statement.run());return results;}
      catch(error){writes.length=beforeWrites;notFoundKeys.clear();for(const key of beforeKeys)notFoundKeys.add(key);throw error;}
      finally{release();}
    },
    async exec(){return {success:true};},
    prepare(sql){
      let values=[];
      const statement={
        bind(...items){values=items;return statement;},
        async run(){
          if(sql.includes('INSERT INTO analytics_events')&&sql.includes('COUNT(*) FROM analytics_events WHERE event=?')){
            const key=keyFor(values[0],values[1],values[2]),limit=Number(values.at(-1));
            if(notFoundKeys.has(key)||notFoundKeys.size<limit){notFoundKeys.add(key);writes.push({sql,values});return {success:true,meta:{changes:1}};}
            return {success:true,meta:{changes:0}};
          }
          if(sql.includes('INSERT INTO analytics_hourly')&&sql.includes('SELECT ?')){
            const key=keyFor(values[0],values[1],values[2]);
            if(notFoundKeys.has(key)){writes.push({sql,values});return {success:true,meta:{changes:1}};}
            return {success:true,meta:{changes:0}};
          }
          if(/INSERT INTO analytics_(events|hourly)/.test(sql))writes.push({sql,values});
          return {success:true};
        },
        async all(){return {results:[]};},
        async first(){
          if(sql.includes('SELECT 1 AS found')) return null;
          return null;
        }
      };
      return statement;
    }
  };
}
function makeEnv(database,{assetFailure=false}={}){
  return {
    WIKI_DB:database,
    ASSETS:{async fetch(req){
      if(assetFailure) throw new Error('test asset failure');
      const path=new URL(req.url).pathname;
      if(path==='/search-index.json') return Response.json(index);
      if(path==='/page-meta.json') return Response.json({defaults:{status:'unknown',badges:[],filters:[]},pages:{}});
      return new Response('{}',{headers:{'content-type':'application/json'}});
    }}
  };
}
async function postEvent(env,payload,{path='/api/analytics',headers={}}={}){
  return worker.fetch(new Request(`https://wiki.cobblemon-realms.com${path}`,{
    method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(payload)
  }),env,{});
}
const enPath='/pokemons-exclusives/baby-legends';
const frPath='/fr-FR/pokemons-exclusives/baby-legends';

test('existing and new event names record bounded categories and normalized EN/FR paths',async()=>{
  const database=makeDb(),env=makeEnv(database);
  const events=[
    {event:'pageview',path:enPath+'.html',detail:'',language:'en'},
    {event:'not_found',path:'/definitely-missing',detail:'',language:'en'},
    {event:'search_zero',path:frPath,detail:'legendary',language:'fr'},
    {event:'search',path:frPath+'.html',detail:'gameplay',language:'fr'},
    {event:'search_click',path:enPath,detail:'mods',language:'en'},
    {event:'outbound',path:enPath,detail:'modrinth',language:'en'},
    {event:'outbound',path:frPath,detail:'patreon',language:'fr'},
    {event:'outbound',path:enPath,detail:'external',language:'en'}
  ];
  for(const event of events) assert.equal((await postEvent(env,event)).status,204,event.event);
  const eventWrites=database.writes.filter(row=>row.sql.startsWith('INSERT INTO analytics_events'));
  assert.equal(eventWrites.length,8);
  assert.deepEqual(eventWrites.map(row=>row.values[0]),events.map(row=>row.event));
  assert.equal(eventWrites[0].values[1],enPath);
  assert.equal(eventWrites[2].values[1],frPath);
  assert.equal(eventWrites[2].values[3],'fr');
  assert.equal(eventWrites[5].values[2],'modrinth');
  assert.equal(eventWrites[6].values[2],'patreon');
  assert.equal(eventWrites[7].values[2],'external','historical external remains a valid category');
  assert.equal(database.writes.length,16,'cumulative totals and hourly buckets remain separate storage purposes');
  assert.equal(database.batches,8,'each event updates cumulative and hourly totals atomically');
});

test('unknown content paths do not create analytics keys and invalid values are rejected',async()=>{
  const database=makeDb(),env=makeEnv(database);
  const unknown=await postEvent(env,{event:'pageview',path:'/not-a-wiki-page',language:'en'});
  assert.equal(unknown.status,204);
  assert.equal(database.writes.length,0);
  for(const payload of [
    {event:'new-event',path:enPath,language:'en'},
    {event:'outbound',path:enPath,detail:'modrinth.com.attacker.invalid',language:'en'},
    {event:'search',path:enPath,detail:'arbitrary-user-term',language:'en'},
    {event:'pageview',path:frPath,language:'en'},
    {event:'search',path:enPath,detail:'gameplay',language:'en',query:'sensitive text'}
  ]) assert.equal((await postEvent(env,payload)).status,400);
  assert.equal(database.writes.length,0);
});

test('malformed, wrong-content-type and oversized payloads are bounded',async()=>{
  const env=makeEnv(makeDb());
  const malformed=await worker.fetch(new Request('https://wiki.cobblemon-realms.com/api/analytics',{method:'POST',headers:{'content-type':'application/json'},body:'{' }),env,{});
  assert.equal(malformed.status,400);
  const wrongType=await worker.fetch(new Request('https://wiki.cobblemon-realms.com/api/analytics',{method:'POST',headers:{'content-type':'text/plain'},body:'{}'}),env,{});
  assert.equal(wrongType.status,415);
  const oversized=await postEvent(env,{event:'pageview',path:enPath,language:'en',extra:'x'.repeat(1400)});
  assert.equal(oversized.status,413);
});

test('legacy raw-search endpoints are no-op compatible and do not write query tables',async()=>{
  const database=makeDb(),env=makeEnv(database);
  for(const path of ['/api/search-zero-term','/api/search-query-event']){
    const response=await postEvent(env,{query:'private or arbitrary visitor text',event:'zero',category:'other',language:'en'},{path});
    assert.equal(response.status,204);
  }
  assert.equal(database.writes.length,0);
});

test('unsafe not-found paths are redacted and the new path key count is capped',async()=>{
  const database=makeDb(),env=makeEnv(database);
  const response=await postEvent(env,{event:'not_found',path:'/account/123456789?discarded=1',language:'en'});
  assert.equal(response.status,400,'query strings are not accepted as paths');
  const redacted=await postEvent(env,{event:'not_found',path:'/account/123456789',language:'en'});
  assert.equal(redacted.status,204);
  const inserted=database.writes.find(row=>row.sql.includes('analytics_events'));
  assert.equal(inserted.values[1],'/__redacted_404__');

  const cappedDb=makeDb({notFoundCount:5000}),cappedEnv=makeEnv(cappedDb);
  assert.equal((await postEvent(cappedEnv,{event:'not_found',path:'/brand-new-route',language:'en'})).status,204);
  assert.equal(cappedDb.writes.length,0,'new path keys are dropped after the cap');

  const existingDb=makeDb({notFoundCount:5000,existingNotFoundPaths:['/already-known']}),existingEnv=makeEnv(existingDb);
  assert.equal((await postEvent(existingEnv,{event:'not_found',path:'/already-known',language:'en'})).status,204);
  assert.equal(existingDb.writes.length,2,'existing keys continue to update at the cap');
});

test('not-found dimension cap holds under concurrent new paths',async()=>{
  const database=makeDb({notFoundCount:4999}),env=makeEnv(database);
  const responses=await Promise.all(Array.from({length:32},(_,i)=>postEvent(env,{event:'not_found',path:`/fresh-route-${i}`,language:'en'})));
  assert.ok(responses.every(response=>response.status===204));
  assert.equal(database.notFoundKeys.size,5000,'serialized conditional batches admit only one remaining route key');
  assert.equal(database.writes.length,2,'cumulative and hourly rows are paired for the single admitted key');
});

test('D1 outages do not block public metadata or analytics requests',async()=>{
  const failingDb={async exec(){throw new Error('D1 unavailable');},prepare(){throw new Error('D1 unavailable');}};
  const env=makeEnv(failingDb);
  const event=await postEvent(env,{event:'pageview',path:enPath,language:'en'});
  assert.equal(event.status,204);
  const metadata=await worker.fetch(new Request('https://wiki.cobblemon-realms.com/page-meta.json'),env,{});
  assert.equal(metadata.status,200);
});

test('client analytics policy blocks GPC, DNT, opt-out and non-production hosts',()=>{
  const source=fs.readFileSync('assets/analytics-client-policy.js','utf8');
  const allowed=options=>{
    const sandbox={location:{hostname:options.hostname||'wiki.cobblemon-realms.com'},navigator:{globalPrivacyControl:options.gpc||false,doNotTrack:options.dnt||undefined},localStorage:{getItem:key=>key==='cr-wiki-analytics-opt-out'&&options.optOut?'1':null}};
    sandbox.window=sandbox; vm.createContext(sandbox); vm.runInContext(source,sandbox);
    return sandbox.CR_WIKI_ANALYTICS_ALLOWED();
  };
  assert.equal(allowed({}),true);
  assert.equal(allowed({gpc:true}),false);
  assert.equal(allowed({dnt:'1'}),false);
  assert.equal(allowed({optOut:true}),false);
  assert.equal(allowed({hostname:'localhost'}),false);
});
