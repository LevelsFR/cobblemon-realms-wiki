import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const policySource=fs.readFileSync('assets/analytics-client-policy.js','utf8');
const telemetrySource=fs.readFileSync('assets/wiki-search-telemetry.js','utf8');
const publicFeatures=fs.readFileSync('assets/site-features.js','utf8');

function createSearchHarness({optOut=false,gpc=false,dnt='',hasResults=true,category='legendary'}={}){
  const sent=[],timers=[],handlers={};
  let activeCategory=category;
  const input={value:'private text typed by visitor',addEventListener(type,fn){handlers[`input:${type}`]=fn;}};
  const link={getAttribute:()=>'/pokemons-exclusives/baby-legends.html'};
  const results={hidden:false,addEventListener(type,fn){handlers[`results:${type}`]=fn;},contains:()=>true,querySelector(selector){
    if(selector==='[data-search-category].is-active')return {dataset:{searchCategory:activeCategory}};
    if(selector==='.search-empty')return hasResults?null:{};
    if(selector==='a[href]')return hasResults?link:null;
    return null;
  }};
  const sandbox={
    document:{documentElement:{lang:'en'},getElementById:id=>id==='search'?input:results},
    location:{hostname:'wiki.cobblemon-realms.com',pathname:'/pokemons-exclusives/baby-legends'},
    navigator:{globalPrivacyControl:gpc,doNotTrack:dnt,sendBeacon(endpoint,blob){sent.push({endpoint,blob});return true;}},
    localStorage:{getItem:key=>key==='cr-wiki-analytics-opt-out'&&optOut?'1':null},
    MutationObserver:class{observe(){}},
    Blob,
    setTimeout(fn){timers.push(fn);return timers.length;},
    clearTimeout(){},
    console
  };
  sandbox.window=sandbox;
  sandbox.CR_WIKI_CLASSIFY_SEARCH_TOPIC=()=> 'legendary';
  vm.createContext(sandbox);
  vm.runInContext(policySource,sandbox);
  vm.runInContext(telemetrySource,sandbox);
  return {sandbox,input,results,link,sent,timers,handlers,setCategory(value){activeCategory=value;}};
}

test('scheduled search observations are suppressed if the visitor opts out before send',()=>{
  const h=createSearchHarness();
  h.handlers['input:input']();
  assert.equal(h.timers.length,1);
  h.sandbox.localStorage.getItem=()=> '1';
  h.timers[0]();
  assert.equal(h.sent.length,0);
});

test('search events are topic-only, deduplicated and never transmit typed text',async()=>{
  const h=createSearchHarness();
  h.handlers['input:input'](); h.timers[0]();
  h.handlers['input:input'](); h.timers[1]();
  assert.equal(h.sent.length,1,'repeated stable search in the page is deduplicated');
  h.handlers['results:click']({target:{closest:()=>h.link}});
  h.handlers['results:click']({target:{closest:()=>h.link}});
  assert.equal(h.sent.length,2,'the same result click is recorded once');
  const payloads=await Promise.all(h.sent.map(async item=>JSON.parse(await item.blob.text())));
  assert.deepEqual(payloads.map(item=>item.event),['search','search_click']);
  assert.ok(payloads.every(item=>item.detail==='legendary'&&item.language==='en'));
  assert.ok(payloads.every(item=>!Object.hasOwn(item,'query')));
  assert.ok(!JSON.stringify(payloads).includes('private text typed by visitor'));
});

test('switching search categories records a distinct topic and deduplicates clicks within that topic',async()=>{
  const h=createSearchHarness();
  h.handlers['input:input'](); h.timers[0]();
  h.handlers['input:input'](); h.timers[1]();
  h.setCategory('mods');
  h.handlers['input:input'](); h.timers[2]();
  h.handlers['results:click']({target:{closest:()=>h.link}});
  h.handlers['results:click']({target:{closest:()=>h.link}});
  const payloads=await Promise.all(h.sent.map(async item=>JSON.parse(await item.blob.text())));
  assert.deepEqual(payloads.map(item=>[item.event,item.detail]),[
    ['search','legendary'],['search','mods'],['search_click','mods']
  ]);
  assert.ok(payloads.every(item=>!Object.hasOwn(item,'query')));
  assert.ok(!JSON.stringify(payloads).includes('private text typed by visitor'));
});

test('zero-result search script keeps typed text local and leaves one category event source',()=>{
  const h=createSearchHarness({hasResults:false});
  h.handlers['input:input'](); h.timers[0]();
  assert.equal(h.sent.length,0,'the search helper does not duplicate site-features zero-result events');
  assert.doesNotMatch(telemetrySource,/send\([^;]*query\s*:/s);
  assert.match(publicFeatures,/sendAnalytics\('search_zero',[^)]*classifySearchTopic\(query\)/);
  const payloadFields=publicFeatures.match(/const payload = JSON\.stringify\(\{([\s\S]*?)\}\);/)?.[1]||'';
  assert.match(payloadFields,/^\s*event,/);
  assert.match(payloadFields,/detail: String\(detail\)/);
  assert.match(payloadFields,/language/);
  assert.doesNotMatch(payloadFields,/query\s*:/);
});

test('zero-result events deduplicate per category while category switches remain distinct',()=>{
  const start=publicFeatures.indexOf('  function renderSmartSearch() {');
  const end=publicFeatures.indexOf('  function installSmartSearch() {',start);
  assert.ok(start>=0&&end>start,'the tested source contains the smart-search renderer');
  const renderer=publicFeatures.slice(start,end);
  const sandbox={};
  vm.createContext(sandbox);
  const harness=vm.runInContext(`(() => {
    let activeSearchCategory='all';
    const language='en';
    const input={value:'unknown private query',focus(){},setAttribute(){},removeAttribute(){}};
    const sent=[];
    const categories=['all','gameplay','mods','legendary','server','commands'];
    const buttons=categories.map(category=>({
      dataset:{searchCategory:category},addEventListener(type,handler){this.handler=handler;}
    }));
    const results={hidden:true,innerHTML:'',querySelectorAll(selector){
      if(selector==='a[role="option"]')return [];
      if(selector==='[data-search-category]')return buttons;
      return [];
    }};
    const labels={noResults:'No results',navigate:'Navigate',open:'Open'};
    const searchIndex=[];
    const reportedZeroSearches=new Set();
    const normalizeText=value=>String(value).trim().toLowerCase();
    const scoreEntry=()=>0;
    const categoryForEntry=()=> 'gameplay';
    const renderCategoryFilters=()=> '';
    const classifySearchTopic=()=> 'other';
    const sendAnalytics=(event,detail)=>sent.push({event,detail});
    ${renderer}
    return {
      sent,
      render:renderSmartSearch,
      switchCategory(category){
        const button=results.querySelectorAll('[data-search-category]').find(x=>x.dataset.searchCategory===category);
        button.handler();
      }
    };
  })()`,sandbox);
  harness.render();
  harness.render();
  harness.switchCategory('mods');
  harness.switchCategory('mods');
  harness.switchCategory('commands');
  assert.deepEqual(Array.from(harness.sent,item=>[item.event,item.detail]),[
    ['search_zero','other'],['search_zero','mods'],['search_zero','commands']
  ]);
});

test('GPC, DNT and analytics opt-out stop both client telemetry callers',()=>{
  assert.match(telemetrySource,/CR_WIKI_ANALYTICS_ALLOWED\(\)/);
  assert.match(publicFeatures,/CR_WIKI_ANALYTICS_ALLOWED\(\)/);
  for(const options of [{gpc:true},{dnt:'1'},{optOut:true}]){
    const h=createSearchHarness(options);
    h.handlers['input:input'](); h.timers[0]();
    assert.equal(h.sent.length,0);
  }
});
