import {readFileSync,writeFileSync} from 'node:fs';
import {index,draw} from './gate.mjs';
import {plan,promptFor,suggestions} from './explore.mjs';
const file=n=>new URL(n,import.meta.url);
const read=n=>readFileSync(file(n),'utf8').replaceAll('\r\n','\n');
const data=JSON.stringify({index,cues:JSON.parse(read('cues.json'))}).replaceAll('<','\\u003c');
const core=[draw,plan,promptFor,suggestions].map(f=>String(f).replaceAll('\r\n','\n')).join('\n');
const html=read('offline.template.html').replace('/*DATA*/',()=> 'const {index,cues}='+data+';\n'+core);
if(process.argv.includes('--check')){
 if(html!==read('Phantom-Logiq.html'))throw Error('Rebuild offline tool');
}else writeFileSync(file('Phantom-Logiq.html'),html);
