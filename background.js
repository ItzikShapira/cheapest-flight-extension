// Cheapest flight for the exact package searched, across sources
// (Kiwi, Duffel, Aviasales via lowest.flights), with flexible dates,
// nearby airports and self-transfer stitching. No key needed.
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type !== 'cheapest') return;
  (async () => {
    try {
      if (!msg.to && msg.query) {
        const stop = new Set(['טיסה','טיסות','זולה','זולות','זול','flights','flight','cheap','from','to','אל','ל','מ','the','best','price','מחיר','דיל','דילים']);
        const words = msg.query.toLowerCase().split(/[^a-z\u0590-\u05ff]+/).filter(w => w.length > 2 && !stop.has(w));
        const tries = [];
        for (let i = 0; i + 1 < words.length; i++) tries.push(words[i] + ' ' + words[i + 1]);
        tries.push(...words);
        for (const w of tries) {
          const pr = await fetch(`https://lowest.flights/api/v1/places?q=${encodeURIComponent(w)}&limit=1`);
          const pj = await pr.json();
          if (pj.places && pj.places[0]) { msg.to = pj.places[0].code; break; }
        }
      }
      if (!msg.to) { sendResponse({ error: 'no-destination' }); return; }
      const params = new URLSearchParams({
        origin: msg.from, destination: msg.to,
        departureDate: msg.depart, returnDate: msg.ret,
        flexDays: '3', currency: 'ILS', adults: String(msg.adults || 1),
        checkedBagsPerAdult: String(msg.bag || 0),
        nearbyAirports: 'true', limit: '5'
      });
      const r = await fetch(`https://lowest.flights/api/v1/search?${params}`);
      const j = await r.json();
      const o = j.cheapest || j.cheapestSensible;
      if (o) {
        const leg = (o.legs || [])[0] || {};
        const ret = (o.legs || [])[1] || {};
        sendResponse({
          price: Math.round(o.displayPrice || o.price),
          depart: leg.departureTime, ret: ret.departureTime,
          airline: (o.carrierNames || []).join(', '),
          route: `${leg.origin || msg.from} ← ${leg.destination || msg.to}`,
          note: `נבדקו: ${(j.sources || []).filter(s => s.offerCount).map(s => s.source).join(', ')}` +
            (o.dateShift && (o.dateShift.outboundDays || o.dateShift.returnDays) ? ' · בתאריך זול יותר' : '') +
            (o.bagsKnown ? '' : ' · מזוודה לא ידועה, בדקו בהזמנה'),
          link: o.bookingLink || j.searchUrl
        });
        return;
      }
      // Fallback: cheapest days in the next two months
      const now = new Date(); let best = null;
      for (const n of [0, 1]) {
        const d = new Date(now.getFullYear(), now.getMonth() + n, 1);
        const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const cr = await fetch(`https://lowest.flights/api/v1/calendar?origin=${msg.from}&destination=${msg.to}&currency=ILS&month=${month}&tripDays=7`);
        const cj = await cr.json();
        for (const day of (cj.days || [])) if (day.price && (!best || day.price < best.price)) best = day;
      }
      sendResponse(best
        ? { price: Math.round(best.price), depart: best.date, ret: best.returnDate, route: `${msg.from} ← ${msg.to}`, note: 'הכי זול בחודשיים הקרובים', link: best.bookingUrl || best.searchUrl }
        : { error: 'none' });
    } catch (e) { sendResponse({ error: 'fetch' }); }
  })();
  return true;
});
