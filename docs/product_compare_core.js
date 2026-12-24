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
function simulate(query,offer,settings={}){
 const base=evaluate(query,offer);if(!base)return null;
 const coupon=money(settings.confirmedCoupon??0),extra=money(settings.confirmedExtraPoints??0);
 const value=settings.pointValue??1;
 if(coupon===null||extra===null||coupon>base.price||typeof value!=='number'||!Number.isFinite(value)||value<0||value>1)return null;
 const payable=base.total-coupon,points=base.points+extra;
 if(!Number.isSafeInteger(points)||points>payable)return null;
 return {...base,coupon,payable,points,pointValue:value,effective:payable-Math.floor(points*value)};
}
function compareTiming(today,future){
 const valid=x=>x&&Number.isSafeInteger(x.effective)&&x.effective>=0;
 const current=(Array.isArray(today)?today:[]).filter(valid).sort((a,b)=>a.effective-b.effective)[0]||null;
 const next=(Array.isArray(future)?future:[]).filter(valid).sort((a,b)=>a.effective-b.effective||String(a.date).localeCompare(String(b.date)))[0]||null;
 return {current,next,savings:current&&next?current.effective-next.effective:null,assumption:'current_price_unchanged'};
}
return {identityMatch,evaluate,rank,providerStatus,simulate,compareTiming};
});