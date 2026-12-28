import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {applyContext,compile} from './compile.mjs';
import {index} from './gate.mjs';
const json=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)));
const {contexts,documents,personas,magic,briefs}=json('commands');
const views=json('perspectives');
const topic='図書館',fixed=['01','02','03'];
const run=opts=>compile({topic,fixed,...opts});
test('86 perspectives in five contexts',()=>{
 const all=index.flatMap(({id})=>Object.keys(contexts).map(c=>applyContext(id,c)));
 assert.equal(new Set(all).size,430);
 assert.equal(all.length,430);
});
test('axis ranking, exclusions, explicit random and exact replay',()=>{
 for(const key of ['eval','prosp','prod','creat']){
  const candidates=['01','02','03'];
  const r=compile({topic,candidates,needs:{[key]:3},exclude:['01'],context:'structure'},()=>0);
  assert.deepEqual(r.receipt.fixed,[views['02'][key]>=views['03'][key]?'02':'03']);
  assert.equal(r.receipt.drawn.length,2);
  assert.equal(compile({topic,receipt:r.receipt},()=>assert.fail()).prompt,r.prompt);
 }
 assert.equal(run({fixed:[]}).receipt.drawn.length,3);
});
test('41 document formats, ten personas, eight briefs',()=>{
 assert.deepEqual([documents,personas,briefs].map(o=>Object.keys(o).length),[41,10,8]);
 for(const [document,[label,type,,hint]] of Object.entries(documents)){
  const r=run({document});assert.equal(r.brief,type);
  assert.ok(r.prompt.includes(label)&&r.prompt.includes(hint));
 }
 for(const [persona,[,hint]] of Object.entries(personas))assert.ok(run({persona}).prompt.includes(hint));
 for(const brief of Object.keys(briefs))assert.ok(run({brief}).prompt.includes(briefs[brief]));
 assert.equal(run({topic:'詩集の命名'}).receipt.context,'naming');
 assert.equal(run({topic:'手順をレビューして'}).brief,'review');
});
test('six corrections: auto, on, off and contract fields',()=>{
 assert.equal(Object.keys(magic).length,6);
 for(const k of Object.keys(magic)){
  assert.ok(run({magic:{[k]:'on'}}).active.includes(k));
  assert.ok(!run({magic:{[k]:'off'}}).active.includes(k));
 }
 const delivery={scene:'店頭',primaryActor:'初めての客',expectedAction:'予約する',successCondition:'予約番号が出る',blockingFactor:'行列'};
 const r=run({delivery});assert.ok(r.active.includes('commonPeople')&&r.active.includes('isThisIt'));
 for(const v of Object.values(delivery))assert.ok(r.prompt.includes(v));
 assert.ok(!JSON.stringify(r.receipt).includes(delivery.scene));
});
test('reject unsupported IDs, invalid weights, conflicting choices and unknown settings',()=>{
 for(const opts of [{needs:{eval:4}},{needs:{eval:1},fixed:[]},{context:'x'},{persona:'constructor'},{document:'x'},{delivery:{error:'x'}},{magic:{wgo:true}},{topic:''},{candidates:['01'],exclude:['01'],needs:{prod:1}}])
 assert.throws(()=>compile({topic,...opts}));
});

test('guide request works and all listed settings match the runtime',()=>{
 const guide=readFileSync(new URL('GUIDE.md',import.meta.url),'utf8');
 const input=JSON.parse(guide.split('~~~json')[1].split('~~~')[0]);
 const result=compile(input,()=>0);
 assert.equal(result.brief,'decision');
 assert.equal(result.receipt.context,'proposal');
 assert.ok(input.candidates.includes(result.receipt.fixed[0]));
 assert.ok(result.prompt.includes(input.delivery.successCondition));
 for(const table of [contexts,documents,personas,magic,briefs])
  for(const [key,value] of Object.entries(table))
   assert.ok(guide.includes('|'+key+'|'+[value].flat().map(x=>x??'個別指定').join('|')+'|'));
});
