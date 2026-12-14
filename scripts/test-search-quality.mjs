import assert from 'node:assert/strict';
import fs from 'node:fs';
import { searchQuality } from './worker-entry-v5.mjs';

const quality = searchQuality([
  { event:'search_zero',category:'legendary',language:'en',count:6 },
  { event:'search_zero',category:'legendary',language:'en',count:4 },
  { event:'search',category:'legendary',language:'en',count:8 },
  { event:'search_click',category:'legendary',language:'en',count:5 },
  { event:'search',category:'gameplay',language:'fr',count:1 },
  { event:'search_zero',category:'gameplay',language:'fr',count:1 },
  { event:'search_zero',category:'other',language:'en',query:'must never be exposed',count:1 }
]);
assert.equal(quality.searches,21,'Attempts include successful searches and no-result attempts');
assert.equal(quality.successful,9);
assert.equal(quality.zeros,12);
assert.equal(quality.clicks,5);
assert.equal(quality.successRate,43);
assert.equal(quality.zeroRate,57);
assert.equal(quality.clickRate,24);
assert.equal(quality.categories.find(row=>row.language==='fr').searches,1);
assert.equal(searchQuality([]).available,false);
assert.equal(JSON.stringify(quality).includes('must never be exposed'),false);

const index=JSON.parse(fs.readFileSync('dist/search-index.json','utf8'));
for(const language of ['en','fr']){
  const baby=index.find(x=>x.language===language&&/\/pokemons-exclusives\/baby-legends(?:\.html)?(?:$|[/?#])/.test(x.href));
  assert.ok(baby,'Baby Legends must exist in search index for '+language);
  for(const term of ['foreroar','myu','haidon','kaidon','regiclay','regigigas']){
    assert.ok(baby.text.toLowerCase().includes(term),language+' full article must index '+term);
  }
}
const en=fs.readFileSync('pokemons-exclusives/baby-legends.md','utf8');
const fr=fs.readFileSync('fr-FR/pokemons-exclusives/baby-legends.md','utf8');
assert.match(en,/Delcalf evolves into Kyogre at \*\*level 60\*\*/);
assert.match(fr,/Delcalf évolue en Kyogre au \*\*niveau 60\*\*/);
assert.match(en,/Regigigas.*level 100/);
assert.match(fr,/Regigigas.*niveau 100/);
assert.doesNotMatch(en,/to be completed/i);
assert.doesNotMatch(fr,/à compléter/i);
const telemetry=fs.readFileSync('assets/wiki-search-telemetry.js','utf8');
assert.match(telemetry,/selected\?\.dataset\.searchCategory \|\| 'all'/);
assert.doesNotMatch(telemetry,/send\([^;]*query\s*:/s);
console.log('Category-only search quality and Baby Legends EN/FR index checks passed.');
