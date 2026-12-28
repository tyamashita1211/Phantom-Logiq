import test from 'node:test';
import assert from 'node:assert/strict';
import {review,decide} from './review.mjs';
import {spawnSync} from 'node:child_process';

test('both orders and all 18 vote combinations',()=>{
 for(const order of [0,1]){
  const {views}=review(order);
  assert.deepEqual(views,order?['BA','AB']:['AB','BA']);
  for(const a of [0,1,2])for(const b of [0,1,2]){
   const yes=order?a===1&&b===2:a===2&&b===1;
   assert.deepEqual(decide({order,votes:[a,b]}),{action:yes?'useAlternative':'keep'});
  }
 }
});
test('missing, extra and invalid inputs never select an alternative',()=>{
 for(const votes of [[],[1],[1,2,1],['1',2],[2,3],null])
   assert.throws(()=>decide({order:0,votes}));
 for(const order of [undefined,null,2,'0'])
   assert.throws(()=>decide({order,votes:[2,1]}));
});
test('CLI roundtrip and rejection without echo',()=>{
 const run=input=>spawnSync(process.execPath,['review.mjs'],{cwd:new URL('./',import.meta.url),input:JSON.stringify(input),encoding:'utf8'});
 const {order}=JSON.parse(run({phase:'prepare'}).stdout);
 const req={phase:'decide',order,votes:order?[1,2]:[2,1]};
 assert.equal(JSON.parse(run(req).stdout).action,'useAlternative');
 const bad=run({...req,draft:'do-not-echo'});
 assert.equal(bad.status,1);
 assert.equal(bad.stdout,'');
 assert.ok(!bad.stderr.includes('do-not-echo'));
});
