(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ProductCompareCore=api;})(typeof self!=='undefined'?self:this,function(){
'use strict';
const money=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?v:null;
const norm=v=>String(v||'').normalize('NFKC').trim().toUpperCase();
function identityMatch(query,offer){
 if(!query||typeof query!=='object'||!offer||typeof offer!=='object')return false;
 const jan=norm(query.jan),model=norm(query.model);
 if(jan)return /^\d{8}$|^\d{13}$/.test(jan)&&jan===norm(offer.jan);
 return !!model&&model===norm(offer.model)&&!!norm(query.brand)&&norm(query.brand)===norm(offer.brand);
}
function evaluate(query,offer){
 if(!identityMatch(query,offer)||offer.condition!==(query.condition||'new')||offer.stock!=='in_stock')return null;
 const price=money(offer.price),shipping=money(offer.shipping),points=money(offer.points);
 if(price===null||shipping===null||points===null||points>price+shipping||!Number.isSafeInteger(price+shipping))return null;
 let url;try{url=new URL(offer.url);if(url.protocol!=='https:')return null}catch(e){return null}
 return {...offer,price,shipping,points,total:price+shipping,effective:price+shipping-points};
}
function rank(query,offers){return (Array.isArray(offers)?offers:[]).map(o=>evaluate(query,o)).filter(Boolean).sort((a,b)=>a.effective-b.effective||a.total-b.total);}
function providerStatus(response){if(!response||response.status!=='ok')return 'unavailable';return Array.isArray(response.offers)?(response.offers.length?'found':'no_results'):'unavailable';}
return {identityMatch,evaluate,rank,providerStatus};
});