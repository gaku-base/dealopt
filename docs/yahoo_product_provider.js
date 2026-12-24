'use strict';
const endpoint='https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch';
function requestUrl(query,appid){
 if(typeof appid!=='string'||!appid.trim())throw Error('missing_client_id');
 const q=String(query??'').normalize('NFKC').trim();if(!q)throw Error('empty_query');
 const u=new URL(endpoint);u.searchParams.set('appid',appid);u.searchParams.set(/^\d{8}$|^\d{13}$/.test(q)?'jan_code':'query',q);
 u.searchParams.set('condition','new');u.searchParams.set('in_stock','true');u.searchParams.set('results','50');u.searchParams.set('sort','-score');return u;
}
const money=v=>Number.isSafeInteger(v)&&v>=0?v:null;
function normalize(payload){
 if(!payload||!Array.isArray(payload.hits)||!Number.isSafeInteger(payload.totalResultsAvailable)||payload.totalResultsAvailable<0)return {status:'error',offers:[]};
 if(!payload.hits.length&&payload.totalResultsAvailable>0)return {status:'error',offers:[]};
 return {status:'ok',total:payload.totalResultsAvailable,offers:payload.hits.filter(h=>h&&typeof h.name==='string').map(h=>({provider:'yahoo',name:h.name,jan:h.janCode||'',brand:h.brand?.name||'',model:'',condition:h.condition,stock:h.inStock===true?'in_stock':h.inStock===false?'out_of_stock':'unknown',price:h.priceLabel?.taxable===true?money(h.price):null,shipping:h.shipping?.code===2?0:null,points:money(h.point?.lyLimitedBonusAmount),seller:h.seller?.name||'',sellerId:h.seller?.sellerId||'',url:h.url,image:h.image?.medium||'',pointScope:'store_only',identity:'unconfirmed'}))};
}
let lastStart=0,queue=Promise.resolve();
function search(query,appid,fetcher=fetch){const task=queue.then(async()=>{if(!appid)return {status:'not_configured',offers:[]};await new Promise(resolve=>setTimeout(resolve,Math.max(0,1200-(Date.now()-lastStart))));lastStart=Date.now();return searchOnce(query,appid,fetcher);});queue=task.catch(()=>{});return task;}
async function searchOnce(query,appid,fetcher=fetch){
 if(!appid)return {status:'not_configured',offers:[]};
 try{const res=await fetcher(requestUrl(query,appid),{signal:AbortSignal.timeout(15000)});if(!res.ok)return {status:res.status===429?'rate_limited':'error',httpStatus:res.status,offers:[]};return normalize(await res.json());}catch{return {status:'error',offers:[]};}
}
if(typeof module==='object'&&module.exports)module.exports={requestUrl,normalize,search};
