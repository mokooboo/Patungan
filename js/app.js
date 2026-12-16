'use strict';

const KEY = 'mokobo.patungan.v2';
const $ = (s) => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 8);
const idr = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.people) && Array.isArray(s.items)) return s;
  } catch {}
  return { people: [], items: [], svc: 0, tax: 10 };
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
}

function calc() {
  const rows = state.people.map((p) => ({ p, sub: 0, lines: [] }));
  let sub = 0, loose = 0;
  for (const it of state.items) {
    const total = it.qty * it.price;
    sub += total;
    const sum = rows.reduce((a, r) => a + (it.take[r.p.id] || 0), 0);
    if (!sum) { loose += total; continue; }
    for (const r of rows) {
      const part = it.take[r.p.id] || 0;
      if (!part) continue;
      const share = total * part / sum;
      r.sub += share;
      r.lines.push({ name: it.name.trim() || 'Tanpa nama', share, part, sum, units: it.qty * part / sum });
    }
  }
  const mult = (1 + state.svc / 100) * (1 + state.tax / 100);
  const exact = rows.map((r) => r.sub * mult);
  const totals = exact.map(Math.floor);
  // sisa rupiah dibagikan ke pecahan terbesar, jadi jumlah tiap orang = total
  let rest = Math.round((sub - loose) * mult) - totals.reduce((a, b) => a + b, 0);
  exact.map((v, i) => [v - totals[i], i]).sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => { if (rest-- > 0) totals[i]++; });
  rows.forEach((r, i) => { r.total = totals[i]; });
  const svcAmt = sub * state.svc / 100;
  return { rows, sub, svcAmt, taxAmt: (sub + svcAmt) * state.tax / 100, grand: Math.round(sub * mult), loose: loose * mult };
}

const summary = (c) => [
  'Patungan ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
  ...c.rows.map((r) => `${r.p.name}: ${idr(r.total)}`),
  `Total: ${idr(c.grand)}`,
].join('\n');

const stepper = (p, n) => `<div class="step${n ? '' : ' off'}" data-p="${p.id}"><span>${esc(p.name)}</span>` +
  `<button type="button" data-step="-1" aria-label="Kurangi ${esc(p.name)}">−</button><output>${n}</output>` +
  `<button type="button" data-step="1" aria-label="Tambah ${esc(p.name)}">+</button></div>`;

const label = (l) => esc(l.name) + (Number.isInteger(l.units) ? (l.units > 1 ? ` ×${l.units}` : '') : ` (${l.part}/${l.sum})`);

function hint(it) {
  const sum = state.people.reduce((a, p) => a + (it.take[p.id] || 0), 0);
  let t = `Total ${idr(it.qty * it.price)}` + (it.qty > 1 ? ` (${it.qty} × ${idr(it.price)}).` : '.');
  if (!sum) t += ' Pilih siapa yang ikut.';
  else if (it.qty > 1 && sum !== it.qty) t += ` Bagian terisi ${sum}, jumlah pesanan ${it.qty}. Total tetap dibagi sesuai perbandingan.`;
  return t;
}

function renderForm() {
  $('#people').innerHTML = state.people.map((p) =>
    `<li class="tag">${esc(p.name)}<button type="button" data-rm-person="${p.id}" aria-label="Hapus ${esc(p.name)}">×</button></li>`).join('');
  $('#items').innerHTML = state.items.map((it) => `
    <div class="item" data-id="${it.id}">
      <input class="field" data-f="name" value="${esc(it.name)}" placeholder="Nama pesanan, mis. Bakso" aria-label="Nama pesanan" maxlength="40">
      <label>Jumlah<input class="field num" data-f="qty" value="${it.qty}" inputmode="numeric" maxlength="3"></label>
      <label>Harga satuan<input class="field num" data-f="price" value="${it.price || ''}" placeholder="0" inputmode="numeric"></label>
      <button class="btn x" type="button" data-rm-item="${it.id}" aria-label="Hapus pesanan">×</button>
      <p class="hint mute"></p>
      <div class="who">${state.people.map((p) => stepper(p, it.take[p.id] || 0)).join('') || '<span class="mute">Tambah orang dulu.</span>'}</div>
    </div>`).join('');
  $('#svc').value = state.svc;
  $('#tax').value = state.tax;
}

function renderResult() {
  const c = calc();
  const ready = state.people.length > 0 && c.sub > 0;
  $('#actions').hidden = !ready;
  if (!ready) {
    $('#out').innerHTML = '<p class="mute">Tambah orang dan pesanan. Hasilnya muncul di sini.</p>';
    return;
  }
  const row = (a, b, cls = '') => `<div class="row ${cls}"><span>${a}</span><span>${b}</span></div>`;
  $('#out').innerHTML =
    c.rows.map((r) => `<div class="person">${row(`<b>${esc(r.p.name)}</b>`, `<b>${idr(r.total)}</b>`, 'head')}${
      r.lines.map((l) => row(label(l), idr(l.share), 'sub')).join('')}</div>`).join('') +
    `<div class="sum">${row('Subtotal', idr(c.sub))}${
      state.svc ? row(`Layanan ${state.svc}%`, idr(c.svcAmt)) : ''}${
      state.tax ? row(`Pajak ${state.tax}%`, idr(c.taxAmt)) : ''}${
      row('Total', idr(c.grand), 'grand')}${
      c.loose > 0.5 ? row('Belum ada yang menanggung', idr(c.loose), 'warn') : ''}</div>`;
  $('#wa').href = 'https://wa.me/?text=' + encodeURIComponent(summary(c));
}

function update(structural) {
  save();
  if (structural) renderForm();
  document.querySelectorAll('.item').forEach((row) => {
    row.querySelector('.hint').textContent = hint(state.items.find((i) => i.id === row.dataset.id));
  });
  renderResult();
}

const findItem = (el) => state.items.find((i) => i.id === el.closest('.item').dataset.id);

$('#f-person').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = e.target.n.value.trim();
  if (!name) return;
  state.people.push({ id: uid(), name });
  e.target.reset();
  update(true);
  e.target.n.focus();
});

$('#add-item').addEventListener('click', () => {
  state.items.push({ id: uid(), name: '', qty: 1, price: 0, take: Object.fromEntries(state.people.map((p) => [p.id, 1])) });
  update(true);
  $('#items .item:last-child [data-f=name]').focus();
});

$('#items').addEventListener('input', (e) => {
  const f = e.target.dataset.f;
  if (!f) return;
  const it = findItem(e.target);
  if (f === 'name') {
    it.name = e.target.value;
  } else {
    const digits = e.target.value.replace(/\D/g, '');
    if (digits !== e.target.value) e.target.value = digits;
    it[f] = parseInt(digits, 10) || (f === 'qty' ? 1 : 0);
  }
  update(false);
});

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { rmPerson, rmItem, step: dir } = b.dataset;
  if (dir) {
    const box = b.closest('.step');
    const it = findItem(box);
    const n = Math.max(0, Math.min(99, (it.take[box.dataset.p] || 0) + Number(dir)));
    it.take[box.dataset.p] = n;
    box.querySelector('output').textContent = n;
    box.classList.toggle('off', !n);
    update(false);
  } else if (rmPerson) {
    state.people = state.people.filter((p) => p.id !== rmPerson);
    state.items.forEach((i) => { delete i.take[rmPerson]; });
    update(true);
  } else if (rmItem) {
    state.items = state.items.filter((i) => i.id !== rmItem);
    update(true);
  }
});

['svc', 'tax'].forEach((k) => $('#' + k).addEventListener('input', (e) => {
  state[k] = Math.max(0, parseFloat(e.target.value) || 0);
  update(false);
}));

$('#copy').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  try {
    await navigator.clipboard.writeText(summary(calc()));
    btn.textContent = 'Tersalin';
  } catch {
    btn.textContent = 'Gagal menyalin';
  }
  setTimeout(() => { btn.textContent = 'Salin ringkasan'; }, 1500);
});

$('#reset').addEventListener('click', () => {
  if (!confirm('Hapus semua orang dan pesanan?')) return;
  state = { people: [], items: [], svc: 0, tax: 10 };
  update(true);
});

update(true);
