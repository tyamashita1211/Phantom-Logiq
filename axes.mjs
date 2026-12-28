import {readFileSync} from 'node:fs';
const views=JSON.parse(readFileSync(new URL('./perspectives.json',import.meta.url),'utf8'));
const keys=['eval','prosp','creat','prod'];
const byAxis=fn=>Object.fromEntries(keys.map(k=>[k,fn(k)]));

// Priorities apply only to the chosen slot. Equal priorities share one tier.
export function preferred(ids,needs){
 const tiers=[3,2,1].map(n=>keys.filter(k=>needs[k]===n)).filter(t=>t.length);
 const sum=(id,t)=>t.reduce((n,k)=>n+views[id][k],0);
 return [...ids].sort((a,b)=>{
  for(const tier of tiers){
   const delta=sum(b,tier)-sum(a,tier);
   if(delta)return delta;
  }
  return a.localeCompare(b);
 })[0];
}

// Ver.11.1 uses the rounded per-axis means before population standard deviation.
export function composition(cards){
 const individual=cards.map(({id})=>({id,...byAxis(k=>views[id][k])}));
 const average=byAxis(k=>Math.round(individual.reduce((n,row)=>n+row[k],0)/individual.length));
 const values=Object.values(average);
 const mean=values.reduce((a,b)=>a+b,0)/values.length;
 const variance=values.reduce((n,x)=>n+(x-mean)**2,0)/values.length;
 const balanceIndex=Math.round(Math.max(0,Math.min(100,100-Math.sqrt(variance)*1.65)));
 return {individual,average,balanceIndex};
}
