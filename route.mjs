import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {select,packet} from './gate.mjs';

const cues=JSON.parse(readFileSync(new URL('./cues.json',import.meta.url),'utf8'));

// The caller judges the draft. No consultation text or draft is needed here.
export function route({state,selection},rng){
  if(state==='ready'||state==='revise'){
    if(selection!==undefined)throw Error('unused selection');
    return {action:state==='ready'?'keep':'revise'};
  }
  if(!['stuck','explore'].includes(state)||!selection)throw Error('check state and selection');
  if(Object.keys(selection).some(k=>!['fixed','exclude','context','mode','origin','profile','receipt'].includes(k)))
    throw Error('unknown selection option');
  if('receipt' in selection&&Object.keys(selection).length!==1)throw Error('replay separately');
  const chosen=packet('receipt' in selection?selection.receipt:select(selection,rng));
  return {action:'try',...chosen,
    cues:Object.fromEntries(chosen.cards.map(({id})=>[id,cues[id]])),
    instruction:state==='stuck'
      ?'残った弱点に効く工夫だけを試す。元の利点や制約を損なうなら元案を残す。'
      :'異なる要求を一つの仕掛けで両立する別案を試す。視点の採用は自由。'};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log(JSON.stringify(route(JSON.parse(readFileSync(0,'utf8').replace(/^\uFEFF/,''))),null,2))}
  catch{console.error('Check state and selection.');process.exitCode=1}
}
