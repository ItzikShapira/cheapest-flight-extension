(() => {
  if (document.getElementById('cheapest-flight-panel')) return;
  const query = new URLSearchParams(location.search).get('q') || document.title || '';
  if (location.pathname.startsWith('/search') &&
      !/(flight|טיסה|טיסות|\b[A-Z]{3}\b.*\b[A-Z]{3}\b)/i.test(query)) return;

  const panel = document.createElement('div');
  panel.id = 'cheapest-flight-panel';
  panel.dir = 'rtl';
  panel.style.cssText = 'position:fixed;bottom:20px;left:20px;z-index:2147483647;width:290px;' +
    'background:#0f5132;color:#fff;border-radius:16px;padding:16px;' +
    'font-family:Arial,sans-serif;box-shadow:0 14px 40px rgba(0,0,0,.35)';

  const head = document.createElement('div');
  head.style.cssText = 'display:flex;justify-content:space-between;align-items:center';
  const title = document.createElement('b');
  title.textContent = '💰 מחפש לך טיסה זולה';
  const close = document.createElement('button');
  close.textContent = '×';
  close.style.cssText = 'border:0;background:none;color:#fff;font-size:20px;cursor:pointer';
  close.onclick = () => panel.remove();
  head.append(title, close);

  const box = document.createElement('div');
  box.style.cssText = 'margin-top:8px;line-height:1.6';
  box.textContent = 'מחפש בכל האתרים…';
  panel.append(head, box);
  document.body.appendChild(panel);

  const cities = {
    'מילאנו':'MXP',milan:'MXP','קרקוב':'KRK',krakow:'KRK','לונדון':'LON',london:'LON',
    'פריז':'PAR',paris:'PAR','רומא':'ROM',rome:'ROM','אתונה':'ATH',athens:'ATH',
    'לרנקה':'LCA',larnaca:'LCA','בודפשט':'BUD',budapest:'BUD','פראג':'PRG',prague:'PRG',
    'וינה':'VIE',vienna:'VIE','ברלין':'BER',berlin:'BER','אמסטרדם':'AMS',amsterdam:'AMS',
    'ברצלונה':'BCN',barcelona:'BCN','מדריד':'MAD',madrid:'MAD','דובאי':'DXB',dubai:'DXB',
    'אנטליה':'AYT',antalya:'AYT','סופיה':'SOF',sofia:'SOF','בוקרשט':'OTP',bucharest:'OTP',
    'ורשה':'WAW',warsaw:'WAW','ניו יורק':'NYC','new york':'NYC','לוס אנגלס':'LAX','לוס אנג׳לס':'LAX',
    'מיאמי':'MIA',miami:'MIA','טורונטו':'YYZ',toronto:'YYZ','בנגקוק':'BKK',bangkok:'BKK',
    'טוקיו':'TYO',tokyo:'TYO','דלהי':'DEL','מומבאי':'BOM','סינגפור':'SIN',singapore:'SIN',
    'ציריך':'ZRH',zurich:'ZRH','מינכן':'MUC',munich:'MUC','פרנקפורט':'FRA',frankfurt:'FRA',
    'בריסל':'BRU',brussels:'BRU','ליסבון':'LIS',lisbon:'LIS','דבלין':'DUB',dublin:'DUB',
    'קופנהגן':'CPH',copenhagen:'CPH','שטוקהולם':'STO',stockholm:'STO','אוסלו':'OSL',oslo:'OSL',
    'הלסינקי':'HEL',helsinki:'HEL','טביליסי':'TBS',tbilisi:'TBS','באטומי':'BUS',batumi:'BUS',
    'ירוואן':'EVN','בקו':'GYD',baku:'GYD','איסטנבול':'IST',istanbul:'IST','קהיר':'CAI',cairo:'CAI',
    'מרקש':'RAK','קזבלנקה':'CMN','ונציה':'VCE',venice:'VCE','נאפולי':'NAP',naples:'NAP',
    'פלרמו':'PMO','קטניה':'CTA','סלוניקי':'SKG','הרקליון':'HER','כרתים':'HER','רודוס':'RHO',
    'קוס':'KGS','מיקונוס':'JMK','סנטוריני':'JTR','קורפו':'CFU','פאפוס':'PFO',paphos:'PFO',
    'ולנסיה':'VLC',valencia:'VLC','מלאגה':'AGP','פלמה':'PMI','טנריף':'TFS','ניס':'NCE',nice:'NCE',
    'מרסיי':'MRS','ליון':'LYS','ג׳נבה':'GVA',geneva:'GVA','זגרב':'ZAG','בלגרד':'BEG',belgrade:'BEG',
    'לובליאנה':'LJU','ברטיסלבה':'BTS','גדנסק':'GDN','פוזנן':'POZ','קטוביץ':'KTW','וורוצלב':'WRO',
    'ריגה':'RIX',riga:'RIX','וילנה':'VNO',vilnius:'VNO','טאלין':'TLL','קישינב':'RMO','מינסק':'MSQ',
    'אילת':'ETM','חיפה':'HFA'
  };
  const codes = [...query.toUpperCase().matchAll(/\b[A-Z]{3}\b/g)].map(m => m[0]);
  let dest = codes.find(c => c !== 'TLV') || '';
  if (!dest) {
    const q = query.toLowerCase();
    for (const k of Object.keys(cities).sort((a,b)=>b.length-a.length)) if (q.includes(k)) { dest = cities[k]; break; }
  }

  const toIls = { '₪': 1, '$': 3.7, '€': 4.0 };
  const priceRe = /([₪$€])\s?(\d[\d,]*)|(\d[\d,]*)\s?(₪|ש"ח|שח)/g;

  let bestShownIls = Infinity;
  let highlighted = null;
  let askedExternal = false;
  let externalPrice = Infinity;

  function note(text) {
    const s = document.createElement('div');
    s.style.fontSize = '12px';
    s.textContent = text;
    box.appendChild(s);
  }

  function askExternal(pagePriceIls) {
    if (askedExternal || typeof chrome === 'undefined' || !chrome.runtime) return;
    askedExternal = true;
    const qDates = [...query.matchAll(/(\d{4})-(\d{2})-(\d{2})/g)].map(m => m[0]);
    const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
    chrome.runtime.sendMessage({ type: 'cheapest', from: 'TLV', to: dest,
      depart: qDates[0] || plus(30), ret: qDates[1] || plus(37),
      adults: Number((query.match(/(\d+)\s*(נוסעים|מבוגרים|adults|passengers)/i) || [])[1] || 1),
      bag: /מזוודה|checked bag/i.test(query) ? 1 : 0, query }, res => {
      if (!panel.isConnected) return;
      if (!res || res.error) { box.textContent = 'לא נמצאה טיסה ליעד הזה כרגע (' + ((res && res.error) || 'no-response') + '). נסו יעד עם קוד שדה, למשל TLV to MXP.'; return; }
      if (res.price && res.price < pagePriceIls) {
        externalPrice = res.price;
        box.replaceChildren();
        const big = document.createElement('div');
        big.style.cssText = 'font-size:22px;font-weight:bold';
        big.textContent = `🎉 מצאתי לך טיסה ב־₪${res.price.toLocaleString('he-IL')}`;
        const sub = document.createElement('div');
        sub.style.fontSize = '13px';
        sub.textContent =
          `הלוך ושוב · ${String(res.depart || '').slice(0, 10)}` +
          (res.ret ? ` ← ${String(res.ret).slice(0, 10)}` : '') +
          ` · ${res.note || 'הכי זול שנמצא בכל האתרים שנבדקו'}`;
        const a = document.createElement('a');
        a.href = res.link;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = 'פתח את הדיל';
        a.style.cssText = 'display:block;text-align:center;margin-top:10px;padding:11px;' +
          'border-radius:11px;background:#fff;color:#0f5132;font-weight:bold;text-decoration:none';
        box.append(big, sub, a);
      } else if (res.price) {
        box.textContent = `בדקתי בכל האתרים: הכי זול בחוץ ₪${res.price.toLocaleString('he-IL')}` + (isFinite(pagePriceIls) ? `, בדף שלך ₪${Math.round(pagePriceIls).toLocaleString('he-IL')} — לא מצאתי זול יותר, המחיר שלך טוב.` : '.');
      }
    });
  }

  function findBest() {
    let best = null;
    let seen = 0;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (panel.contains(node)) return NodeFilter.FILTER_REJECT;
        const p = node.parentElement;
        if (!p || p.closest('script,style,noscript')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let node;
    while ((node = walker.nextNode()) && seen < 12000) {
      seen++;
      const t = node.nodeValue || '';
      if (t.length < 2 || t.length > 200) continue;
      priceRe.lastIndex = 0;
      let m;
      while ((m = priceRe.exec(t))) {
        const symbol = m[1] || '₪';
        const amount = Number((m[2] || m[3]).replaceAll(',', ''));
        if (!amount || amount < 10 || amount > 30000) continue;
        const ils = amount * (toIls[symbol] || 1);
        if (!best || ils < best.ils) best = { ils, amount, symbol, el: node.parentElement };
      }
    }
    return best;
  }

  function scan() {
    if (!panel.isConnected) return;
    const best = findBest();
    if (!best) return;
    if (best.ils >= bestShownIls || best.ils >= externalPrice) return;
    bestShownIls = best.ils;
    if (highlighted) highlighted.style.outline = '';
    highlighted = best.el.closest('a') || best.el;
    highlighted.style.outline = '3px solid #22c55e';
    highlighted.style.borderRadius = '12px';
    box.replaceChildren();
    const big = document.createElement('div');
    big.style.cssText = 'font-size:30px;font-weight:bold';
    big.textContent = `${best.symbol}${best.amount.toLocaleString('he-IL')}`;
    const btn = document.createElement('button');
    btn.textContent = 'קח אותי לטיסה הזו';
    btn.style.cssText = 'width:100%;margin-top:10px;padding:11px;border:0;border-radius:11px;' +
      'background:#fff;color:#0f5132;font-weight:bold;cursor:pointer';
    btn.onclick = () => {
      highlighted.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const link = highlighted.closest('a') || highlighted.querySelector('a');
      if (link) link.click();
    };
    box.append(big, btn);
    askExternal(best.ils);
  }

  const idle = window.requestIdleCallback
    ? cb => window.requestIdleCallback(cb, { timeout: 1500 })
    : cb => setTimeout(cb, 300);
  box.textContent = dest ? ('זיהיתי יעד: ' + dest + ' · מחפש את המחיר הכי זול בכל האתרים…') : 'מחפש את המחיר הכי זול בכל האתרים…';
  setTimeout(() => askExternal(bestShownIls), 2500);
  idle(scan);
  setTimeout(() => idle(scan), 3000);
})();
