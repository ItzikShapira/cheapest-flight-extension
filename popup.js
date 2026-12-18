const $=id=>document.getElementById(id);
const today=new Date(), plus=d=>{const x=new Date(today);x.setDate(x.getDate()+d);return x.toISOString().slice(0,10)};
$('depart').value=plus(30); $('return').value=plus(37);
chrome.storage.local.get('lastSearch',d=>{if(!d.lastSearch)return;for(const k in d.lastSearch){const el=$(k);if(!el)continue;el.type==='checkbox'?el.checked=d.lastSearch[k]:el.value=d.lastSearch[k]}});
$('search').onclick=()=>{
 const v={from:$('from').value.trim().toUpperCase(),to:$('to').value.trim().toUpperCase(),depart:$('depart').value,return:$('return').value,passengers:$('passengers').value,bag:$('bag').checked,shabbat:$('shabbat').checked,alert:$('alert').checked};
 if(!v.from||!v.to||!v.depart||!v.return){$('saved').textContent='חסרים יעד או תאריכים';return}
 chrome.storage.local.set({lastSearch:v});
 const q=encodeURIComponent(`flights from ${v.from} to ${v.to} ${v.depart} to ${v.return} ${v.passengers} passengers${v.bag?' with checked bag':''}`);
 const urls=[
  `https://www.google.com/travel/flights?q=${q}&curr=ILS`,
  `https://www.skyscanner.co.il/transport/flights/${v.from.toLowerCase()}/${v.to.toLowerCase()}/${v.depart.replaceAll('-','').slice(2)}/${v.return.replaceAll('-','').slice(2)}/?adults=${v.passengers}&currency=ILS`,
  `https://www.kayak.com/flights/${v.from}-${v.to}/${v.depart}/${v.return}/${v.passengers}adults?sort=price_a`,
  `https://www.momondo.com/flight-search/${v.from}-${v.to}/${v.depart}/${v.return}/${v.passengers}adults?sort=price_a`
 ];
 urls.forEach(url=>chrome.tabs.create({url}));
 $('saved').textContent=v.alert?'נשמרה התראת מחיר לחיפוש הזה ✓':'החיפוש נשמר ✓';
};

const shift=(date,n)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
const gf=(from,to,dep,ret,bag)=>`https://www.google.com/travel/flights?q=${encodeURIComponent(`flights from ${from} to ${to} ${dep} to ${ret}${bag?' with checked bag':''}`)}&curr=ILS`;
function renderFlex(v){
  const box=$('flexBox'); if(!$('flex').checked){box.innerHTML='';return}
  let html='<div class="note"><b>שינוי קטן, מחיר אחר:</b><br>';
  for(let n=-3;n<=3;n++){
    const dep=shift(v.depart,n), ret=shift(v.return,n);
    html+=`<button data-dep="${dep}" data-ret="${ret}" style="padding:8px;margin-top:7px;font-size:13px;background:${n===0?'#10233f':'#e8f0fd'};color:${n===0?'#fff':'#1266e3'}">${n===0?'התאריכים שבחרת':(n>0?`+${n}`:n)+' ימים'} · ${dep} ← ${ret}</button>`;
  }
  box.innerHTML=html+'</div>';
  box.querySelectorAll('button').forEach(b=>b.onclick=()=>chrome.tabs.create({url:gf(v.from,v.to,b.dataset.dep,b.dataset.ret,v.bag)}));
}
const oldSearch=$('search').onclick;
$('search').onclick=()=>{
  const v={from:$('from').value.trim().toUpperCase(),to:$('to').value.trim().toUpperCase(),depart:$('depart').value,return:$('return').value,bag:$('bag').checked};
  oldSearch(); renderFlex(v);
  if($('split').checked){
    chrome.tabs.create({url:gf(v.from,v.to,v.depart,v.depart,v.bag)});
    chrome.tabs.create({url:gf(v.to,v.from,v.return,v.return,v.bag)});
  }
  if($('nearby').checked) chrome.tabs.create({url:`https://www.google.com/travel/flights?q=${encodeURIComponent(`cheap flights from ${v.from} area to ${v.to} area ${v.depart} to ${v.return}`)}&curr=ILS`});
};
$('groups').onclick=()=>{
  const from=$('from').value.trim().toUpperCase(), to=$('to').value.trim().toUpperCase();
  const q=encodeURIComponent(`${from} ${to} טיסה זולה דיל`);
  [
   `https://www.facebook.com/search/groups/?q=${encodeURIComponent('טיסות זולות דילים')}`,
   `https://www.facebook.com/search/posts/?q=${q}`,
   `https://www.google.com/search?q=${encodeURIComponent(`site:facebook.com/groups טיסה זולה ${from} ${to}`)}`,
   `https://www.google.com/search?q=${encodeURIComponent(`קבוצות טלגרם וואטסאפ דילים טיסות ${from} ${to}`)}`
  ].forEach(url=>chrome.tabs.create({url}));
};

$('token').onchange=()=>chrome.storage.local.set({tpToken:$('token').value.trim()});
chrome.storage.local.get('tpToken',d=>{if(d.tpToken)$('token').value=d.tpToken});
