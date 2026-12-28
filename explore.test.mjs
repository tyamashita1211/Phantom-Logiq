import test from 'node:test';
import assert from 'node:assert/strict';
import {explore} from './explore.mjs';
import {route} from './route.mjs';
test('selection order does not assign analysis roles',()=>{
 for(const keep of [undefined,'01']){
  const out=explore(keep?{topic:'問い',keep}:{topic:'問い'},()=>0);
  for(const text of [out.instruction,out.prompt]){
   assert.match(text,/同じ重みで独立/);
   assert.match(text,/一つの回答/);
  }
  assert.equal(out.receipt.fixed.length,keep?1:0);
 }
});
const first=()=>0,topic='ひとりで遊ぶ魅力は？';
const previous=route({state:'explore',selection:{fixed:['73','76','11'],context:'proposal'}}).receipt;
test('retain each perspective and draw two new ones',()=>{
 for(const keep of previous.fixed){
  const calls=[];
  const r=explore({topic,previous,keep},n=>{calls.push(n);return 0});
  assert.deepEqual(calls,[83,82]);
  assert.equal(r.cards[0].id,keep);
  assert.equal(r.receipt.context,'proposal');
  assert.ok(r.receipt.drawn.every(id=>!previous.fixed.includes(id)));
  assert.deepEqual(route({state:'explore',selection:{receipt:r.receipt}}).cards,r.cards);
 }
});
test('retain a phrase, reset fully and release old exclusions',()=>{
 const phrase='ずっと私の番';
 const a=explore({topic,previous,phrase},first);
 assert.equal(a.receipt.pool.length,83);
 assert.ok(a.prompt.includes(phrase)&&a.prompt.includes(topic));
 const b=explore({topic,previous:a.receipt,again:true},first);
 assert.equal(b.receipt.pool.length,86);
 assert.ok(!b.prompt.includes(phrase));
 const c=explore({topic,previous:a.receipt,keep:a.cards[0].id},first);
 assert.ok(previous.fixed.every(id=>c.receipt.pool.includes(id)));
});
test('invalid inputs never draw',()=>{
 let count=0;
 for(const x of [{topic:''},{topic,previous},{topic,previous,keep:'02'},{topic,previous,phrase:' '},{topic,previous,keep:'73',again:true},{topic,phrase:'x'},{topic,previous:{...previous,drawn:['02']},again:true}])
  assert.throws(()=>explore(x,()=>{count++;return 0}));
 assert.equal(count,0);
});

import {suggestions} from './explore.mjs';
const answer='本文は渡さない\n1. 視点\n【次の種】\n1. ずっと私の番\n2. 扉が開くたびにストライク';
test('carry a numbered phrase without copying the answer or pinning an ID',()=>{
 const r=explore({topic,previous,answer,choice:2},first);
 assert.equal(r.phrase,'扉が開くたびにストライク');
 assert.ok(!r.prompt.includes('本文は渡さない'));
 assert.equal(r.receipt.pool.length,83);
 assert.deepEqual(r.receipt.fixed,[]);
 assert.throws(()=>explore({topic,previous,answer,choice:3}));
 assert.throws(()=>explore({topic,previous,answer,choice:'02'}));
 assert.throws(()=>explore({topic,previous,answer,choice:2,keep:'73'}));
});
test('extract only marked distinct candidates',()=>{
 assert.deepEqual(suggestions('【次の種】\n1. a\n2. a\n3. b'),[]);
 assert.deepEqual(suggestions('1. abc\n2. def'),[]);
 assert.deepEqual(suggestions('【次の種】\n1. a\n2. a'),[]);
 assert.deepEqual(suggestions(answer+'\n**【次の種】**\r\n① 甲\n２．乙\n3. **丙**'),['甲','乙','丙']);
 assert.deepEqual(suggestions('【次の種】\n1. '+'x'.repeat(41)+'\n2. y'),[]);
});
