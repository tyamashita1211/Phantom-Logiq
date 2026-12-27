import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {select,draw,replay,packet,index} from './gate.mjs';
const first = () => 0;
test('86 summaries match the public list',()=>{
  const readme=readFileSync(new URL('./README.md',import.meta.url),'utf8');
  assert.equal(index.length,86);
  index.forEach(({id,name,summary},i)=>{
    assert.equal(id,String(i+1).padStart(2,'0'));
    assert.ok(readme.includes('| '+id+' | '+name+' | '+summary+' |'));
    assert.deepEqual(Object.keys(index[i]),['id','name','summary']);
  });
});
test('all 60 ordered paths for 5 choose 3',()=>{
  const counts=new Map();
  for(let a=0;a<5;a++)for(let b=0;b<4;b++)for(let c=0;c<3;c++){
    const steps=[a,b,c];
    const k=draw([1,2,3,4,5],3,()=>steps.shift()).sort().join();
    counts.set(k,(counts.get(k)||0)+1);
  }
  assert.equal(counts.size,10);
  assert.ok([...counts.values()].every(n=>n===6));
});
test('profiles, exclusions, modes and replay',()=>{
  for(const [profile,n] of Object.entries({audit:3,operations:2,business:2,creative:1,discovery:0})){
    const r=select({profile,exclude:['01']},first,null);
    assert.equal(r.fixed.length,n);
    assert.equal(r.pool.length,85-n);
    const p=packet(JSON.parse(JSON.stringify(r)));
    assert.equal(new Set(p.cards.map(x=>x.id)).size,3);
    assert.equal(p.pairs.length,3);
    assert.ok(!p.cards.some(x=>x.id==='01'));
    assert.deepEqual(replay(r),r);
    assert.equal(select({fixed:r.fixed,mode:r.mode},first,null).mode,r.mode);
  }
});
test('invalid requests do not draw',()=>{
  let calls=0;
  for(const input of [{},{fixed:['00']},{fixed:['02','02']},{fixed:['02'],exclude:['02']},
    {mode:'fixed',fixed:[]},{fixed:[],exclude:index.slice(2).map(x=>x.id)},{profile:'constructor'}]){
    assert.throws(()=>select(input,()=>calls++,null));
  }
  assert.equal(calls,0);
});
test('no fallback on random failure or invalid receipts',()=>{
  assert.throws(()=>select({fixed:[]},()=>{throw Error('rng')},null));
  const r=select({fixed:['54']},first,null);
  for(const patch of [{drawn:['01','01']},{catalog:'old'},{rules:0},{pool:[]},{drawn:['01','54']}]){
    assert.throws(()=>replay({...r,...patch}));
  }
});
test('task text is never copied into the packet',()=>{
  assert.ok(!JSON.stringify(packet(select({fixed:[],request:'NOT_FOR_EXPORT'},first,null))).includes('NOT_FOR_EXPORT'));
});
