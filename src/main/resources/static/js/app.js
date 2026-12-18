{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const D = () => DB.d;

/* ---------- icons ---------- */
const P = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
  truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
  ruler: '<path d="M3 15 15 3l6 6L9 21z"/><path d="m7 11 2 2M10 8l2 2M13 5l2 2"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>', box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  ticket: '<path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3z"/><path d="M14 4v12" stroke-dasharray="2 2"/>',
  star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>', crown: '<path d="m3 8 4 4 5-7 5 7 4-4-2 11H5z"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
  grid: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>', check: '<path d="m5 12 5 5 9-10"/>', send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
  store: '<path d="M4 9h16l-1-5H5zM5 9v11h14V9M9 20v-6h6v6"/>',
  bike: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17h6l3-7h3M9 10h4M15 10l3 7"/>'
};
const ic = (n, sw = 1.7) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
window.ic = ic;

/* ---------- toast / modal ---------- */
const toast = (msg, im) => {
  const t = document.createElement('div'); t.className = 'toast';
  t.innerHTML = (im ? `<img src="${img(im)}" alt="">` : '') + `<div>${msg}</div>`;
  $('.toasts').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2800);
};
const modal = (html, wide) => {
  const m = $('#modal'); $('.box', m).className = 'box' + (wide ? ' wide' : '');
  $('.box', m).innerHTML = `<div style="display:flex;justify-content:flex-end;margin:-10px -10px 0 0"><button class="ib" data-close aria-label="Đóng">${ic('x')}</button></div>` + html;
  m.classList.add('on'); $('#ov').classList.add('on'); return $('.box', m);
};
const ask = (q, ok, label = 'Đồng ý') => {
  const b = modal(`<h3 style="margin-bottom:10px">${q}</h3><div style="display:flex;gap:10px;justify-content:flex-end;margin-top:22px"><button class="btn ghost sm" data-close>Huỷ</button><button class="btn acc sm" id="askok">${label}</button></div>`);
  $('#askok', b).onclick = () => { closeAll(); ok(); };
};
const closeAll = () => { $$('.drawer.on,.modal.on,.search-pop.on').forEach(e => e.classList.remove('on')); $('#ov').classList.remove('on'); document.body.style.overflow = ''; };
const openDrawer = id => { closeAll(); $(id).classList.add('on'); $('#ov').classList.add('on'); document.body.style.overflow = 'hidden'; };
window.UI = { toast, modal, ask, closeAll, $, $$ };

/* ---------- lịch sử đơn (dùng chung cho khách, admin, shipper) ---------- */
const whoName = u => { if (!u) return ''; const sp = (D().shippers || []).find(s => s.username === u); if (sp) return 'Shipper ' + sp.name; const a = D().accounts.find(x => x.username === u); return a ? (a.roles.includes('CUST') ? 'Khách hàng' : a.fullname) : u; };
const timeline = o => `<ol class="tl">${[...(o.log || [])].reverse().map((l, i) => `<li class="${i ? '' : 'on'}"><b>${STATUS[l.s] ? STATUS[l.s][0] : esc(l.s)}</b>${l.note ? ' · ' + esc(l.note) : ''}<div class="mut small">${fmtDate(l.at)}${l.byName || l.by ? ' · ' + esc(l.byName || whoName(l.by)) : ''}</div></li>`).join('')}</ol>`;
window.timeline = timeline;

/* ---------- product card ---------- */
const card = p => {
  const cols = Object.keys(p.images);
  const im = p.images[cols[0]];
  const base = DB.basePrice(p), fp = DB.finalPrice(p);
  const wish = DB.s.wish.includes(p.id);
  const sizes = [...new Set(p.variants.map(v => v.size))];
  const firstColor = cols[0];
  const out = DB.stockOf(p) === 0;
  return `<article class="pc rv"><div class="imw">
    <a href="#p-${p.id}" class="im" aria-label="${esc(p.name)}">
      <img class="a" loading="lazy" src="${img(im[0])}" alt="${esc(p.name)}">
      ${im[1] ? `<img class="b" loading="lazy" src="${img(im[1])}" alt="">` : ''}
      <span class="tg">${p.discount ? `<span class="badge acc">-${p.discount}%</span>` : ''}${p.tag && p.tag !== 'Sale' ? `<span class="badge">${p.tag}</span>` : ''}${out ? '<span class="badge">Hết hàng</span>' : ''}</span>
    </a>
    <button class="ib wl ${wish ? 'on' : ''}" data-wish="${p.id}" aria-label="Yêu thích">${ic('heart')}</button>
    <div class="qa"><span class="small" style="width:100%;text-align:center;font-weight:600">Thêm nhanh · ${esc(DB.color(firstColor).name)}</span>${sizes.map(s => { const v = p.variants.find(x => x.color === firstColor && x.size === s); return `<button data-qadd="${v ? v.id : ''}" ${!v || !v.stock ? 'disabled' : ''} title="Thêm size ${s}">${s}</button>`; }).join('')}</div></div>
    <div class="meta">
      <a href="#p-${p.id}" class="nm">${esc(p.name)}</a>
      <div class="price">${p.discount ? `<span class="off">${money(fp)}</span><s>${money(base)}</s>` : money(base)}</div>
      <div class="sw">${cols.map(c => `<i style="background:${DB.color(c).hex}" title="${esc(DB.color(c).name)}"></i>`).join('')}</div>
    </div></article>`;
};

/* ---------- header bits ---------- */
const refreshHead = () => {
  const n = DB.cartCount(), c = $('#cartCnt');
  c.textContent = n; c.style.display = n ? '' : 'none';
  c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
  const me = DB.me();
  $('#acctBtn').href = me ? (DB.isShipper() ? '#shipper' : '#account') : '#login';
  $('#acctBtn').title = me ? me.fullname : 'Đăng nhập';
  $('#mAdmin').style.display = DB.isAdmin() ? '' : 'none';
};

const renderCart = () => {
  const L = DB.cartLines(), sub = L.reduce((s, x) => s + x.line, 0);
  const free = 499000, pct = Math.min(100, sub / free * 100);
  $('#cartBody').innerHTML = L.length ? `<div class="fsbar">${sub >= free ? '🎉 Đơn của bạn được <b>miễn phí vận chuyển</b> nội thành' : `Mua thêm <b>${money(free - sub)}</b> để được miễn phí vận chuyển`}<div class="tr"><i style="width:${pct}%"></i></div></div>` +
    L.map(x => `<div class="ci"><a href="#p-${x.p.id}"><img src="${img(x.img)}" alt=""></a><div><a href="#p-${x.p.id}" class="nm">${esc(x.p.name)}</a><div class="mut small">${esc(DB.color(x.v.color).name)} / ${x.v.size}</div>
      <div class="qty"><button data-cq="${x.vid}" data-d="-1" aria-label="Giảm">−</button><input value="${x.qty}" data-ci="${x.vid}" inputmode="numeric" aria-label="Số lượng"><button data-cq="${x.vid}" data-d="1" aria-label="Tăng">+</button></div></div>
      <div style="text-align:right"><b>${money(x.line)}</b><br><button class="rm" data-crm="${x.vid}">Xoá</button></div></div>`).join('')
    : `<div class="empty">${ic('bag')}<p>Giỏ hàng đang trống</p><a class="btn sm" href="#shop">Mua sắm ngay</a></div>`;
  $('#cartFoot').innerHTML = L.length ? `<div class="sumrow t" style="border:0;margin:0;padding:0"><span>Tạm tính</span><span>${money(sub)}</span></div><div class="mut small">Phí vận chuyển và mã giảm giá tính ở bước thanh toán</div><a class="btn acc block" href="#checkout">Thanh toán</a><a class="btn ghost block" href="#cart">Xem giỏ hàng</a>` : '';
};
const addToCart = (vid, qty = 1, silent) => {
  const f = DB.variant(vid); if (!f) return;
  if (!DB.cartAdd(vid, qty)) { toast('Đã đạt số lượng tồn kho tối đa'); return false; }
  refreshHead(); renderCart();
  if (!silent) toast(`Đã thêm <b>${esc(f.p.name)}</b> · ${esc(DB.color(f.v.color).name)} / ${f.v.size}`, f.p.images[f.v.color][0]);
  return true;
};

/* ---------- views ---------- */
const V = {};
const hero = [
  { im: 'tay-life-2', pos: 'center 60%', c: 'Quần tây Classic', t: 'Đứng dáng từ sáng đến tối', s: 'Quần tây Thu Đông với vải co giãn, giữ phom và ít nhăn, may kỹ từng đường chỉ.', l: '#shop-quan-tay', b: 'Xem quần tây' },
  { im: 'hori-5', pos: 'center 25%', c: 'Áo khoác Jacquard', t: 'Áo khoác dù họa tiết Jacquard', s: 'In chuyển nhiệt kết hợp thêu, lót lưới thoáng, chắn gió nhẹ khi đi xe máy.', l: '#p-10', b: 'Mua ngay' },
  { im: 'wool-2', pos: 'center 55%', c: 'Quần tây Wool', t: 'Wool 30% cho mùa lạnh', s: 'Ấm hơn, mềm hơn, vẫn gọn gàng nơi công sở. Ống côn nhẹ hợp giày tây.', l: '#p-3', b: 'Khám phá' }
];
const heroText = h => `<span class="badge acc" style="width:max-content">Mới về</span><h1>${h.t}</h1><p>${h.s}</p><div class="row"><a class="btn" href="${h.l}">${h.b}</a><a class="btn ghost" href="#shop">Tất cả sản phẩm</a></div>`;
V.home = () => {
  const ps = D().products.filter(p => p.active);
  const newest = [...ps].sort((a, b) => b.created.localeCompare(a.created) || b.id - a.id).slice(0, 8);
  const best = [...ps].sort((a, b) => b.sold - a.sold).slice(0, 8);
  const sale = ps.filter(p => p.discount > 0);
  const catImg = { 'quan-tay': 'ly-den-1', 'ao-khoac': 'hori-1', 'thoi-trang-nu': 'trench', 'ao-so-mi': 'somi-trang' };
  return `<div class="page">
  <section class="hero">
    <div class="txt"><div class="k" id="heroK"></div>
      <div class="foot"><span>Bộ sưu tập Thu Đông 2026</span><div class="dots">${hero.map((_, i) => `<button aria-label="Slide ${i + 1}" data-dot="${i}" class="${i ? '' : 'on'}"></button>`).join('')}</div></div></div>
    <a class="ph" href="${hero[0].l}" id="heroPh">${hero.map((h, i) => `<img class="slide ${i ? '' : 'on'}" src="${img(h.im)}" alt="${esc(h.t)}" style="object-position:${h.pos}">`).join('')}<span class="tag" id="heroTag">${hero[0].c} ${ic('arrow')}</span></a>
    <a class="ph st" href="#shop-thoi-trang-nu"><img src="${img('trench')}" alt="Áo măng tô nữ"><span class="tag">Thời trang nữ ${ic('arrow')}</span></a>
  </section>
  <div class="wrap"><div class="perks">
    <div>${ic('truck')}<span><b>Miễn phí vận chuyển</b><span class="mut">Đơn từ 499.000đ nội thành</span></span></div>
    <div>${ic('swap')}<span><b>Đổi size 30 ngày</b><span class="mut">Miễn phí, kể cả đã giặt</span></span></div>
    <div>${ic('shield')}<span><b>Thanh toán an toàn</b><span class="mut">COD, VNPay, chuyển khoản</span></span></div>
    <div>${ic('ruler')}<span><b>Tư vấn chọn size</b><span class="mut">Theo chiều cao và cân nặng</span></span></div>
  </div></div>
  <section class="blk"><div class="wrap">
    <div class="sh"><div><h2>Mua theo danh mục</h2></div><a class="lnk" href="#shop">Xem tất cả ${ic('arrow')}</a></div>
    <div class="cats">${Object.entries(catImg).map(([c, im]) => `<a class="cat rv" href="#shop-${c}"><img loading="lazy" src="${img(im)}" alt=""><span>${esc(DB.cat(c).name)} ${ic('arrow')}</span></a>`).join('')}</div>
  </div></section>
  <section class="blk" style="padding-top:0"><div class="wrap">
    <div class="sh"><div><h2>Hàng mới về</h2><p class="mut">Cập nhật mỗi tuần, số lượng có hạn</p></div><a class="lnk" href="#shop-new">Xem thêm ${ic('arrow')}</a></div>
    <div class="pgrid">${newest.map(card).join('')}</div>
  </div></section>
  <section class="band rv">
    <div class="ph"><img loading="lazy" src="${img('ly-detail')}" alt="Chi tiết khoá sidetab"></div>
    <div class="tx"><span class="badge acc" style="justify-self:start;width:max-content">Đường may tỉ mỉ</span><h2>Quần tây xếp ly Sidetab</h2>
      <p class="mut">Khoá chỉnh eo hai bên thay thắt lưng, một ly xếp trước tạo độ rủ tự nhiên. Được may với 14 công đoạn và kiểm tra từng đường chỉ trước khi tới tay bạn.</p>
      <div class="num"><span><b>14</b><span class="mut small">công đoạn may</span></span><span><b>3</b><span class="mut small">màu</span></span><span><b>29–33</b><span class="mut small">size</span></span></div>
      <a class="btn" style="justify-self:start;width:max-content" href="#p-2">Xem sản phẩm ${ic('arrow')}</a></div>
  </section>
  <section class="blk"><div class="wrap">
    <div class="sh"><div><h2>Bán chạy nhất</h2><p class="mut">Được khách hàng chọn nhiều nhất tháng này</p></div>
      <div style="display:flex;gap:6px"><button class="ib" style="border:1.5px solid var(--line)" data-rail="-1" aria-label="Trước">${ic('left')}</button><button class="ib" style="border:1.5px solid var(--line)" data-rail="1" aria-label="Sau">${ic('right')}</button></div></div>
    <div class="rail" id="bestRail">${best.map(card).join('')}</div>
  </div></section>
  ${sale.length ? `<section class="blk" style="padding-top:0"><div class="wrap"><div class="sh"><div><h2 style="color:var(--acc)">Đang giảm giá</h2></div><a class="lnk" href="#shop-sale">Tất cả ưu đãi ${ic('arrow')}</a></div><div class="pgrid">${sale.slice(0, 4).map(card).join('')}</div></div></section>` : ''}
  <section class="blk" style="padding-top:0"><div class="wrap">
    <div class="sh"><div><h2>Lookbook mùa này</h2><p class="mut">Gợi ý phối đồ từ đội ngũ stylist</p></div></div>
    <div class="look">${[['suit-xam', 'Công sở thanh lịch', '#p-17'], ['tee-den', 'Đường phố', '#p-15'], ['len', 'Ấm áp cuối tuần', '#p-16'], ['ni-nu', 'Năng động', '#p-20'], ['parka', 'Đông Hà Nội', '#p-21']].map(([i, t, l]) => `<a href="${l}"><figure class="rv" style="height:100%;min-height:220px"><img loading="lazy" src="${img(i)}" alt=""><figcaption>${t}</figcaption></figure></a>`).join('')}</div>
  </div></section>
  <section class="blk" style="padding-top:0"><div class="wrap"><div class="vipband rv">
    <div><h2>Trở thành thành viên VIP</h2><p style="opacity:.8;max-width:460px">Nhận mã giảm 20% dành riêng, ưu tiên hàng mới và thông báo khuyến mãi qua email.</p></div>
    <form id="vipForm" style="display:grid;gap:10px"><input class="in" id="vipEmail" type="email" required placeholder="Email của bạn" aria-label="Email"><button class="btn">Đăng ký VIP</button></form>
  </div></div></section></div>`;
};

/* ----- shop ----- */
const F = { cat: [], brand: [], color: [], size: [], max: 0, sort: 'pop', q: '', special: '', page: 1 };
const resetF = () => Object.assign(F, { cat: [], brand: [], color: [], size: [], max: 0, sort: 'pop', q: '', special: '', page: 1 });
const filtered = () => {
  let ps = D().products.filter(p => p.active);
  if (F.special === 'sale') ps = ps.filter(p => p.discount > 0);
  if (F.special === 'nu') ps = ps.filter(p => DB.cat(p.cat).group === 'nu');
  if (F.special === 'nam') ps = ps.filter(p => DB.cat(p.cat).group !== 'nu');
  if (F.q) { const q = F.q.toLowerCase(); ps = ps.filter(p => (p.name + ' ' + DB.cat(p.cat).name + ' ' + p.desc).toLowerCase().includes(q)); }
  if (F.cat.length) ps = ps.filter(p => F.cat.includes(p.cat));
  if (F.brand.length) ps = ps.filter(p => F.brand.includes(p.brand));
  if (F.color.length) ps = ps.filter(p => Object.keys(p.images).some(c => F.color.includes(c)));
  if (F.size.length) ps = ps.filter(p => p.variants.some(v => F.size.includes(v.size) && v.stock > 0));
  if (F.max) ps = ps.filter(p => DB.finalPrice(p) <= F.max);
  const s = { pop: (a, b) => b.sold - a.sold, new: (a, b) => b.created.localeCompare(a.created) || b.id - a.id, asc: (a, b) => DB.finalPrice(a) - DB.finalPrice(b), desc: (a, b) => DB.finalPrice(b) - DB.finalPrice(a), name: (a, b) => a.name.localeCompare(b.name, 'vi') };
  return ps.sort(s[F.sort]);
};
const filterPanel = () => {
  const all = D().products;
  const maxP = Math.ceil(Math.max(...all.map(p => DB.basePrice(p))) / 100000) * 100000;
  const sizes = ['S', 'M', 'L', 'XL', '29', '30', '31', '32', '33'];
  const usedColors = D().colors.filter(c => all.some(p => p.images[c.id]));
  return `<div class="fs"><h4>Danh mục</h4>${D().categories.map(c => `<label class="ck"><input type="checkbox" data-f="cat" value="${c.id}" ${F.cat.includes(c.id) ? 'checked' : ''}>${esc(c.name)} <span class="mut small" style="margin-left:auto">${all.filter(p => p.cat === c.id && p.active).length}</span></label>`).join('')}</div>
  <div class="fs"><h4>Màu sắc</h4><div class="opts">${usedColors.map(c => `<button class="cdot ${F.color.includes(c.id) ? 'on' : ''}" style="background:${c.hex}" data-fc="${c.id}" title="${esc(c.name)}" aria-label="${esc(c.name)}"></button>`).join('')}</div></div>
  <div class="fs"><h4>Kích cỡ</h4><div class="opts">${sizes.map(s => `<button class="chip ${F.size.includes(s) ? 'on' : ''}" data-fs="${s}">${s}</button>`).join('')}</div></div>
  <div class="fs"><h4>Giá tối đa</h4><div class="range"><input type="range" id="fmax" min="200000" max="${maxP}" step="50000" value="${F.max || maxP}" aria-label="Giá tối đa"><div class="small mut" id="fmaxv">${F.max ? 'Đến ' + money(F.max) : 'Tất cả mức giá'}</div></div></div>
  <div class="fs"><h4>Thương hiệu</h4>${D().brands.map(b => `<label class="ck"><input type="checkbox" data-f="brand" value="${b.id}" ${F.brand.includes(b.id) ? 'checked' : ''}>${esc(b.name)}</label>`).join('')}</div>
  <div style="padding:14px 0"><button class="btn ghost sm block" data-freset>Xoá bộ lọc</button></div>`;
};
const PER = 12;
const shopGrid = () => {
  const ps = filtered(), show = ps.slice(0, F.page * PER);
  const chips = [...F.cat.map(c => ['cat', c, DB.cat(c).name]), ...F.color.map(c => ['color', c, DB.color(c).name]), ...F.size.map(s => ['size', s, 'Size ' + s]), ...F.brand.map(b => ['brand', b, DB.brand(b).name]), ...(F.q ? [['q', '', '“' + F.q + '”']] : [])];
  $('#shopRes').innerHTML = `<div class="toolbar"><div><b>${ps.length}</b> <span class="mut">sản phẩm</span></div>
    <div style="display:flex;gap:8px"><button class="btn ghost sm fbtn" data-fopen>${ic('filter')} Bộ lọc</button>
    <select id="fsort" aria-label="Sắp xếp">${[['pop', 'Phổ biến'], ['new', 'Mới nhất'], ['asc', 'Giá tăng dần'], ['desc', 'Giá giảm dần'], ['name', 'Tên A–Z']].map(([k, n]) => `<option value="${k}" ${F.sort === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
    ${chips.length ? `<div class="active-f" style="margin:-8px 0 18px">${chips.map(([k, v, n]) => `<button class="chip on" data-fx="${k}" data-v="${esc(v)}">${esc(n)} ✕</button>`).join('')}</div>` : ''}
    ${ps.length ? `<div class="pgrid">${show.map(card).join('')}</div>${show.length < ps.length ? `<div style="text-align:center;margin-top:36px"><p class="mut small">Đang xem ${show.length} / ${ps.length}</p><button class="btn ghost" data-more>Xem thêm</button></div>` : ''}`
      : `<div class="empty">${ic('search')}<p>Không tìm thấy sản phẩm phù hợp</p><button class="btn sm" data-freset>Xoá bộ lọc</button></div>`}`;
  reveal();
};
V.home.after = () => { heroI = 0; $('#heroK').innerHTML = heroText(hero[0]); };
V.shop = arg => {
  resetF();
  const titles = { new: 'Hàng mới về', sale: 'Đang giảm giá', nam: 'Thời trang nam', nu: 'Thời trang nữ' };
  let title = 'Tất cả sản phẩm';
  if (arg && arg.startsWith('q-')) { F.q = decodeURIComponent(arg.slice(2)).replace(/-/g, ' '); title = 'Kết quả cho “' + F.q + '”'; }
  else if (arg === 'new') { F.sort = 'new'; title = titles.new; }
  else if (['sale', 'nam', 'nu'].includes(arg)) { F.special = arg; title = titles[arg]; }
  else if (arg && D().categories.some(c => c.id === arg)) { F.cat = [arg]; title = DB.cat(arg).name; }
  return `<div class="page wrap"><div class="crumb"><a href="#home">Trang chủ</a>/<span>${esc(title)}</span></div>
    <h1 style="margin:4px 0 26px">${esc(title)}</h1>
    <div class="shop"><aside class="filters" id="fpanel">${filterPanel()}</aside><div id="shopRes"></div></div></div>`;
};
V.shop.after = () => shopGrid();

/* ----- product ----- */
let PS = {};
V.p = id => {
  const p = DB.product(id); if (!p) return V.notfound();
  const cols = Object.keys(p.images);
  PS = { p, color: cols[0], size: null, qty: 1, i: 0 };
  const r = DB.rating(p.id);
  const related = D().products.filter(x => x.cat === p.cat && x.id !== p.id && x.active).concat(D().products.filter(x => x.cat !== p.cat && x.active)).slice(0, 8);
  const bars = [5, 4, 3, 2, 1].map(s => { const n = r.list.filter(x => x.star === s).length; return `<div><span>${s}★</span><span><i style="width:${r.n ? n / r.n * 100 : 0}%"></i></span><span class="mut">${n}</span></div>`; }).join('');
  return `<div class="page wrap"><div class="crumb"><a href="#home">Trang chủ</a>/<a href="#shop-${p.cat}">${esc(DB.cat(p.cat).name)}</a>/<span>${esc(p.name)}</span></div>
  <div class="pd"><div class="gal" id="gal"></div>
  <div class="info">
    <div class="mut small">${esc(DB.brand(p.brand).name)}</div>
    <h1>${esc(p.name)}</h1>
    <div style="display:flex;gap:10px;align-items:center;margin-top:10px;font-size:14px"><span class="stars">${'★'.repeat(Math.round(r.avg))}<span style="color:var(--line)">${'★'.repeat(5 - Math.round(r.avg))}</span></span><a href="#reviews" class="mut" data-scroll="reviews">${r.n ? r.avg.toFixed(1) + ' · ' + r.n + ' đánh giá' : 'Chưa có đánh giá'}</a><span class="mut">· Đã bán ${p.sold}</span></div>
    <div class="price" id="pdPrice"></div>
    <div class="opt"><div class="lbl"><span>Màu: <b id="pdColor"></b></span></div><div class="sizes" id="pdColors">${cols.map(c => `<button class="cdot" style="background:${DB.color(c).hex};width:40px;height:40px" data-pc="${c}" title="${esc(DB.color(c).name)}" aria-label="${esc(DB.color(c).name)}"></button>`).join('')}</div></div>
    <div class="opt"><div class="lbl"><span>Kích cỡ: <b id="pdSize">Chọn size</b></span><a href="#" data-sizeguide class="lnk small" style="border:0">${ic('ruler')} Bảng size</a></div><div class="sizes" id="pdSizes"></div><div class="stock" id="pdStock"></div></div>
    <div class="buy"><div class="qty"><button data-pq="-1" aria-label="Giảm">−</button><input id="pdQty" value="1" inputmode="numeric" aria-label="Số lượng"><button data-pq="1" aria-label="Tăng">+</button></div>
      <button class="btn" id="pdAdd">${ic('bag')} Thêm vào giỏ</button><button class="btn acc" id="pdBuy">Mua ngay</button></div>
    <div class="note">${ic('truck')}<span>Giao 1–2 ngày nội thành Hà Nội & TP.HCM. Miễn phí đổi size trong 30 ngày.</span></div>
    <div class="acc-list" style="margin-top:12px">
      <details open><summary>Mô tả</summary><p>${esc(p.desc)}</p></details>
      <details><summary>Chất liệu & bảo quản</summary><p>${esc(p.material)}. Giặt máy chế độ nhẹ ở 30°C, không dùng chất tẩy, là ở nhiệt độ trung bình.</p></details>
      <details><summary>Vận chuyển & đổi trả</summary><p>Miễn phí vận chuyển cho đơn từ 499.000đ (nội thành). Đổi size miễn phí trong 30 ngày nếu sản phẩm còn tem mác.</p></details>
    </div>
  </div></div>
  <section class="blk" id="reviews" style="border-top:1px solid var(--line)"><h2 style="margin-bottom:24px">Đánh giá từ khách hàng</h2>
    <div class="rvw"><div class="sum"><b>${r.n ? r.avg.toFixed(1) : '–'}</b><span class="stars">${'★'.repeat(Math.round(r.avg))}</span><div class="mut small">${r.n} đánh giá</div><div class="bars" style="margin-top:14px">${bars}</div><p class="small mut" style="margin-top:14px">Chỉ khách đã nhận hàng mới có thể đánh giá, từ mục Đơn hàng của tôi.</p></div>
    <div>${r.list.length ? r.list.map(x => `<div class="rv-item"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(x.name)}</b><span class="mut small">${esc(x.date)}</span></div><div class="stars">${'★'.repeat(x.star)}<span style="color:var(--line)">${'★'.repeat(5 - x.star)}</span></div><div class="mut small">Phân loại: ${esc(x.variant)}</div><p style="margin:8px 0 0">${esc(x.text)}</p></div>`).join('') : '<p class="mut">Sản phẩm chưa có đánh giá.</p>'}</div></div>
  </section>
  <section class="blk" style="padding-top:0"><div class="sh"><h2>Có thể bạn cũng thích</h2></div><div class="rail">${related.map(card).join('')}</div></section></div>`;
};
const pdDraw = () => {
  const { p, color } = PS, ims = p.images[color] || [];
  PS.i = Math.min(PS.i, ims.length - 1);
  $('#gal').innerHTML = `<div class="th">${ims.map((m, i) => `<button data-gi="${i}" class="${i === PS.i ? 'on' : ''}" aria-label="Ảnh ${i + 1}"><img src="${img(m)}" alt=""></button>`).join('')}</div>
    <div class="main" id="gmain"><img src="${img(ims[PS.i])}" alt="${esc(p.name)}">${ims.length > 1 ? `<button class="ib nav p" data-gn="-1" aria-label="Ảnh trước">${ic('left')}</button><button class="ib nav n" data-gn="1" aria-label="Ảnh sau">${ic('right')}</button>` : ''}</div>`;
  $$('#pdColors [data-pc]').forEach(b => b.classList.toggle('on', b.dataset.pc === color));
  $('#pdColor').textContent = DB.color(color).name;
  const vs = p.variants.filter(v => v.color === color);
  if (PS.size && !vs.some(v => v.size === PS.size && v.stock)) PS.size = null;
  $('#pdSizes').innerHTML = vs.map(v => `<button class="sz ${PS.size === v.size ? 'on' : ''}" data-ps="${v.size}" ${v.stock ? '' : 'disabled title="Hết hàng"'}>${v.size}</button>`).join('');
  const v = vs.find(x => x.size === PS.size);
  $('#pdSize').textContent = PS.size || 'Chọn size';
  const base = v ? v.price : Math.min(...vs.map(x => x.price)), fp = Math.round(base * (100 - p.discount) / 100);
  $('#pdPrice').innerHTML = p.discount ? `<span class="off">${money(fp)}</span><s>${money(base)}</s><span class="badge acc">-${p.discount}%</span>` : money(base);
  $('#pdStock').innerHTML = v ? (v.stock <= 5 ? `<span style="color:var(--acc)">Chỉ còn ${v.stock} sản phẩm</span>` : `<span style="color:var(--ok)">Còn hàng</span> <span class="mut">(${v.stock})</span>`) : '<span class="mut">Vui lòng chọn size</span>';
  PS.qty = Math.min(PS.qty, v ? v.stock : 99); $('#pdQty').value = PS.qty;
};
V.p.after = () => pdDraw();
const sizeGuide = () => modal(`<h2 style="margin-bottom:6px">Bảng size</h2><p class="mut small">Theo chiều cao (cm) và cân nặng (kg). Nếu ở giữa hai size, chọn size lớn hơn.</p>
  <h3 style="margin:16px 0 8px">Quần (size số)</h3><div class="scroll"><table class="sz-t"><tr><th>Cao \\ Nặng</th><th>33–55</th><th>55–60</th><th>61–65</th><th>66–70</th><th>71–75</th><th>76–90</th></tr>
  ${[['157–164', 29, 29, 30, 31, 32, 33], ['165–168', 29, 29, 30, 31, 32, 33], ['169–172', 29, 30, 30, 31, 32, 33], ['173–176', 30, 30, 31, 32, 32, 33], ['176–190', 30, 30, 31, 31, 32, 33]].map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</table></div>
  <h3 style="margin:16px 0 8px">Áo</h3><div class="scroll"><table class="sz-t"><tr><th>Cao \\ Nặng</th><th>33–55</th><th>55–60</th><th>61–65</th><th>66–70</th><th>71–75</th><th>76–90</th></tr>
  ${[['139–160', 'S', 'S', 'M', 'M', 'L', 'XL'], ['161–168', 'M', 'M', 'M', 'L', 'L', 'XL'], ['169–172', 'M', 'L', 'L', 'L', 'XL', 'XL'], ['173–190', 'L', 'L', 'XL', 'XL', 'XL', 'XL']].map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</table></div>
  <div class="grid2" style="margin-top:18px;align-items:end"><label class="f">Chiều cao (cm)<input class="in" id="sgH" type="number" value="170"></label><label class="f">Cân nặng (kg)<input class="in" id="sgW" type="number" value="65"></label></div>
  <div class="note" id="sgR"></div>`, true);
const sgCalc = () => {
  const h = +$('#sgH').value, w = +$('#sgW').value; if (!h || !w) return;
  const pants = w < 55 ? 29 : w < 61 ? (h > 172 ? 30 : 29) : w < 66 ? (h > 172 ? 31 : 30) : w < 71 ? (h > 172 ? 32 : 31) : w < 76 ? 32 : 33;
  const top = w < 55 ? 'S' : w < 66 ? (h > 168 ? 'L' : 'M') : w < 76 ? (h > 168 ? 'XL' : 'L') : 'XL';
  $('#sgR').innerHTML = `${ic('ruler')}<span>Gợi ý cho bạn: quần size <b>${pants}</b>, áo size <b>${top}</b>.</span>`;
};

/* ----- cart page ----- */
V.cart = () => {
  const L = DB.cartLines();
  if (!L.length) return `<div class="page wrap"><div class="empty" style="padding:100px 0">${ic('bag')}<h2 style="color:var(--ink)">Giỏ hàng trống</h2><p>Hãy chọn vài món bạn thích nhé.</p><a class="btn" href="#shop">Tiếp tục mua sắm</a></div></div>`;
  const sub = L.reduce((s, x) => s + x.line, 0);
  return `<div class="page wrap"><div class="crumb"><a href="#home">Trang chủ</a>/<span>Giỏ hàng</span></div><h1 style="margin-bottom:20px">Giỏ hàng <span class="mut" style="font-size:.5em;font-weight:500">${DB.cartCount()} sản phẩm</span></h1>
  <div class="two"><div>${L.map(x => `<div class="ci" style="grid-template-columns:110px minmax(0,1fr) auto"><a href="#p-${x.p.id}"><img src="${img(x.img)}" style="width:110px;height:138px" alt=""></a>
    <div><a href="#p-${x.p.id}" class="nm" style="font-size:17px">${esc(x.p.name)}</a><div class="mut small">${esc(DB.color(x.v.color).name)} / ${x.v.size} · Đơn giá ${money(x.price)}</div>
    <div class="qty"><button data-cq="${x.vid}" data-d="-1" aria-label="Giảm">−</button><input value="${x.qty}" data-ci="${x.vid}" inputmode="numeric" aria-label="Số lượng"><button data-cq="${x.vid}" data-d="1" aria-label="Tăng">+</button></div>
    ${x.qty >= x.v.stock ? `<div class="small" style="color:var(--acc);margin-top:6px">Đã đạt tồn kho tối đa (${x.v.stock})</div>` : ''}</div>
    <div style="text-align:right"><b style="font-size:17px">${money(x.line)}</b><br><button class="rm" data-crm="${x.vid}">Xoá</button></div></div>`).join('')}
    <div style="display:flex;justify-content:space-between;margin-top:18px;gap:10px;flex-wrap:wrap"><a class="btn ghost sm" href="#shop">← Tiếp tục mua sắm</a><button class="btn ghost sm" data-cclear>Xoá toàn bộ giỏ</button></div></div>
  <aside class="panel"><h3 style="margin-bottom:14px">Tóm tắt đơn hàng</h3>
    <div class="sumrow"><span>Tạm tính</span><b>${money(sub)}</b></div><div class="sumrow"><span>Vận chuyển</span><span class="mut">Tính ở bước sau</span></div>
    <div class="sumrow t"><span>Tổng</span><span>${money(sub)}</span></div>
    <a class="btn acc block" href="#checkout" style="margin-top:14px">Tiến hành thanh toán</a>
    <div class="pay" style="justify-content:center">${['COD', 'VNPay', 'Chuyển khoản'].map(x => `<span>${x}</span>`).join('')}</div></aside></div></div>`;
};

/* ----- checkout ----- */
let CK = { voucher: '' };
const ckTotals = () => {
  const L = DB.cartLines(), sub = L.reduce((s, x) => s + x.line, 0);
  const prov = $('#ckProv') ? $('#ckProv').value : '';
  const sh = DB.shipFee(prov, sub);
  const vr = DB.checkVoucher(CK.voucher, sub);
  const disc = vr.ok ? vr.discount : 0;
  return { L, sub, ship: prov ? sh.fee : 0, rule: sh.rule, vr, disc, total: Math.max(0, sub - disc + (prov ? sh.fee : 0)), prov };
};
const ckSum = () => {
  const t = ckTotals();
  $('#ckSum').innerHTML = t.L.map(x => `<div class="oi"><div style="position:relative"><img src="${img(x.img)}" alt=""><span class="cnt" style="top:-6px;right:-6px">${x.qty}</span></div><div><div style="font-weight:600;font-size:14.5px">${esc(x.p.name)}</div><div class="mut small">${esc(DB.color(x.v.color).name)} / ${x.v.size}</div></div><b>${money(x.line)}</b></div>`).join('') +
    `<div style="display:flex;gap:8px;margin:14px 0"><input class="in" id="ckV" placeholder="Mã giảm giá" value="${esc(CK.voucher)}" aria-label="Mã giảm giá" style="text-transform:uppercase"><button class="btn sm" data-vapply style="min-height:48px">Áp dụng</button></div>
    <div class="small" style="margin:-6px 0 10px;color:${t.vr.ok ? 'var(--ok)' : 'var(--acc)'}">${esc(t.vr.msg || '')}</div>
    ${walletChips(t.sub)}
    <div class="sumrow"><span>Tạm tính</span><span>${money(t.sub)}</span></div>
    ${t.disc ? `<div class="sumrow" style="color:var(--ok)"><span>Giảm giá (${esc(t.vr.v.code)})</span><span>−${money(t.disc)}</span></div>` : ''}
    <div class="sumrow"><span>Vận chuyển</span><span>${!t.prov ? '<span class="mut">Chọn tỉnh/thành</span>' : t.ship ? money(t.ship) : '<b style="color:var(--ok)">Miễn phí</b>'}</span></div>
    ${t.prov && t.ship && t.rule.freeFrom ? `<div class="small mut">Miễn phí vận chuyển ${esc(t.rule.province)} cho đơn từ ${money(t.rule.freeFrom)}</div>` : ''}
    <div class="sumrow t"><span>Tổng cộng</span><span>${money(t.total)}</span></div>`;
};
const walletChips = sub => {
  const me = DB.me();
  const list = D().vouchers.filter(v => v.qty > 0 && (!v.vip || (me && me.vip)) && new Date(v.expires + 'T23:59:59') >= new Date());
  return list.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${list.map(v => `<button class="chip ${CK.voucher === v.code ? 'on' : ''}" data-vpick="${v.code}" ${sub < v.min ? 'title="Chưa đủ điều kiện" style="opacity:.5"' : ''}>${ic('ticket')} ${v.code}</button>`).join('')}</div>` : '';
};
V.checkout = () => {
  if (!DB.cartLines().length) { location.hash = 'cart'; return ''; }
  const me = DB.me() || {};
  CK.voucher = DB.s.voucher || '';
  return `<div class="page wrap"><div class="crumb"><a href="#home">Trang chủ</a>/<a href="#cart">Giỏ hàng</a>/<span>Thanh toán</span></div>
  <div class="steps"><span class="on"><i>1</i> Giỏ hàng</span>—<span class="on"><i>2</i> Thông tin & thanh toán</span>—<span><i>3</i> Hoàn tất</span></div>
  <form class="two" id="ckForm"><div><h2 style="margin-bottom:18px">Thông tin giao hàng</h2>
    ${!DB.me() ? `<div class="note" style="margin:0 0 16px">${ic('user')}<span>Đã có tài khoản? <a class="lnk" href="#login" data-next="checkout">Đăng nhập</a> để lưu đơn hàng và dùng voucher của bạn.</span></div>` : ''}
    <div style="display:grid;gap:14px"><div class="grid2"><label class="f">Họ và tên<input class="in" id="ckName" required value="${esc(me.fullname || '')}" autocomplete="name"></label><label class="f">Số điện thoại<input class="in" id="ckPhone" required pattern="0[0-9]{9}" title="Số điện thoại 10 số bắt đầu bằng 0" value="${esc(me.phone || '')}" autocomplete="tel"></label></div>
    <label class="f">Email<input class="in" id="ckEmail" type="email" value="${esc(me.email || '')}" autocomplete="email"></label>
    <div class="grid2"><label class="f">Tỉnh / thành phố<select class="in" id="ckProv" required><option value="">Chọn tỉnh/thành</option>${D().shipping.map(s => `<option ${me.province === s.province ? 'selected' : ''}>${esc(s.province)}</option>`).join('')}</select></label><label class="f">Quận / huyện<input class="in" id="ckDist" required></label></div>
    <label class="f">Địa chỉ cụ thể<input class="in" id="ckAddr" required value="${esc(me.address || '')}" placeholder="Số nhà, tên đường, phường/xã" autocomplete="street-address"></label>
    <label class="f">Ghi chú<textarea class="in" id="ckNote" placeholder="Ví dụ: giao giờ hành chính"></textarea></label></div>
    <h2 style="margin:32px 0 16px">Phương thức thanh toán</h2>
    <div class="pm"><label><input type="radio" name="pay" value="COD" checked><span><b>Thanh toán khi nhận hàng (COD)</b><small>Kiểm tra hàng trước khi trả tiền</small></span></label>
    <label><input type="radio" name="pay" value="VNPAY"><span><b>VNPay</b><small>Thẻ ATM nội địa, thẻ quốc tế, QR ngân hàng</small></span></label>
    <label><input type="radio" name="pay" value="BANK"><span><b>Chuyển khoản ngân hàng</b><small>Thông tin tài khoản hiển thị sau khi đặt hàng</small></span></label></div>
    <button class="btn acc block" style="margin-top:24px;min-height:56px;font-size:17px" id="ckBtn">Đặt hàng</button>
    <p class="small mut" style="text-align:center">Bằng việc đặt hàng, bạn đồng ý với điều khoản mua hàng của cửa hàng.</p></div>
  <aside class="panel"><h3 style="margin-bottom:10px">Đơn hàng của bạn</h3><div id="ckSum"></div></aside></form></div>`;
};
V.checkout.after = () => { if ($('#ckSum')) ckSum(); };

/* ----- VNPay mock & success ----- */
V.pay = id => {
  const o = D().orders.find(x => x.id === +id); if (!o) return V.notfound();
  return `<div class="page wrap"><div class="gw"><div class="gh"><b style="font-size:20px">VNPAY</b><span class="small">Cổng thanh toán (mô phỏng)</span></div>
  <div class="gb"><div style="text-align:center"><div class="mut small">Đơn hàng #${o.id} · Đường May</div><div style="font-size:30px;font-weight:800">${money(o.total)}</div></div>
  <svg class="qr" viewBox="0 0 29 29" shape-rendering="crispEdges">${qr(o.id)}</svg><p class="small mut" style="text-align:center;margin:0">Quét mã bằng ứng dụng ngân hàng, hoặc chọn ngân hàng bên dưới</p>
  <select class="in" id="bank" aria-label="Ngân hàng">${['NCB', 'Eximbank', 'Vietcombank', 'Techcombank', 'MB Bank', 'BIDV'].map(b => `<option>${b}</option>`).join('')}</select>
  <button class="btn acc block" data-paid="${o.id}">Xác nhận đã thanh toán</button><button class="btn ghost block" data-payfail="${o.id}">Huỷ giao dịch</button>
  <p class="small mut" style="margin:0">${D().config && D().config.mockPay ? 'Trang mô phỏng: chưa cấu hình VNPay (vnpay.tmn-code trong application.properties).' : 'Thanh toán mô phỏng đã tắt.'}</p></div></div></div>`;
};
const qr = seed => { let s = seed, o = ''; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let y = 0; y < 29; y++)for (let x = 0; x < 29; x++) { const f = (x < 7 && y < 7) || (x > 21 && y < 7) || (x < 7 && y > 21); const on = f ? ((x % 22 === 0 || x % 22 === 6 || y % 22 === 0 || y % 22 === 6) || ((x % 22) > 1 && (x % 22) < 5 && (y % 22) > 1 && (y % 22) < 5)) : r() > .5; if (on) o += `<rect x="${x}" y="${y}" width="1" height="1"/>`; } return o; };
V.done = id => {
  const o = D().orders.find(x => x.id === +id); if (!o) return V.notfound();
  return `<div class="page wrap" style="max-width:720px;padding-block:50px;text-align:center"><div style="width:76px;height:76px;border-radius:50%;background:var(--ok);color:#fff;display:grid;place-items:center;margin:0 auto 18px">${ic('check', 2.5).replace('<svg', '<svg style="width:38px;height:38px"')}</div>
  <h1>Cảm ơn bạn đã đặt hàng!</h1><p class="mut" style="font-size:17px">Mã đơn <b style="color:var(--ink)">#${o.id}</b> · ${money(o.total)} · ${PAY[o.pay]}${o.paid ? ' · <span style="color:var(--ok)">Đã thanh toán</span>' : ''}</p>
  ${o.pay === 'BANK' ? `<div class="panel" style="position:static;text-align:left;margin:20px 0"><b>Thông tin chuyển khoản</b><p class="small" style="margin:8px 0 0">Ngân hàng: NCB · Số tài khoản: <i class="mut">(điền số tài khoản cửa hàng)</i><br>Nội dung: <b>DM${o.id}</b> · Số tiền: <b>${money(o.total)}</b></p></div>` : ''}
  <p class="mut">Chúng tôi sẽ gọi xác nhận trong ít phút. Bạn có thể theo dõi trạng thái đơn bất cứ lúc nào.</p>
  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:20px">${o.user ? `<a class="btn" href="#order-${o.id}">Xem đơn hàng</a>` : ''}<a class="btn ghost" href="#shop">Tiếp tục mua sắm</a></div></div>`;
};

/* ----- account / orders ----- */
const needLogin = next => { if (!DB.me()) { NEXT = next; location.hash = 'login'; return true; } };
let NEXT = '';
const acctShell = (on, body) => {
  const me = DB.me();
  const items = [['account', 'user', 'Hồ sơ'], ['orders', 'box', 'Đơn hàng của tôi'], ['vouchers', 'ticket', 'Kho voucher'], ['wishlist', 'heart', 'Yêu thích']];
  if (DB.isAdmin()) items.push(['admin', 'grid', 'Trang quản trị']);
  if (DB.isShipper() || DB.isAdmin()) items.push(['shipper', 'truck', 'Trang shipper']);
  return `<div class="page wrap"><div class="crumb"><a href="#home">Trang chủ</a>/<span>Tài khoản</span></div>
   <div style="display:flex;align-items:center;gap:14px;margin:6px 0 24px;flex-wrap:wrap"><div style="width:58px;height:58px;border-radius:50%;background:var(--ink);color:var(--bg);display:grid;place-items:center;font-size:22px;font-weight:700">${esc((me.fullname || me.username)[0])}</div><div><h2 style="font-size:26px">Xin chào, ${esc(me.fullname || me.username)}</h2><div class="mut small">${me.vip ? '<span class="badge acc">VIP</span> ' : ''}Thành viên từ ${esc(me.created || '')}</div></div></div>
   <div class="acct"><nav class="side-nav">${items.map(([h, i, n]) => `<a href="#${h}" class="${on === h ? 'on' : ''}">${ic(i)}${n}</a>`).join('')}<a href="#" data-logout>${ic('logout')}Đăng xuất</a></nav><div>${body}</div></div></div>`;
};
V.account = () => {
  if (needLogin('account')) return '';
  const me = DB.me(), myO = D().orders.filter(o => o.user === me.username);
  const spent = myO.filter(o => o.status === 'DONE').reduce((s, o) => s + o.total, 0);
  return acctShell('account', `<div class="grid2" style="margin-bottom:24px">
    <div class="panel" style="position:static"><div class="mut small">Đơn hàng</div><b style="font-size:30px">${myO.length}</b></div>
    <div class="panel" style="position:static"><div class="mut small">Đã chi tiêu</div><b style="font-size:30px">${money(spent)}</b></div></div>
    ${me.vip ? '' : `<div class="vipband" style="margin-bottom:24px;padding:24px"><div><h3 style="font-size:22px">${ic('crown').replace('<svg', '<svg style="width:22px;height:22px;vertical-align:-3px"')} Nâng cấp VIP miễn phí</h3><p style="opacity:.8;margin:6px 0 0">Mở khoá mã VIP20 và FREESHIPVIP.</p></div><button class="btn" data-vipme>Đăng ký VIP</button></div>`}
    <h3 style="margin-bottom:14px">Thông tin cá nhân</h3>
    <form id="profForm" style="display:grid;gap:14px;max-width:640px"><div class="grid2"><label class="f">Họ và tên<input class="in" id="pfName" value="${esc(me.fullname)}" required></label><label class="f">Tên đăng nhập<input class="in" value="${esc(me.username)}" disabled></label></div>
    <div class="grid2"><label class="f">Email<input class="in" id="pfEmail" type="email" value="${esc(me.email)}" required></label><label class="f">Số điện thoại<input class="in" id="pfPhone" value="${esc(me.phone || '')}"></label></div>
    <div class="grid2"><label class="f">Tỉnh/thành<select class="in" id="pfProv">${D().shipping.map(s => `<option ${me.province === s.province ? 'selected' : ''}>${esc(s.province)}</option>`).join('')}</select></label><label class="f">Địa chỉ<input class="in" id="pfAddr" value="${esc(me.address || '')}"></label></div>
    <div><button class="btn">Lưu thay đổi</button></div></form>
    <h3 style="margin:32px 0 14px">Đổi mật khẩu</h3>
    <form id="pwForm" style="display:grid;gap:14px;max-width:640px"><div class="grid2"><label class="f">Mật khẩu hiện tại<input class="in" id="pwOld" type="password" required autocomplete="current-password"></label><label class="f">Mật khẩu mới<input class="in" id="pwNew" type="password" required minlength="6" autocomplete="new-password"></label></div><div><button class="btn ghost">Đổi mật khẩu</button></div></form>`);
};
let OTAB = 'ALL';
V.orders = () => {
  if (needLogin('orders')) return '';
  const me = DB.me(); let os = D().orders.filter(o => o.user === me.username).sort((a, b) => b.id - a.id);
  const G = { ALL: ['Tất cả', null], WAIT: ['Chờ xác nhận', ['PENDING']], PREP: ['Đang chuẩn bị', ['CONFIRMED', 'WAIT_PICKUP', 'PICKED', 'RECEIVED']], SHIP: ['Đang giao', ['SHIPPING']], DONE: ['Đã giao', ['DONE']], BAD: ['Huỷ / thất bại', ['CANCELLED', 'FAILED', 'RETURNED']] };
  if (!G[OTAB]) OTAB = 'ALL';
  const inG = (o, k) => !G[k][1] || G[k][1].includes(o.status);
  const list = os.filter(o => inG(o, OTAB));
  return acctShell('orders', `<h2 style="margin-bottom:16px">Đơn hàng của tôi</h2><div class="tabs">${Object.entries(G).map(([k, [n]]) => `<button class="chip ${OTAB === k ? 'on' : ''}" data-otab="${k}">${n} ${os.filter(o => inG(o, k)).length}</button>`).join('')}</div>
   ${list.length ? list.map(o => `<div class="oc"><div class="oh"><div><b>Đơn #${o.id}</b> <span class="mut small">· ${fmtDate(o.created)}</span></div><span class="badge ${STATUS[o.status][1]}">${STATUS[o.status][0]}</span></div>
   ${o.items.slice(0, 2).map(i => `<div class="oi"><img src="${img(i.img)}" alt=""><div><div style="font-weight:600">${esc(i.name)}</div><div class="mut small">${esc(DB.color(i.color).name)} / ${i.size} × ${i.qty}</div></div><span>${money(i.price * i.qty)}</span></div>`).join('')}${o.items.length > 2 ? `<div class="mut small">+ ${o.items.length - 2} sản phẩm khác</div>` : ''}
   <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:12px;margin-top:6px"><span>Tổng: <b style="font-size:18px">${money(o.total)}</b></span><span style="display:flex;gap:8px">${['PENDING', 'CONFIRMED'].includes(o.status) ? `<button class="btn ghost sm" data-ocancel="${o.id}">Huỷ đơn</button>` : ''}${o.status === 'DONE' && o.reviewed.length < o.items.length ? `<button class="btn sm acc" data-oreview="${o.id}">Đánh giá</button>` : ''}<a class="btn sm" href="#order-${o.id}">Chi tiết</a></span></div></div>`).join('')
      : `<div class="empty">${ic('box')}<p>Chưa có đơn hàng nào</p><a class="btn sm" href="#shop">Mua sắm ngay</a></div>`}`);
};
V.order = id => {
  if (needLogin('order-' + id)) return '';
  const o = D().orders.find(x => x.id === +id && (x.user === DB.s.user || DB.isAdmin())); if (!o) return V.notfound();
  const steps = ['Đặt hàng', 'Đã xác nhận', 'Đang lấy hàng', 'Đang giao', 'Đã giao'];
  const idx = { PENDING: 0, CONFIRMED: 1, WAIT_PICKUP: 2, PICKED: 2, RECEIVED: 2, SHIPPING: 3, FAILED: 3, DONE: 4 }[o.status] ?? -1;
  const sp = o.shipper && DB.shipperById(o.shipper);
  return acctShell('orders', `<a href="#orders" class="mut small">← Quay lại danh sách</a><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin:10px 0;flex-wrap:wrap"><h2>Đơn hàng #${o.id}</h2><span class="badge ${STATUS[o.status][1]}">${STATUS[o.status][0]}</span></div>
   <div class="mut small">Đặt lúc ${fmtDate(o.created)}</div>
   ${idx >= 0 ? `<div class="track" style="grid-template-columns:repeat(5,1fr)">${steps.map((s, i) => `<div class="${i <= idx ? 'on' : ''}">${s}</div>`).join('')}</div>` : ''}
   ${o.status === 'CANCELLED' ? '<div class="note" style="margin:16px 0">Đơn hàng đã được huỷ, sản phẩm đã hoàn lại kho.</div>' : ''}
   ${o.status === 'FAILED' ? `<div class="note" style="margin:16px 0">${ic('info')}<span>Lần giao vừa rồi không thành công: <b>${esc(o.failReason || '')}</b>. Cửa hàng sẽ liên hệ để giao lại.</span></div>` : ''}
   ${o.status === 'RETURNED' ? '<div class="note" style="margin:16px 0">Đơn không giao được và đã hoàn về kho. Nếu đã thanh toán, bạn sẽ được hoàn tiền.</div>' : ''}
   ${sp && !['DONE', 'RETURNED'].includes(o.status) ? `<div class="note" style="margin:0 0 16px">${ic('truck')}<span>Shipper <b>${esc(sp.name)}</b> · ${esc(sp.phone)} · ${esc(sp.vehicle)} ${esc(sp.plate)}</span></div>` : ''}
   <details class="acc-list"><summary>Lịch sử đơn hàng</summary>${timeline(o)}</details>
   <div class="grid2" style="margin:18px 0"><div class="panel" style="position:static"><b>Người nhận</b><p class="small" style="margin:6px 0 0">${esc(o.name)} · ${esc(o.phone)}<br>${esc(o.address)}${o.province ? ', ' + esc(o.province) : ''}${o.note ? '<br><i class="mut">Ghi chú: ' + esc(o.note) + '</i>' : ''}</p></div>
   <div class="panel" style="position:static"><b>Thanh toán</b><p class="small" style="margin:6px 0 0">${PAY[o.pay]}<br>${o.paid ? '<span style="color:var(--ok)">Đã thanh toán</span>' : 'Chưa thanh toán'}</p></div></div>
   ${o.items.map(i => `<div class="oi"><img src="${img(i.img)}" alt=""><div><a href="#p-${i.pid}" style="font-weight:600">${esc(i.name)}</a><div class="mut small">${esc(DB.color(i.color).name)} / ${i.size} × ${i.qty}</div></div><span>${money(i.price * i.qty)}</span></div>`).join('')}
   <div style="max-width:360px;margin-left:auto;margin-top:12px"><div class="sumrow"><span>Tạm tính</span><span>${money(o.subtotal)}</span></div>${o.discount ? `<div class="sumrow"><span>Giảm giá ${esc(o.voucher)}</span><span>−${money(o.discount)}</span></div>` : ''}<div class="sumrow"><span>Vận chuyển</span><span>${o.ship ? money(o.ship) : 'Miễn phí'}</span></div><div class="sumrow t"><span>Tổng</span><span>${money(o.total)}</span></div></div>
   <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap">${['PENDING', 'CONFIRMED'].includes(o.status) ? `<button class="btn ghost sm" data-ocancel="${o.id}">Huỷ đơn</button>` : ''}${o.pay === 'VNPAY' && !o.paid && o.status === 'PENDING' ? `<a class="btn sm" href="#pay-${o.id}">Thanh toán lại</a>` : ''}${o.status === 'DONE' && o.reviewed.length < o.items.length ? `<button class="btn acc sm" data-oreview="${o.id}">Đánh giá sản phẩm</button>` : ''}<button class="btn ghost sm" data-invoice="${o.id}">Xem hoá đơn</button></div>`);
};
const reviewModal = oid => {
  const o = D().orders.find(x => x.id === +oid);
  const left = o.items.filter(i => !o.reviewed.includes(i.vid));
  const b = modal(`<h2 style="margin-bottom:14px">Đánh giá sản phẩm</h2>${left.map(i => `<div class="oc" data-rvi="${i.vid}"><div class="oi" style="padding:0"><img src="${img(i.img)}" alt=""><div><b>${esc(i.name)}</b><div class="mut small">${esc(DB.color(i.color).name)} / ${i.size}</div></div><span></span></div>
    <div class="starpick" data-star="5">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-sp="${n}" class="on" aria-label="${n} sao">★</button>`).join('')}</div><textarea class="in" placeholder="Chất liệu, form dáng, size có vừa không?" aria-label="Nội dung"></textarea></div>`).join('')}<button class="btn acc block" id="rvSend">Gửi đánh giá</button>`, true);
  $('#rvSend', b).onclick = async () => {
    const list = $$('[data-rvi]', b).map(el => ({ vid: +el.dataset.rvi, star: +$('.starpick', el).dataset.star, text: $('textarea', el).value.trim() }));
    if (await DB.act('POST', `/api/orders/${o.id}/reviews`, list, 'Cảm ơn bạn đã đánh giá!')) { closeAll(); route(); }
  };
};
const invoice = oid => {
  const o = D().orders.find(x => x.id === +oid);
  modal(`<div style="font-family:inherit"><div style="display:flex;justify-content:space-between;align-items:start;gap:10px"><div><div class="logo">đường may<i>.</i></div><div class="mut small">duongmay.vn</div></div><div style="text-align:right"><b>HOÁ ĐƠN BÁN HÀNG</b><div class="mut small">#${o.id} · ${fmtDate(o.created)}</div></div></div>
  <p class="small" style="margin:16px 0">Khách hàng: <b>${esc(o.name)}</b> · ${esc(o.phone)}<br>${esc(o.address)}${o.province ? ', ' + esc(o.province) : ''}</p>
  <div class="scroll"><table class="sz-t" style="text-align:left"><tr><th>Sản phẩm</th><th>SL</th><th style="text-align:right">Đơn giá</th><th style="text-align:right">Thành tiền</th></tr>${o.items.map(i => `<tr><td>${esc(i.name)}<div class="mut small">${esc(DB.color(i.color).name)} / ${i.size}</div></td><td>${i.qty}</td><td style="text-align:right">${money(i.price)}</td><td style="text-align:right">${money(i.price * i.qty)}</td></tr>`).join('')}</table></div>
  <div style="max-width:300px;margin-left:auto;margin-top:10px"><div class="sumrow"><span>Tạm tính</span><span>${money(o.subtotal)}</span></div>${o.discount ? `<div class="sumrow"><span>Giảm giá</span><span>−${money(o.discount)}</span></div>` : ''}<div class="sumrow"><span>Vận chuyển</span><span>${money(o.ship)}</span></div><div class="sumrow t"><span>Tổng</span><span>${money(o.total)}</span></div></div>
  <p class="small mut">Thanh toán: ${PAY[o.pay]} · ${o.paid ? 'Đã thanh toán' : 'Chưa thanh toán'}</p></div>`, true);
};
V.vouchers = () => {
  const me = DB.me();
  const vs = D().vouchers;
  const vc = v => `<div class="vc ${v.vip ? 'vip' : ''}"><div class="l">${v.type === 'percent' ? v.value + '%' : (v.value / 1000) + 'K'}<small>${v.vip ? 'VIP' : 'GIẢM'}</small></div><div class="r"><code>${esc(v.code)}</code><div class="small">${esc(v.desc)}</div><div class="mut small">Đơn từ ${money(v.min)} · HSD ${new Date(v.expires).toLocaleDateString('vi-VN')} · Còn ${v.qty} lượt</div>
   <div style="display:flex;gap:6px;margin-top:4px">${v.vip && !(me && me.vip) ? '<span class="badge">Dành cho VIP</span>' : me && me.wallet.includes(v.code) ? '<span class="badge ok">Đã lưu</span>' : `<button class="btn sm" data-vsave="${v.code}">Lưu mã</button>`}<button class="btn ghost sm" data-vcopy="${v.code}">Dùng ngay</button></div></div></div>`;
  const body = `<h2 style="margin-bottom:6px">Kho voucher</h2><p class="mut" style="margin:0 0 20px">Lưu mã để dùng khi thanh toán. Mã VIP chỉ áp dụng cho thành viên VIP.</p><div class="vgrid">${vs.map(vc).join('')}</div>`;
  return me ? acctShell('vouchers', body) : `<div class="page wrap" style="padding-block:24px 48px">${body}</div>`;
};
V.wishlist = () => {
  const ps = DB.s.wish.map(DB.product).filter(Boolean);
  const body = `<h2 style="margin-bottom:20px">Sản phẩm yêu thích</h2>${ps.length ? `<div class="pgrid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${ps.map(card).join('')}</div>` : `<div class="empty">${ic('heart')}<p>Bạn chưa thả tim sản phẩm nào</p><a class="btn sm" href="#shop">Khám phá</a></div>`}`;
  return DB.me() ? acctShell('wishlist', body) : `<div class="page wrap" style="padding-block:24px 48px">${body}</div>`;
};

/* ----- auth ----- */
V.shipperLogin = () => `<div class="splogin"><div class="spl-card">
  <a href="#home" class="logo" style="color:inherit">đường may<i>.</i></a>
  <div class="spl-ic">${ic('truck', 1.6)}</div>
  <h1>Cổng giao hàng</h1><p class="spl-sub">Dành cho shipper của Đường May. Đăng nhập để nhận đơn và cập nhật trạng thái giao.</p>
  <form id="spLoginForm" style="display:grid;gap:14px;text-align:left">
    <label class="f">Tên đăng nhập<input class="in" id="slU" required autocomplete="username" autocapitalize="none"></label>
    <label class="f">Mật khẩu<input class="in" id="slP" type="password" required autocomplete="current-password"></label>
    <div class="small" id="slErr" style="color:var(--acc);min-height:1.2em"></div>
    <button class="btn acc block" style="min-height:54px;font-size:17px">Đăng nhập</button>
  </form>
  <div class="demo" style="margin-top:16px;text-align:left">Tài khoản thử: <code>shipper1</code> … <code>shipper4</code> / <code>123</code></div>
  <p class="small" style="margin:18px 0 0;opacity:.7">Chưa có tài khoản? Liên hệ quản lý cửa hàng để được cấp. <a href="#home" class="lnk" style="border:0">Về cửa hàng</a></p>
</div></div>`;
V.login = () => `<div class="page auth"><div class="ph"><img src="${img('wool-2')}" alt=""></div><div class="fm"><form id="loginForm"><h1>Đăng nhập</h1><p class="mut" style="margin:0">Chào mừng bạn quay lại.</p>
  <label class="f">Tên đăng nhập<input class="in" id="lgU" required autocomplete="username"></label>
  <label class="f">Mật khẩu<input class="in" id="lgP" type="password" required autocomplete="current-password"></label>
  <div class="small" id="lgErr" style="color:var(--acc)"></div><button class="btn block">Đăng nhập</button>
  <p class="small" style="text-align:center">Chưa có tài khoản? <a class="lnk" href="#signup">Đăng ký</a></p>
  <div class="demo"><b>Tài khoản dùng thử</b><br>Khách: <code>khach</code> / <code>123</code> · Quản trị: <code>admin</code> / <code>123</code><br>Shipper: <code>shipper1</code> … <code>shipper4</code> / <code>123</code></div></form></div></div>`;
V.signup = () => `<div class="page auth"><div class="ph"><img src="${img('hori-10')}" alt=""></div><div class="fm"><form id="signForm"><h1>Tạo tài khoản</h1><p class="mut" style="margin:0">Nhận ngay mã CHAOBAN giảm 50.000đ.</p>
  <label class="f">Họ và tên<input class="in" id="sgName" required autocomplete="name"></label>
  <div class="grid2"><label class="f">Tên đăng nhập<input class="in" id="sgUser" required pattern="[a-zA-Z0-9_]{3,20}" title="3–20 ký tự chữ, số, gạch dưới" autocomplete="username"></label><label class="f">Số điện thoại<input class="in" id="sgPhone" pattern="0[0-9]{9}" title="10 số" autocomplete="tel"></label></div>
  <label class="f">Email<input class="in" id="sgEmail" type="email" required autocomplete="email"></label>
  <div class="grid2"><label class="f">Mật khẩu<input class="in" id="sgPass" type="password" required minlength="6" autocomplete="new-password"></label><label class="f">Nhập lại<input class="in" id="sgPass2" type="password" required autocomplete="new-password"></label></div>
  <div class="small" id="sgErr" style="color:var(--acc)"></div><button class="btn block">Đăng ký</button>
  <p class="small" style="text-align:center">Đã có tài khoản? <a class="lnk" href="#login">Đăng nhập</a></p></form></div></div>`;

/* ----- static pages ----- */
V.about = () => `<div class="page"><section class="band" style="min-height:520px"><div class="tx"><h1>Về Đường May</h1><p class="mut">Đường May bắt đầu từ một xưởng nhỏ chuyên quần tây nam, với niềm tin rằng một chiếc quần vừa vặn có thể thay đổi cả ngày làm việc của bạn. Hôm nay chúng tôi mở rộng sang áo khoác, sơ mi và thời trang nữ, nhưng vẫn giữ cách làm cũ: chọn vải kỹ, may chậm, kiểm tra từng đường chỉ.</p><div class="num"><span><b>22</b><span class="mut small">mẫu đang bán</span></span><span><b>30 ngày</b><span class="mut small">đổi size</span></span></div></div><div class="ph"><img src="${img('wool-1')}" alt=""></div></section>
 <div class="wrap"><div class="perks" style="margin:40px 0">${[['ruler', 'Vừa vặn', 'Bảng size theo chiều cao, cân nặng'], ['shield', 'Chất lượng', 'Kiểm tra từng sản phẩm'], ['swap', 'Đổi trả dễ', 'Trong 30 ngày'], ['truck', 'Giao nhanh', '1–2 ngày nội thành']].map(([i, b, s]) => `<div>${ic(i)}<span><b>${b}</b><span class="mut">${s}</span></span></div>`).join('')}</div></div></div>`;
V.contact = () => `<div class="page wrap" style="padding-block:30px 60px"><div class="two"><div><h1>Liên hệ</h1><p class="mut">Gửi câu hỏi về size, đơn hàng hay hợp tác. Chúng tôi phản hồi trong giờ làm việc (8:00–21:00).</p>
  <form id="ctForm" style="display:grid;gap:14px;margin-top:20px"><div class="grid2"><label class="f">Họ tên<input class="in" id="ctName" required></label><label class="f">Email<input class="in" id="ctEmail" type="email" required></label></div><label class="f">Nội dung<textarea class="in" id="ctMsg" required></textarea></label><div><button class="btn">Gửi tin nhắn</button></div></form></div>
  <aside class="panel"><h3>Cửa hàng</h3><p class="small">Địa chỉ, hotline và email của cửa hàng sẽ hiển thị tại đây.<br><span class="mut">(Cập nhật trong file js/app.js, mục V.contact)</span></p><h3 style="margin-top:20px">Giờ mở cửa</h3><p class="small">Thứ 2 – Chủ nhật: 8:00 – 21:00</p></aside></div></div>`;
V.notfound = () => `<div class="page wrap"><div class="empty" style="padding:100px 0"><h1 style="color:var(--ink)">404</h1><p>Không tìm thấy trang bạn cần.</p><a class="btn" href="#home">Về trang chủ</a></div></div>`;

/* ---------- router ---------- */
const route = () => {
  const h = (location.hash || '#home').slice(1);
  let [name, ...rest] = h.split('-'); const arg = rest.join('-');
  // tài khoản shipper chỉ được dùng trang shipper, không vào cửa hàng
  if (DB.isShipper() && name !== 'shipper') { if (location.hash !== '#shipper') location.hash = 'shipper'; else route(); return; }
  if (name === 'shipper' && arg === 'login') {
    if (DB.isShipper()) { location.hash = 'shipper'; return; }
    closeAll(); document.body.classList.remove('is-admin'); document.body.classList.add('is-shipper');
    $('#app').innerHTML = V.shipperLogin(); document.title = 'Đăng nhập shipper · Đường May'; window.scrollTo(0, 0); return;
  }
  if (name === 'shipper') { if (DB.isShipper() || DB.isAdmin()) { closeAll(); return SHIPPER.render(); } location.hash = 'shipper-login'; return; }
  document.body.classList.remove('is-shipper');
  if (name.startsWith('admin')) { if (window.ADMIN && DB.isAdmin()) return ADMIN.render(arg || 'dash'); if (!DB.me()) { NEXT = 'admin'; location.hash = 'login'; return; } }
  document.body.classList.remove('is-admin');
  closeAll();
  const fn = V[name] || V.notfound;
  const html = fn(arg);
  if (html === '' && !V[name]) return;
  $('#app').innerHTML = html;
  fn.after && fn.after(arg);
  window.scrollTo({ top: 0, behavior: 'instant' });
  $$('nav.main a').forEach(a => a.style.background = a.getAttribute('href') === '#' + h ? 'var(--soft)' : '');
  document.title = ({ home: 'Đường May — Thời trang may đo sẵn', shop: 'Cửa hàng', p: (DB.product(arg) || {}).name, cart: 'Giỏ hàng', checkout: 'Thanh toán' }[name] || 'Đường May') + (name === 'home' ? '' : ' · Đường May');
  reveal(); refreshHead();
};
window.addEventListener('hashchange', route);
window.APP = { route, card, money, addToCart, refreshHead, renderCart };

/* reveal on scroll */
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('shown'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -40px' }) : null;
function reveal() { $$('.rv:not(.shown)').forEach((el, i) => { if (io) { el.style.transitionDelay = (i % 4) * 60 + 'ms'; io.observe(el); } else el.classList.add('shown'); }); }

/* hero autoplay */
let heroI = 0;
const heroGo = i => {
  const s = $$('.hero .slide'); if (!s.length) return; heroI = (i + s.length) % s.length;
  s.forEach((e, k) => e.classList.toggle('on', k === heroI)); $$('.hero [data-dot]').forEach((e, k) => e.classList.toggle('on', k === heroI));
  const k = $('#heroK'), h = hero[heroI]; k.classList.add('sw');
  setTimeout(() => { k.innerHTML = heroText(h); $('#heroPh').href = h.l; $('#heroTag').innerHTML = h.c + ' ' + ic('arrow'); requestAnimationFrame(() => k.classList.remove('sw')); }, 350);
};
setInterval(() => { if (!document.hidden && $('.hero')) heroGo(heroI + 1); }, 6000);

/* ---------- search ---------- */
const searchRender = q => {
  q = q.trim().toLowerCase();
  const ps = q ? D().products.filter(p => p.active && (p.name + ' ' + DB.cat(p.cat).name).toLowerCase().includes(q)).slice(0, 6) : D().products.slice().sort((a, b) => b.sold - a.sold).slice(0, 4);
  $('#sres').innerHTML = (q ? '' : '<div class="mut small" style="padding:4px 8px">Tìm nhiều nhất</div>') + (ps.length ? ps.map(p => `<a href="#p-${p.id}"><img src="${img(p.images[Object.keys(p.images)[0]][0])}" alt=""><div><div style="font-weight:600">${esc(p.name)}</div><div class="mut small">${esc(DB.cat(p.cat).name)} · ${money(DB.finalPrice(p))}</div></div></a>`).join('') + (q ? `<a href="#shop-q-${encodeURIComponent(q.replace(/\s+/g, '-'))}" style="justify-content:center;font-weight:600">Xem tất cả kết quả cho “${esc(q)}” →</a>` : '') : '<p class="mut" style="padding:8px">Không có kết quả</p>');
};

/* ---------- chatbot (FAQ + tìm sản phẩm) ---------- */
const bot = text => {
  const t = text.toLowerCase();
  const has = (...k) => k.some(x => t.includes(x));
  if (has('size', 'cỡ', 'kg', 'cao')) {
    const h = +(t.match(/(1[4-9]\d)\s*(cm)?/) || [])[1], w = +(t.match(/(\d{2})\s*kg/) || [])[1];
    if (h && w) { const pants = w < 55 ? 29 : w < 61 ? 29 + (h > 172) : w < 66 ? 30 + (h > 172) : w < 71 ? 31 + (h > 172) : w < 76 ? 32 : 33; return `Với ${h}cm / ${w}kg, bạn nên chọn quần size <b>${pants}</b> và áo size <b>${w < 55 ? 'S' : w < 66 ? (h > 168 ? 'L' : 'M') : w < 76 ? (h > 168 ? 'XL' : 'L') : 'XL'}</b>.`; }
    return 'Bạn cho mình chiều cao và cân nặng nhé, ví dụ: “170cm 65kg”. Hoặc xem <a href="#" data-sizeguide>bảng size</a>.';
  }
  if (has('ship', 'giao', 'vận chuyển', 'phí')) return 'Phí ship từ 20.000đ tuỳ tỉnh. Hà Nội & TP.HCM miễn phí cho đơn từ 499.000đ, giao 1–2 ngày.';
  if (has('đổi', 'trả', 'hoàn')) return 'Bạn được đổi size miễn phí trong 30 ngày nếu sản phẩm còn tem mác. Hoàn tiền nếu lỗi do nhà sản xuất.';
  if (has('voucher', 'mã', 'giảm', 'khuyến mãi', 'sale')) return 'Hiện có các mã: ' + D().vouchers.filter(v => !v.vip).map(v => `<b>${v.code}</b>`).join(', ') + '. Xem đầy đủ tại <a href="#vouchers">kho voucher</a>.';
  if (has('thanh toán', 'vnpay', 'cod', 'chuyển khoản')) return 'Cửa hàng nhận COD, VNPay và chuyển khoản ngân hàng.';
  if (has('đơn', 'order')) return DB.me() ? 'Bạn xem trạng thái đơn ở <a href="#orders">Đơn hàng của tôi</a>.' : 'Bạn <a href="#login">đăng nhập</a> để xem đơn hàng nhé.';
  const ps = D().products.filter(p => p.active && t.split(/\s+/).filter(w => w.length > 2).some(w => (p.name + ' ' + DB.cat(p.cat).name).toLowerCase().includes(w))).slice(0, 3);
  if (ps.length) return 'Mình gợi ý: ' + ps.map(p => `<a href="#p-${p.id}">${esc(p.name)}</a> (${money(DB.finalPrice(p))})`).join(', ');
  return 'Mình chưa hiểu lắm. Bạn có thể hỏi về size, phí ship, đổi trả, voucher hoặc tên sản phẩm (ví dụ “quần tây đen”).';
};
const chatSend = text => {
  if (!text.trim()) return;
  const b = $('#chatBody');
  b.insertAdjacentHTML('beforeend', `<div class="msg u">${esc(text)}</div><div class="typing" id="typing"><i></i><i></i><i></i></div>`); b.scrollTop = b.scrollHeight;
  setTimeout(() => { $('#typing')?.remove(); b.insertAdjacentHTML('beforeend', `<div class="msg b">${bot(text)}</div>`); b.scrollTop = b.scrollHeight; }, 650);
};

/* ---------- events ---------- */
document.addEventListener('click', e => {
  if (e.defaultPrevented) return;
  const t = e.target.closest('button,a,[data-close]'); if (!t) return;
  const d = t.dataset;
  if (d.close !== undefined || t.id === 'ov') return closeAll();
  if (t.id === 'cartBtn') { e.preventDefault(); renderCart(); return openDrawer('#cartDrawer'); }
  if (t.id === 'menuBtn') return openDrawer('#menuDrawer');
  if (t.id === 'searchBtn') { closeAll(); $('#searchPop').classList.add('on'); $('#ov').classList.add('on'); searchRender(''); setTimeout(() => $('#sq').focus(), 300); return; }
  if (t.id === 'chatFab') { $('#chat').classList.toggle('on'); if (!$('#chatBody').children.length) $('#chatBody').innerHTML = '<div class="msg b">Xin chào! Mình là trợ lý của Đường May. Bạn cần tư vấn size, phí ship hay tìm sản phẩm?</div>'; return; }
  if (t.id === 'chatClose') return $('#chat').classList.remove('on');
  if (d.q) return chatSend(d.q);
  if (d.dot) return heroGo(+d.dot);
  if (d.rail) { const r = $('#bestRail'); return r.scrollBy({ left: +d.rail * r.clientWidth * .8, behavior: 'smooth' }); }
  if (d.wish) { e.preventDefault(); const id = +d.wish, w = DB.s.wish; const i = w.indexOf(id); i < 0 ? w.push(id) : w.splice(i, 1); DB.saveS(); t.classList.toggle('on', i < 0); toast(i < 0 ? 'Đã thêm vào yêu thích' : 'Đã bỏ yêu thích'); return; }
  if (d.qadd) { e.preventDefault(); addToCart(+d.qadd); return; }
  if (d.cq) { const it = DB.s.cart.find(x => x.vid === +d.cq); if (it) { DB.cartSet(+d.cq, it.qty + +d.d); refreshHead(); renderCart(); if (location.hash === '#cart') route(); } return; }
  if (d.crm) { DB.cartRemove(+d.crm); refreshHead(); renderCart(); if (location.hash === '#cart') route(); toast('Đã xoá sản phẩm khỏi giỏ'); return; }
  if (d.cclear !== undefined) return ask('Xoá toàn bộ sản phẩm trong giỏ?', () => { DB.cartClear(); refreshHead(); renderCart(); route(); }, 'Xoá hết');
  if (t.matches('a[href^="#"]') && d.sizeguide === undefined && d.logout === undefined && d.scroll === undefined) { if (d.next) NEXT = d.next; closeAll(); $('#chat').classList.remove('on'); return; }
  // shop filters
  if (d.fc) { const a = F.color, i = a.indexOf(d.fc); i < 0 ? a.push(d.fc) : a.splice(i, 1); t.classList.toggle('on'); F.page = 1; return shopGrid(); }
  if (d.fs) { const a = F.size, i = a.indexOf(d.fs); i < 0 ? a.push(d.fs) : a.splice(i, 1); t.classList.toggle('on'); F.page = 1; return shopGrid(); }
  if (d.fx) { if (d.fx === 'q') F.q = ''; else F[d.fx] = F[d.fx].filter(x => x !== d.v); F.page = 1; $$('#fpanel,#fDrawerBody').forEach(p => p.innerHTML = filterPanel()); return shopGrid(); }
  if (d.freset !== undefined) { const keep = { special: F.special }; resetF(); Object.assign(F, keep); $$('#fpanel,#fDrawerBody').forEach(p => p.innerHTML = filterPanel()); closeAll(); return shopGrid(); }
  if (d.more !== undefined) { F.page++; return shopGrid(); }
  if (d.fopen !== undefined) { $('#fDrawerBody').innerHTML = filterPanel(); return openDrawer('#filterDrawer'); }
  // product
  if (d.pc) { PS.color = d.pc; PS.i = 0; return pdDraw(); }
  if (d.ps) { PS.size = d.ps; return pdDraw(); }
  if (d.gi) { PS.i = +d.gi; return pdDraw(); }
  if (d.gn) { const n = PS.p.images[PS.color].length; PS.i = (PS.i + +d.gn + n) % n; return pdDraw(); }
  if (d.pq) { PS.qty = Math.max(1, PS.qty + +d.pq); return pdDraw(); }
  if (t.id === 'pdAdd' || t.id === 'pdBuy') {
    if (!PS.size) { toast('Vui lòng chọn kích cỡ'); $('#pdSizes').animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 300, iterations: 2 }); return; }
    const v = PS.p.variants.find(x => x.color === PS.color && x.size === PS.size);
    const ok = addToCart(v.id, PS.qty, t.id === 'pdBuy');
    if (ok !== false && t.id === 'pdBuy') location.hash = 'checkout';
    return;
  }
  if (d.sizeguide !== undefined) { e.preventDefault(); sizeGuide(); sgCalc(); return; }
  if (d.scroll) { e.preventDefault(); $('#' + d.scroll).scrollIntoView({ behavior: 'smooth' }); return; }
  // checkout
  if (d.vapply !== undefined) { e.preventDefault(); CK.voucher = $('#ckV').value.trim().toUpperCase(); DB.s.voucher = CK.voucher; DB.saveS(); return ckSum(); }
  if (d.vpick) { e.preventDefault(); CK.voucher = CK.voucher === d.vpick ? '' : d.vpick; DB.s.voucher = CK.voucher; DB.saveS(); return ckSum(); }
  if (d.paid) { const id = +d.paid; DB.act('POST', `/api/orders/${id}/mock-pay`, { bank: $('#bank').value }, 'Thanh toán thành công').then(r => { if (r) { if (r.order) DB.keepOrder(r.order); location.hash = 'done-' + id; } }); return; }
  if (d.payfail) { toast('Giao dịch đã huỷ. Đơn hàng vẫn được giữ, bạn có thể thanh toán lại.'); location.hash = DB.me() ? 'order-' + d.payfail : 'home'; return; }
  // account
  if (d.logout !== undefined) { e.preventDefault(); const to = document.body.classList.contains('is-shipper') ? 'shipper-login' : 'home'; DB.logout().then(() => { toast('Đã đăng xuất'); refreshHead(); if (location.hash === '#' + to) route(); else location.hash = to; }); return; }
  if (d.otab) { OTAB = d.otab; return route(); }
  if (d.ocancel) return ask('Huỷ đơn hàng #' + d.ocancel + '?', async () => { if (await DB.cancelOrder(d.ocancel)) toast('Đã huỷ đơn hàng'); else toast('Không huỷ được đơn hàng'); route(); }, 'Huỷ đơn');
  if (d.oreview) return reviewModal(d.oreview);
  if (d.invoice) return invoice(d.invoice);
  if (d.sp) { const w = t.parentElement; w.dataset.star = d.sp; $$('button', w).forEach((b, i) => b.classList.toggle('on', i < +d.sp)); return; }
  if (d.vipme !== undefined) { DB.act('POST', '/api/me/vip', undefined, 'Chúc mừng! Bạn đã là thành viên VIP').then(r => r && route()); return; }
  if (d.vsave) { if (needLogin('vouchers')) return; DB.act('POST', '/api/me/wallet/' + encodeURIComponent(d.vsave), undefined, 'Đã lưu mã ' + d.vsave).then(r => r && route()); return; }
  if (d.vcopy) { DB.s.voucher = d.vcopy; DB.saveS(); try { navigator.clipboard.writeText(d.vcopy).catch(() => { }); } catch (_) { } toast('Mã ' + d.vcopy + ' sẽ được áp dụng khi thanh toán'); return; }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.f) { const a = F[t.dataset.f], i = a.indexOf(t.value); t.checked ? i < 0 && a.push(t.value) : a.splice(i, 1); F.page = 1; return shopGrid(); }
  if (t.id === 'fsort') { F.sort = t.value; return shopGrid(); }
  if (t.id === 'fmax') { F.max = +t.value >= +t.max ? 0 : +t.value; F.page = 1; return shopGrid(); }
  if (t.id === 'ckProv') return ckSum();
  if (t.dataset.ci) { DB.cartSet(+t.dataset.ci, parseInt(t.value) || 1); refreshHead(); renderCart(); if (location.hash === '#cart') route(); }
  if (t.id === 'pdQty') { PS.qty = Math.max(1, parseInt(t.value) || 1); pdDraw(); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'sq') searchRender(t.value);
  if (t.id === 'fmax') $$('#fmaxv').forEach(x => x.textContent = 'Đến ' + money(+t.value));
  if (t.id === 'sgH' || t.id === 'sgW') sgCalc();
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'searchForm') { const q = $('#sq').value.trim(); if (q) { closeAll(); location.hash = 'shop-q-' + encodeURIComponent(q.replace(/\s+/g, '-')); } return; }
  if (f.id === 'chatForm') { const i = $('#chatIn'); chatSend(i.value); i.value = ''; return; }
  if (f.id === 'vipForm') { const me = DB.me(); if (me) { DB.act('POST', '/api/me/vip', undefined, 'Bạn đã là thành viên VIP! Mã VIP20 đã sẵn sàng.'); } else toast('Đã ghi nhận ' + esc($('#vipEmail').value) + '. Hãy tạo tài khoản để kích hoạt VIP.'); f.reset(); return; }
  if (f.id === 'spLoginForm') {
    const btn = $('button', f); btn.disabled = true;
    Promise.resolve(DB.login($('#slU').value, $('#slP').value, 'shipper')).then(err => {
      btn.disabled = false;
      if (err) { $('#slErr').textContent = err; return; }
      toast('Đăng nhập thành công'); refreshHead(); location.hash = 'shipper';
    });
    return;
  }
  if (f.id === 'loginForm') { const err = await DB.login($('#lgU').value, $('#lgP').value); if (err) { $('#lgErr').textContent = err; return; } toast('Đăng nhập thành công'); refreshHead(); location.hash = NEXT || (DB.isAdmin() ? 'admin' : DB.isShipper() ? 'shipper' : 'home'); NEXT = ''; return; }
  if (f.id === 'signForm') {
    if ($('#sgPass').value !== $('#sgPass2').value) { $('#sgErr').textContent = 'Mật khẩu nhập lại không khớp'; return; }
    const err = await DB.signup({ fullname: $('#sgName').value.trim(), username: $('#sgUser').value.trim(), email: $('#sgEmail').value.trim(), phone: $('#sgPhone').value.trim(), password: $('#sgPass').value });
    if (err) { $('#sgErr').textContent = err; return; } toast('Tạo tài khoản thành công! Mã CHAOBAN đã vào kho voucher.'); refreshHead(); location.hash = NEXT || 'home'; NEXT = ''; return;
  }
  if (f.id === 'profForm') { if (await DB.act('PUT', '/api/me', { fullname: $('#pfName').value.trim(), email: $('#pfEmail').value.trim(), phone: $('#pfPhone').value.trim(), province: $('#pfProv').value, address: $('#pfAddr').value.trim() }, 'Đã lưu thông tin')) route(); return; }
  if (f.id === 'pwForm') { if (await DB.act('POST', '/api/me/password', { oldPassword: $('#pwOld').value, newPassword: $('#pwNew').value }, 'Đã đổi mật khẩu')) f.reset(); return; }
  if (f.id === 'ctForm') { f.reset(); return toast('Cảm ơn bạn! Tin nhắn đã được ghi nhận (bản demo chưa gửi email).'); }
  if (f.id === 'ckForm') {
    const t = ckTotals(); if (!t.L.length) return;
    const pay = $('input[name=pay]:checked').value;
    const btn = $('#ckBtn'); btn.disabled = true; btn.textContent = 'Đang đặt hàng…';
    const r = await DB.placeOrder({
      name: $('#ckName').value.trim(), phone: $('#ckPhone').value.trim(), email: $('#ckEmail').value.trim(),
      address: $('#ckAddr').value.trim(), district: $('#ckDist').value.trim(), province: t.prov, note: $('#ckNote').value.trim(),
      items: t.L.map(x => ({ vid: x.vid, qty: x.qty })), voucher: t.vr.ok ? t.vr.v.code : '', pay
    });
    if (r.err) { btn.disabled = false; btn.textContent = 'Đặt hàng'; return toast(esc(r.err)); }
    DB.cartClear(); CK.voucher = ''; refreshHead(); f.reset();
    if (pay === 'VNPAY') {
      try { const v = await DB.call('POST', `/api/orders/${r.order.id}/vnpay`); if (v.url) { location.href = v.url; return; } } catch (err) { toast(esc(err.message)); }
      location.hash = 'pay-' + r.order.id;
    } else location.hash = 'done-' + r.order.id;
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeAll(); $('#chat').classList.remove('on'); }
  if ($('#gal') && !e.target.closest('input,textarea,select') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const n = PS.p.images[PS.color].length; PS.i = (PS.i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n; pdDraw(); }
});
/* zoom ảnh khi rê chuột */
document.addEventListener('mousemove', e => { const m = e.target.closest('#gmain'); if (!m) return; const im = $('img', m), r = m.getBoundingClientRect(); im.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; im.style.transform = 'scale(1.8)'; });
document.addEventListener('mouseout', e => { const m = e.target.closest && e.target.closest('#gmain'); if (m && !m.contains(e.relatedTarget)) $('img', m).style.transform = ''; });
addEventListener('scroll', () => $('header.top').classList.toggle('sc', scrollY > 10), { passive: true });

$('#chatQs').innerHTML = ['Tư vấn size', 'Phí ship?', 'Mã giảm giá', 'Chính sách đổi trả'].map(q => `<button data-q="${q}">${q}</button>`).join('');
const restore = d => {
  route(); renderCart();
  (d && d.f || []).forEach(([id, v]) => { const e = document.getElementById(id); if (!e) return; if (typeof v === 'boolean') e.checked = v; else e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); });
};
const hot = window.claude && window.claude.hot;
if (hot) hot.snapshot(() => ({ f: $$('#app input[id],#app textarea[id],#app select[id]').filter(e => !/password|file/.test(e.type)).map(e => [e.id, /checkbox|radio/.test(e.type) ? e.checked : e.value]) }));
DB.init().then(() => hot && hot.ready ? hot.ready(restore) : restore(hot && hot.data))
  .catch(err => { $('#app').innerHTML = `<div class="page wrap"><div class="empty" style="padding:100px 0"><h2 style="color:var(--ink)">Không kết nối được máy chủ</h2><p>${esc(err.message)}</p><button class="btn" onclick="location.reload()">Thử lại</button></div></div>`; });
}
