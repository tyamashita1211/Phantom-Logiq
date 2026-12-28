import {composition} from './axes.mjs';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {select,packet} from './gate.mjs';

const cues=JSON.parse(readFileSync(new URL('./cues.json',import.meta.url),'utf8'));

export const synthesis='固定と抽選は選び方の違いです。選択順で役割を決めず、同じ問い・事実・制約に各視点を同じ重みで独立に当ててください。共通点、各視点だけが拾った点、食い違いを照らし合わせ、判断が変わるところを一つの回答にまとめてください。';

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
  return {action:'try',...chosen,composition:composition(chosen.cards),
    cues:Object.fromEntries(chosen.cards.map(({id})=>[id,cues[id]])),
    instruction:synthesis+(state==='stuck'
      ?'通常の推敲を済ませた元案を保存し、残った弱点に効く別案を一つ作る。利点と制約を守り、改善が明確なときだけ差し替える。'
      :'異なる要求を一つの仕掛けで両立する別案を試す。最終案には有効な発見を残す。')};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log(JSON.stringify(route(JSON.parse(readFileSync(0,'utf8').replace(/^\uFEFF/,''))),null,2))}
  catch{console.error('Check state and selection.');process.exitCode=1}
}
