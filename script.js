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

// "Order on WhatsApp" buttons preselect the oil in the form
document.querySelectorAll('.wa').forEach(b => b.addEventListener('click', () => {
  document.getElementById('oilSelect').value = b.dataset.oil;
}));

// order form -> WhatsApp
document.getElementById('orderForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const msg = `Hello Ayura Foods, I'm ${f.name}. I'd like to order ${f.qty} of ${f.oil} in ${f.pack}.` + (f.city ? ` Delivery: ${f.city}.` : '') + ` Please share price and availability.`;
  open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank');
});

document.getElementById('yr').textContent = new Date().getFullYear();
