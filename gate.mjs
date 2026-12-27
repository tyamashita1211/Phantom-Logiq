import {randomInt, createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';

const file = fileURLToPath(import.meta.url);
const base = fileURLToPath(new URL('./',import.meta.url));
const text = readFileSync(base+'index.json','utf8').replaceAll('\r\n','\n');
export const index = JSON.parse(text);
const ids = index.map(row=>row.id);
const sha = s => createHash('sha256').update(s).digest('hex');
const version = {rules:1, catalog:sha(text), selector:sha(readFileSync(file,'utf8').replaceAll('\r\n','\n'))};
const modes = ['random','hybrid-b','hybrid-a','fixed'];
const policy = {audit:['59','13','63'],operations:['48','47'],business:['32','36'],creative:['54'],discovery:[]};
const contexts = ['default','proposal','comparison','naming','structure'];
function check(ok,msg){if(!ok) throw Error(msg)}
function revision(){
  try {return execFileSync('git',['rev-parse','HEAD'],{cwd:base,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}
  catch {return null}
}
export function draw(pool,count,rng=randomInt){
  check(Number.isInteger(count)&&count>=0&&count<=pool.length,'candidate shortage');
  const rest=[...pool], picked=[];
  while(picked.length<count){
    const n=rng(rest.length);
    check(Number.isInteger(n)&&n>=0&&n<rest.length,'invalid draw');
    picked.push(rest.splice(n,1)[0]);
  }
  return picked;
}
export function select(input,rng=randomInt,commit=revision()){
  const {mode='auto',profile=null,exclude=[],context='default',origin='user'}=input;
  check(['auto',...modes].includes(mode)&&contexts.includes(context),'invalid mode/context');
  check(profile===null||Object.hasOwn(policy,profile),'unknown profile');
  check(['user','ai'].includes(origin),'invalid origin');
  const fixed=input.fixed??policy[profile];
  check(Array.isArray(fixed)&&Array.isArray(exclude),'supply fixed IDs or a profile');
  const all=[...fixed,...exclude];
  check(all.every(id=>ids.includes(id))&&new Set(all).size===all.length,'invalid, duplicate or excluded ID');
  check(fixed.length<=3&&(mode==='auto'||mode===modes[fixed.length]),'mode/fixed mismatch');
  const pool=ids.filter(id=>!all.includes(id));
  const drawn=draw(pool,3-fixed.length,rng);
  return {...version,commit,mode:modes[fixed.length],profile:input.fixed==null?profile:null,
          context,origin:input.fixed==null?'rule':origin,fixed:[...fixed],exclude:[...exclude],pool,drawn};
}
export function replay(record){
  check(record.commit===null||/^[a-f0-9]{40}$/.test(record.commit),'invalid revision');
  check(Array.isArray(record.drawn)&&Array.isArray(record.pool),'invalid receipt');
  const rest=[...record.pool];
  let i=0;
  const expected=select({mode:record.mode,context:record.context,exclude:record.exclude,
    ...(record.origin==='rule'?{profile:record.profile}:{fixed:record.fixed,origin:record.origin})},
    ()=>{const n=rest.indexOf(record.drawn[i++]);rest.splice(n,1);return n},record.commit);
  check(isDeepStrictEqual(record,expected),'receipt or version mismatch');
  return expected;
}
export function packet(record){
  const r=replay(record);
  const cards=[...r.fixed,...r.drawn].map(id=>index.find(x=>x.id===id));
  return {receipt:r,cards,pairs:[0,1,2].map(i=>({pair:[cards[i].id,cards[(i+1)%3].id],challenge:cards[(i+2)%3].id}))};
}
if(process.argv[1]&&resolve(process.argv[1])===file){
  try{
    const input=JSON.parse(readFileSync(0,'utf8').replace(/^\uFEFF/,''));
    console.log(JSON.stringify(packet(input.receipt??select(input)),null,2));
  } catch(e){console.error('Selection failed. Check input, version and random source.');process.exitCode=1}
}
