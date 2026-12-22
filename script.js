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
    const mode = card.dataset.mode;
    add(card.dataset.oil, mode, 1);
    toast(`Added ${card.dataset.oil} (${mode === 'tin' ? 'Tin' : 'Bottle'}) to your order`);
  });
});

// ---------- multi-item order ----------
const fmt = n => '₹' + (+n).toLocaleString('en-IN');
const MODES = { tin: '♻️ Tin', bottle: 'Bottle' };
const LABEL = { tin: 'Tin', bottle: 'Bottle' };
const items = [];                // one entry per product/combo, built from the cards
const cart = {};                 // "oil|mode" -> qty
document.querySelectorAll('.product').forEach(c => items.push({
  oil: c.dataset.oil, combo: c.classList.contains('combo'),
  unit: c.querySelector('.price small').textContent.replace(/^\/\s*/, '').replace('for ', ''),
  imgs: { tin: [...c.querySelectorAll('img.img-tin')].map(i => i.src), bottle: [...c.querySelectorAll('img.img-bottle')].map(i => i.src) },
  tin: +c.dataset.tin || 0, bottle: +c.dataset.bottle || 0,
  mrpTin: +c.dataset.mrpTin || 0, mrpBottle: +c.dataset.mrpBottle || 0
}));
const key = (oil, mode) => oil + '|' + mode;
const find = oil => items.find(i => i.oil === oil);

const box = document.getElementById('orderItems');
function buildRows() {
  let html = '', last = null;
  items.forEach(it => {
    if (it.combo !== last) { html += `<div class="og">${it.combo ? 'COMBO PACKS' : 'SINGLE OILS'}</div>`; last = it.combo; }
    html += `<div class="oi${it.combo ? ' combo-row' : ''}"><div class="oi-h"><b>${it.oil.replace(/^Combo: /, "")}</b><small>${it.unit}</small></div><div class="oi-packs">`;
    ['tin', 'bottle'].forEach(m => {
      const p = it[m], mrp = it[m === 'tin' ? 'mrpTin' : 'mrpBottle'];
      const pics = p ? it.imgs[m].map(u => `<img src="${u}" alt="" loading="lazy">`).join('') : '';
      html += `<div class="oi-line${p ? '' : ' na'}" data-oil="${it.oil}" data-mode="${m}">
        <div class="oi-pics">${pics || '<span class="nopack">Not available</span>'}</div>
        <div class="oi-pk">${MODES[m]}</div>
        <div class="pr">${p ? (mrp > p ? `<s>${fmt(mrp)}</s>` : '') + `<b>${fmt(p)}</b>` : '&nbsp;'}</div>
        <span class="stepper"><button type="button" data-d="-1" aria-label="Remove one" disabled>−</button><span class="q">0</span><button type="button" data-d="1" aria-label="Add one"${p ? '' : ' disabled'}>+</button></span></div>`;
    });
    html += '</div></div>';
  });
  box.innerHTML = html;
}
buildRows();
box.addEventListener('click', e => {
  const b = e.target.closest('.stepper button'); if (!b || b.disabled) return;
  const line = b.closest('.oi-line');
  add(line.dataset.oil, line.dataset.mode, +b.dataset.d);
});

function add(oil, mode, d) {
  const k = key(oil, mode), q = Math.max(0, Math.min(99, (cart[k] || 0) + d));
  if (q) cart[k] = q; else delete cart[k];
  render();
}
function lines() {
  const out = [];
  items.forEach(it => ['tin', 'bottle'].forEach(m => {
    const q = cart[key(it.oil, m)]; if (!q) return;
    const price = it[m], mrp = it[m === 'tin' ? 'mrpTin' : 'mrpBottle'];
    out.push({ it, m, q, price, mrp, total: price * q, mrpTotal: (mrp > price ? mrp : price) * q });
  }));
  return out;
}
const summary = document.getElementById('summary'), cartBar = document.getElementById('cartBar'), cartInfo = document.getElementById('cartInfo');
function render() {
  box.querySelectorAll('.oi-line').forEach(l => {
    const q = cart[key(l.dataset.oil, l.dataset.mode)] || 0;
    l.querySelector('.q').textContent = q; l.classList.toggle('has', q > 0);
    l.querySelector('[data-d="-1"]').disabled = q === 0;
    l.querySelector('[data-d="1"]').disabled = !find(l.dataset.oil)[l.dataset.mode] || q >= 99;
  });
  const ls = lines(), total = ls.reduce((a, l) => a + l.total, 0), mrpTotal = ls.reduce((a, l) => a + l.mrpTotal, 0);
  const packs = ls.reduce((a, l) => a + l.q, 0);
  if (!ls.length) { summary.innerHTML = '<span class="empty">No items yet – use <b>+</b> above to add oils.</span>'; cartBar.hidden = true; return; }
  summary.innerHTML = ls.map(l => `<div class="row"><span>${l.q} × ${l.it.oil} (${l.it.unit}) – ${LABEL[l.m]}</span><span>${fmt(l.total)}</span></div>`).join('')
    + (mrpTotal > total ? `<div class="row sv"><span>You save (vs MRP)</span><span>${fmt(mrpTotal - total)}</span></div>` : '')
    + `<div class="row total"><span>Estimated total (${packs} pack${packs > 1 ? 's' : ''})</span><span>${fmt(total)}</span></div>
       <small>Prices may vary as per market. Final amount is confirmed on WhatsApp.</small>`;
  cartInfo.textContent = `🛒 ${packs} pack${packs > 1 ? 's' : ''} • ${fmt(total)}`;
  cartBar.hidden = false;
}
render();

// hide the floating cart bar while the order section is on screen
new IntersectionObserver(es => { es.forEach(e => cartBar.classList.toggle('away', e.isIntersecting)); }, { threshold: .1 }).observe(document.getElementById('order'));
const st = document.createElement('style'); st.textContent = '.cartbar.away{display:none}'; document.head.appendChild(st);

// small toast
function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200);
}

// send order -> WhatsApp
const form = document.getElementById('orderForm'), errBox = document.getElementById('formErr');
form.addEventListener('submit', e => {
  e.preventDefault();
  const ls = lines(), f = Object.fromEntries(new FormData(form));
  if (!ls.length) { errBox.textContent = 'Please add at least one oil to your order.'; box.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if (!f.name.trim()) { errBox.textContent = 'Please enter your name.'; form.name.focus(); return; }
  if (!f.city.trim()) { errBox.textContent = 'Please enter your city / country.'; form.city.focus(); return; }
  errBox.textContent = '';
  const total = ls.reduce((a, l) => a + l.total, 0), mrpTotal = ls.reduce((a, l) => a + l.mrpTotal, 0);
  const msg = `Hello Ayura Foods, I'm ${f.name.trim()}.\n\nMy order:\n`
    + ls.map((l, i) => `${i + 1}. ${l.it.oil} (${l.it.unit}) – ${LABEL[l.m]} × ${l.q} = ${fmt(l.total)}`).join('\n')
    + `\n\nEstimated total: ${fmt(total)}` + (mrpTotal > total ? ` (saving ${fmt(mrpTotal - total)} vs MRP)` : '')
    + `\n\nDelivery: ${f.city.trim()}` + (f.address.trim() ? `\nAddress: ${f.address.trim()}` : '') + (f.maplink ? `\nMy location: ${f.maplink}` : '')
    + `\n\nPlease confirm availability and final price.`;
  open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank');
});

// feedback -> WhatsApp
const fbForm = document.getElementById('feedbackForm'), fbErr = document.getElementById('fbErr'), rateHint = document.getElementById('rateHint');
const WORDS = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very good', 5: 'Excellent' };
fbForm.addEventListener('change', e => { if (e.target.name === 'rating') rateHint.textContent = e.target.value + ' / 5 – ' + WORDS[e.target.value]; });
fbForm.addEventListener('submit', e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(fbForm));
  if (!f.rating) { fbErr.textContent = 'Please tap a star to rate us.'; return; }
  if (!f.fname.trim()) { fbErr.textContent = 'Please enter your name.'; fbForm.fname.focus(); return; }
  if (!f.ftext.trim()) { fbErr.textContent = 'Please write a few words about your experience.'; fbForm.ftext.focus(); return; }
  fbErr.textContent = '';
  const msg = `Testimonial for Ayura Foods\nRating: ${'★'.repeat(+f.rating)}${'☆'.repeat(5 - f.rating)} (${f.rating}/5)\n`
    + (f.foil ? `Product: ${f.foil}\n` : '') + `\n"${f.ftext.trim()}"\n\n– ${f.fname.trim()}` + (f.fcity.trim() ? `, ${f.fcity.trim()}` : '')
    + `\n\n${f.share ? '✔ You may show my testimonial on the website.' : '✖ Please keep my testimonial private.'}`;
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

// customer reviews (edit reviews.js to add real ones)
function renderReviews(list) {
  const box = document.getElementById('reviewList');
  const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  if (!list.length) {
    box.innerHTML = `<article class="rv invite"><div class="big">💚</div><b>Be one of our first testimonials</b>
      <q>Tried an Ayura oil? Tell us how it was – we read every message and share the best testimonials here.</q></article>`;
    return;
  }
  box.innerHTML = list.map(r => {
    const n = Math.max(1, Math.min(5, +r.rating || 5));
    return `<article class="rv reveal show"><div class="st" aria-label="${n} out of 5">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></div>
      <q>“${esc(r.text)}”</q><div class="by"><b>${esc(r.name)}</b>${r.city ? ', ' + esc(r.city) : ''}${r.oil ? ' • ' + esc(r.oil) : ''}</div></article>`;
  }).join('');
}
renderReviews(window.AYURA_REVIEWS || []);

// gallery: videos play (muted) while on screen; tap a tile to view larger
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vids = document.querySelectorAll('.gv video');
  if (!reduce) {
    const vio = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .4 });
    vids.forEach(v => vio.observe(v));
  }
  const lb = document.createElement('div'); lb.className = 'lightbox'; lb.innerHTML = '<button aria-label="Close">×</button><div class="lb-body"></div>';
  document.body.appendChild(lb);
  const body = lb.querySelector('.lb-body'), close = () => { lb.classList.remove('open'); body.innerHTML = ''; };
  lb.addEventListener('click', e => { if (e.target === lb || e.target.tagName === 'BUTTON') close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.querySelectorAll('.gallery figure').forEach(f => f.addEventListener('click', () => {
    const v = f.querySelector('video'), i = f.querySelector('img');
    body.innerHTML = v ? `<video src="${v.querySelector('source').src}" controls autoplay loop playsinline muted></video>` : `<img src="${i.src}" alt="${i.alt}">`;
    lb.classList.add('open');
  }));
})();
