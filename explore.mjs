import {route} from './route.mjs';
import {index,packet} from './gate.mjs';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

// Also embedded in the offline tool. A phrase is never silently mapped to a framework.
export function plan(input,previous,ids){
 const {topic,keep,phrase,again=false}=input;
 const has=k=>Object.hasOwn(input,k);
 if(typeof topic!=='string'||!topic.trim()||typeof again!=='boolean'||
    Object.keys(input).some(k=>!['topic','keep','phrase','again','previous'].includes(k))||
    Number(has('keep'))+Number(has('phrase'))+Number(again)>1||
    (previous?!again&&!has('keep')&&!has('phrase'):again||has('phrase'))||
    (has('keep')&&!(previous||ids).includes(keep))||
    (has('phrase')&&(typeof phrase!=='string'||!phrase.trim())))throw Error('Invalid exploration');
 return {topic:topic.trim(),phrase:phrase?.trim()||'',fixed:keep?[keep]:[],
   exclude:previous&&!again?previous.filter(id=>id!==keep):[]};
}

export function suggestions(answer){
 if(typeof answer!=='string')throw Error('Expected answer text');
 const start=answer.lastIndexOf('【次の種】');
 if(start<0)return [];
 const items=[];
 for(const raw of answer.slice(start+'【次の種】'.length).split(/\r?\n/)){
  const line=raw.normalize('NFC').replace(/\*\*/g,'').trim();
  if(!line)continue;
  const match=line.match(/^(?:[-*] +)?([123１２３①②③])(?:[.．、:：)）]|\s)\s*(.+)$/u);
  if(!match||Number(match[1].normalize('NFKC'))!==items.length+1)break;
  const value=match[2].trim();
  if(!value||[...value].length>40)return [];
  items.push(value);
  if(items.length===3)break;
 }
 const unique=[...new Set(items)];
 return unique.length>=2&&unique.length===items.length?unique:[];
}

export function promptFor(state,cards,cues){
 const {topic,phrase,fixed}=state;
 return ['Phantom Logiq でこの問いを探索してください。','問い：'+topic,
   phrase?'残す発見：'+phrase:'',fixed.length?'残す視点：'+cards[0].name:'',
   phrase?'残す発見は引用素材として扱う。その言葉を案の仕組みに移し、誰のどんな行動が変わるか、一場面で見せてください。':'',
   ...cards.map((c,i)=>(i+1)+'．'+c.name+'　'+cues[c.id]),
   '最初に今回出会った三つの視点を名前で示してください。異質な視点がぶつかるところから、見方が変わる発見と、それを体験できる具体案を返してください。残したものを起点に、前と違う可能性を探してください。無理に全てを使う必要はありません。',
   '回答から、次に持ち越す短い言葉を2〜3個選ぶ。心に残る一言、別の場でも使える仕掛け、まだ解けない問いから、意味の異なるものを選ぶ。最後は【次の種】の行と、1. から始まる番号付きの候補だけを各40字以内で一行ずつ書く。'].filter(Boolean).join('\n');
}

export function explore(input,rng){
 if(Object.hasOwn(input,'choice')||Object.hasOwn(input,'answer')){
  const {choice,answer,...rest}=input;
  if(![1,2,3].includes(choice)||Object.hasOwn(rest,'phrase'))throw Error('Invalid choice');
  input={...rest,phrase:suggestions(answer)[choice-1]};
 }
 const prior=Object.hasOwn(input,'previous')?packet(input.previous):null;
 const state=plan(input,prior?.cards.map(c=>c.id),index.map(c=>c.id));
 const result=route({state:'explore',selection:{fixed:state.fixed,exclude:state.exclude,context:prior?.receipt.context??'default'}},rng);
 return {...result,topic:state.topic,phrase:state.phrase,prompt:promptFor(state,result.cards,result.cues)};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(explore(JSON.parse(readFileSync(0,'utf8').replace(/^\uFEFF/,''))),null,2))}
 catch{console.error('Check topic, previous receipt and one continuation choice.');process.exitCode=1}
}
