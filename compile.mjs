import {preferred,composition} from './axes.mjs';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {select,packet} from './gate.mjs';
import {synthesis} from './route.mjs';

const read=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url),'utf8'));
const views=read('perspectives'), cues=read('cues');
const {documents,contexts,personas,magic,briefs}=read('commands');
const axes=['eval','prosp','creat','prod'];
const contract={scene:'場面',primaryActor:'当事者',expectedAction:'期待する行動',successCondition:'達成の目印',blockingFactor:'障害'};
const rules={
 review:/レビュー|監査|評価して|点検|検証して/,
 implementation:/実装|コード|開発|修正|設計書/,
 decision:/比較|提案|選定|採用|どちら|意思決定/,
 planning:/計画|工程|ロードマップ/,
 operations:/運用|引継|復旧|マニュアル/,
 creative:/創作|名前|命名|ネーミング|コピー|映像|作曲|作品|広告/,
 analysis:/調査|分析|原因|なぜ|構造/
};
function check(value){if(!value)throw Error('入力項目または組み合わせを確認してください。')}
const text=x=>typeof x==='string'&&x.trim().length>0;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const known=(table,id)=>typeof id==='string'&&Object.hasOwn(table,id);
export function applyContext(id,context){
 check(known(views,id)&&known(contexts,context));
 return cues[id]+' '+contexts[context].replace('@',views[id].focus);
}
function choose(p){
 if(p.fixed!==undefined){
  check(Array.isArray(p.fixed)&&!('needs' in p)&&!('candidates' in p));
  return p.fixed;
 }
 const needs=p.needs??{}, candidates=p.candidates??Object.keys(views);
 check(record(needs)&&Object.entries(needs).every(([key,n])=>axes.includes(key)&&Number.isInteger(n)&&n>=0&&n<=3));
 check(Array.isArray(candidates)&&candidates.length&&new Set(candidates).size===candidates.length&&candidates.every(id=>known(views,id)));
 if(!Object.values(needs).some(Boolean)){check(!('candidates' in p));return []}
 const eligible=candidates.filter(id=>!p.exclude?.includes(id));
 check(eligible.length);
 return [preferred(eligible,needs)];
}
export function compile(p,rng){
 check(record(p)&&text(p.topic)&&Object.keys(p).every(k=>'topic needs candidates fixed exclude context brief document persona magic delivery receipt'.split(' ').includes(k)));
 for(const k of ['fixed','exclude','candidates'])if(k in p)check(Array.isArray(p[k]));
 if('needs' in p)check(record(p.needs));
 for(const k of ['brief','context'])if(k in p)check(text(p[k]));
 const {topic,delivery={},magic:options={}}=p;
 check(record(delivery)&&Object.entries(delivery).every(([k,v])=>known(contract,k)&&text(v)));
 check(record(options)&&Object.entries(options).every(([k,v])=>known(magic,k)&&['auto','on','off'].includes(v)));
 if('document' in p)check(known(documents,p.document));
 if('persona' in p)check(known(personas,p.persona));
 const doc=p.document&&documents[p.document];
 const hit=s=>Object.keys(rules).filter(k=>rules[k].test(s));
 const scores=Object.fromEntries(Object.keys(briefs).map(k=>[k,0]));
 if(doc)scores[doc[1]]+=100;
 for(const k of hit(topic))scores[k]+=70;
 for(const k of hit(delivery.expectedAction||''))scores[k]+=15;
 const best=Object.keys(scores).sort((a,b)=>scores[b]-scores[a]);
 const brief=p.brief??(scores[best[0]]?best[0]:'working');
 check(known(briefs,brief));
 const context=p.context??(/命名|ネーミング|名前/.test(topic)?'naming':/比較|選定/.test(topic)||p.document==='comparison-report'?'comparison':/提案/.test(topic)||p.document?.includes('proposal')?'proposal':/構造|構成/.test(topic)?'structure':'default');
 let selected;
 if('receipt' in p){
  check(!['fixed','exclude','candidates','needs'].some(k=>k in p));
  selected=packet(p.receipt);
  check(!('context' in p)||p.context===selected.receipt.context);
 }else{
  const fixed=choose(p);
  selected=packet(select({fixed,origin:'fixed' in p?'user':'ai',exclude:p.exclude??[],context},rng));
 }
 const enabled={dykwim:topic.trim().length<18,wgo:['analysis','operations'].includes(brief),
  wtwn:['implementation','planning','decision'].includes(brief),commonPeople:!!delivery.primaryActor||p.persona==='end_user',
  feelItAllAround:brief==='creative',isThisIt:brief==='review'||!!delivery.successCondition};
 const active=Object.keys(magic).filter(k=>options[k]==='on'||(options[k]!=='off'&&enabled[k]));
 const lines=[topic,brief+' / '+briefs[brief]];
 if(p.persona)lines.push('視点　'+personas[p.persona].join('　'));
 for(const id of active)lines.push(magic[id].join('　'));
 if(doc)lines.push('成果物　'+doc[0]+(doc[2]?'（推奨形式 '+doc[2]+'）':'')+'　'+doc[3]);
 for(const [k,v] of Object.entries(delivery))lines.push(contract[k]+'　'+v);
 for(const {id,name} of selected.cards)lines.push(id+' '+name+'　'+applyContext(id,selected.receipt.context));
 lines.push(synthesis,'依頼の形式を優先し、成果物を返してください。判断を変える不足だけを明示し、未確認の事実を補わないでください。');
 return {...selected,priorities:p.receipt?null:p.needs??{},composition:composition(selected.cards),brief,active,prompt:lines.join('\n')};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(compile(JSON.parse(readFileSync(0,'utf8').replace(/^\uFEFF/,''))),null,2))}
 catch{console.error('入力を確認してください。READMEの利用例を参照。');process.exitCode=1}
}
