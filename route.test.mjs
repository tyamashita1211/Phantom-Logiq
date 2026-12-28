import {test} from 'node:test';
import assert from 'node:assert/strict';
import {route} from './route.mjs';
test('ready and ordinary revision use no draws',()=>{
 for(const state of ['ready','revise'])
   assert.deepEqual(route({state},()=>assert.fail()),{action:state==='ready'?'keep':'revise'});
});
test('explicit mixes remain intact and replayable',()=>{
 for(const state of ['stuck','explore'])for(let n=0;n<=3;n++){
  const fixed=['01','03','04'].slice(0,n);
  let count=0;
  const out=route({state,selection:{fixed,exclude:['02']}},()=>{count++;return 0});
  assert.equal(count,3-n);
  assert.ok(!out.cards.some(c=>c.id==='02'));
  assert.deepEqual(route({state,selection:{receipt:out.receipt}},()=>assert.fail()),out);
 }
});
test('no accidental redraw from bad inputs',()=>{
 for(const req of [{state:'unknown'},{state:'ready',selection:{}},{state:'stuck'},
  {state:'explore',selection:{fixed:[],receipt:{}}},{state:'stuck',selection:{fixed:[],typo:true}}])
    assert.throws(()=>route(req));
});

import {readFileSync} from 'node:fs';
import {index} from './gate.mjs';
test('only selected cues are attached and all match the guide',()=>{
 const guide=readFileSync(new URL('./README.md',import.meta.url),'utf8');
 const seen=new Set();
 for(const {id} of index){
  const fixed=[id,...index.map(c=>c.id).filter(k=>k!==id).slice(0,2)];
  const out=route({state:'explore',selection:{fixed}},()=>assert.fail());
  assert.deepEqual(Object.keys(out.cues).sort(),[...fixed].sort());
  for(const c of out.cards){
   const cue=out.cues[c.id];
   assert.ok(cue?.trim()&&guide.includes('| '+c.id+' | '+c.name+' | '+c.summary+' | '+cue+' |'));
   seen.add(cue);
  }
 }
 assert.equal(seen.size,86);
});
