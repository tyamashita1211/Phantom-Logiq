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
