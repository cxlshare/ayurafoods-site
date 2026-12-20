// WhatsApp number (country code + number, no + or spaces)
const WHATSAPP_NUMBER = "918125006716";

// mobile menu
const nav = document.getElementById('nav');
document.getElementById('menuBtn').addEventListener('click', () => nav.classList.toggle('open'));
nav.addEventListener('click', e => { if (e.target.tagName === 'A') nav.classList.remove('open'); });

// scroll progress bar + process flow line
const bar = document.getElementById('progress');
const flowBox = document.getElementById('flowBox');
const flowFill = document.getElementById('flowFill');
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.width = (scrollY / max * 100) + '%';
  const r = flowBox.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, (innerHeight * .75 - r.top) / (r.height + innerHeight * .1)));
  flowFill.style.width = (p * 100) + '%';
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// scroll reveal
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('show'); io.unobserve(e.target); }
}), { threshold: .15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// packaging toggle + live price on every product / combo card
const PACK = { tin: 'Eco-Friendly Tin (plastic-free)', bottle: 'Budget-Friendly Plastic Bottle' };
document.querySelectorAll('.product').forEach(card => {
  const setMode = mode => {
    card.dataset.mode = mode;
    card.querySelectorAll('.pk-toggle button').forEach(b => b.classList.toggle('on', b.dataset.pack === mode));
    const fmt = n => '₹' + (+n).toLocaleString('en-IN');
    const price = +card.dataset[mode], mrp = +card.dataset['mrp' + mode[0].toUpperCase() + mode.slice(1)] || 0;
    card.querySelector('.amt').textContent = price ? fmt(price) : 'Price on WhatsApp';
    const m = card.querySelector('.mrp'), sv = card.querySelector('.save'), on = mrp > price;
    m.classList.toggle('on', on); sv.classList.toggle('on', on);
    if (on) { m.textContent = 'MRP ' + fmt(mrp); sv.textContent = 'Save ' + Math.round((mrp - price) / mrp * 100) + '%'; }
  };
  card.querySelectorAll('.pk-toggle button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.pack)));
  setMode(card.dataset.tin ? 'tin' : 'bottle');
  card.querySelector('.wa').addEventListener('click', () => {
    document.getElementById('oilSelect').value = card.dataset.oil;
    document.querySelector('[name=pack]').value = PACK[card.dataset.mode];
    syncPack();
  });
});

// coconut oil is bottle-only: disable the tin option in the form
function syncPack() {
  const oil = document.getElementById('oilSelect').value, pack = document.querySelector('[name=pack]');
  const tin = [...pack.options].find(o => o.value === PACK.tin);
  tin.disabled = oil === 'Coconut Oil';
  if (tin.disabled && pack.value === PACK.tin) pack.value = PACK.bottle;
}
document.getElementById('oilSelect').addEventListener('change', syncPack);

// ---- order summary with live total ----
const PRICES = {};
document.querySelectorAll('.product').forEach(c => {
  PRICES[c.dataset.oil] = { tin: +c.dataset.tin || 0, bottle: +c.dataset.bottle || 0,
    mrpTin: +c.dataset.mrpTin || 0, mrpBottle: +c.dataset.mrpBottle || 0,
    unit: c.querySelector('.price small').textContent.replace(/^\/\s*/, '') };
});
const form = document.getElementById('orderForm'), summary = document.getElementById('summary');
const inr = n => '₹' + n.toLocaleString('en-IN');
function calc() {
  const oil = form.oil.value, pack = form.pack.value, qty = Math.max(1, Math.min(99, parseInt(form.qty.value) || 1));
  const p = PRICES[oil]; if (!p || !pack) return null;
  const mode = pack === PACK.tin ? 'tin' : 'bottle';
  const price = p[mode], mrp = mode === 'tin' ? p.mrpTin : p.mrpBottle;
  if (!price) return null;
  return { oil, pack, qty, unit: p.unit, price, mrp, total: price * qty, mrpTotal: mrp * qty };
}
function renderSummary() {
  const r = calc();
  if (!r) { summary.textContent = 'Choose an oil and packaging to see your total.'; return; }
  const save = r.mrp > r.price ? `<div class="row sv"><span>You save</span><span>${inr(r.mrpTotal - r.total)}</span></div>` : '';
  summary.innerHTML = `<div class="row"><span>${r.oil} (${r.unit.replace('for ','')}) × ${r.qty}</span><span>${r.mrp > r.price ? '<s>' + inr(r.mrpTotal) + '</s> ' : ''}${inr(r.total)}</span></div>${save}
    <div class="row total"><span>Estimated total</span><span>${inr(r.total)}</span></div>
    <small>Prices may vary as per market. Final amount is confirmed on WhatsApp.</small>`;
}
['oil', 'pack', 'qty'].forEach(n => form[n].addEventListener('input', renderSummary));
form.oil.addEventListener('change', () => { syncPack(); renderSummary(); });
document.querySelectorAll('.wa').forEach(b => b.addEventListener('click', () => setTimeout(renderSummary, 0)));
renderSummary();

// order form -> WhatsApp
form.addEventListener('submit', e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target)), r = calc();
  const msg = `Hello Ayura Foods, I'm ${f.name}.\nOrder: ${f.qty} x ${f.oil} (${r ? r.unit.replace('for ', '') : ''}) in ${f.pack}.`
    + (r ? `\nEstimated total: ${inr(r.total)} (${inr(r.price)} each${r.mrp > r.price ? ', MRP ' + inr(r.mrp) : ''})` : '')
    + (f.city ? `\nDelivery: ${f.city}` : '')
    + (f.address ? `\nAddress: ${f.address}` : '')
    + (f.maplink ? `\nMy location: ${f.maplink}` : '')
    + `\nPlease confirm availability and final price.`;
  open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank');
});

document.getElementById('yr').textContent = new Date().getFullYear();

// share customer's location -> Google Maps link added to the WhatsApp message
const locBtn = document.getElementById('locBtn'), locStatus = document.getElementById('locStatus'), mapLink = document.getElementById('mapLink');
locBtn.addEventListener('click', () => {
  if (!navigator.geolocation) { locStatus.className = 'loc-status err'; locStatus.textContent = 'Location is not supported on this device. Please type your address instead.'; return; }
  locStatus.className = 'loc-status'; locStatus.textContent = 'Getting your location…';
  navigator.geolocation.getCurrentPosition(pos => {
    const { latitude, longitude } = pos.coords;
    mapLink.value = `https://www.google.com/maps?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
    locStatus.className = 'loc-status ok'; locStatus.textContent = '✔ Location added – it will be included in your WhatsApp order.';
    locBtn.textContent = '📍 Update my location';
  }, () => {
    locStatus.className = 'loc-status err'; locStatus.textContent = 'Could not get your location (permission denied?). Please type your address instead.';
  }, { enableHighAccuracy: true, timeout: 15000 });
});
