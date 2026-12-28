import {randomInt} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

function check(ok){
  if(!ok) throw Error('Invalid review input');
}
function fields(value,keys){
  check(value && Object.keys(value).length===keys.length && keys.every(k=>Object.hasOwn(value,k)));
}

// Only the caller sees the mapping. Each reviewer sees just one order.
export function review(order=randomInt(2)){
  check(order===0||order===1);
  return {order,views:order===0?['AB','BA']:['BA','AB'],
    instruction:'依頼の制約、独創性、具体性を比べ、明確に優れた案を左なら1、右なら2、同等・判断不能なら0で返す。長さに加点しない。'};
}

export function decide(input){
  fields(input,['order','votes']);
  const {order,votes}=input;
  check(order===0||order===1);
  const {views}=review(order);
  check(Array.isArray(votes)&&votes.length===2);
  const picks=views.map((view,i)=>{
    const vote=votes[i];
    check([0,1,2].includes(vote));
    return vote===0?null:view[vote-1];
  });
  if(picks.every(x=>x==='B'))return {action:'useAlternative'};
  return {action:'keep'};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const input=JSON.parse(readFileSync(0,'utf8').replace(/^\uFEFF/,''));
    if(input.phase==='prepare'){
      fields(input,['phase']);
      console.log(JSON.stringify(review()));
    }else{
      fields(input,['phase','order','votes']);
      check(input.phase==='decide');
      console.log(JSON.stringify(decide({order:input.order,votes:input.votes})));
    }
  }catch{console.error('Invalid review input. Keep the original.');process.exitCode=1}
}
