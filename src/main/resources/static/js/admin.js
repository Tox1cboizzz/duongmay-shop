/* Trang quản trị: dashboard, sản phẩm & biến thể, đơn hàng, bán tại quầy, voucher, phí ship, danh mục, khách hàng & phân quyền */
window.ADMIN = (() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const D = () => DB.d;
  let page = 'dash', st = { q: '', cat: '', status: '', type: '', pos: [], posQ: '' };
  const menu = [['dash', 'grid', 'Tổng quan'], ['products', 'box', 'Sản phẩm'], ['orders', 'bag', 'Đơn hàng'], ['delivery', 'truck', 'Phân công giao hàng'], ['shippers', 'bike', 'Shipper'], ['pos', 'store', 'Bán tại quầy'], ['vouchers', 'ticket', 'Voucher'], ['ship', 'swap', 'Phí vận chuyển'], ['catalog', 'filter', 'Danh mục, thương hiệu, màu'], ['customers', 'user', 'Khách hàng & quyền']];
  const STAFF_PAGES = ['dash', 'orders', 'delivery', 'pos'];
  const isAdmin = () => DB.me().roles.includes('ADMIN');

  const render = p => {
    page = menu.some(m => m[0] === p) ? p : 'dash';
    if (!isAdmin() && !STAFF_PAGES.includes(page)) page = 'pos';
    document.body.classList.add('is-admin');
    UI.closeAll();
    $('#app').innerHTML = `<div class="adm"><aside id="admSide"><a href="#home" class="logo">đường may<i>.</i></a>
      ${menu.filter(m => isAdmin() || STAFF_PAGES.includes(m[0])).map(([k, i, n]) => `<a href="#admin-${k}" class="${k === page ? 'on' : ''}">${ic(i)}${n}</a>`).join('')}
      <span class="sp"></span><a href="#home">${ic('left')}Về cửa hàng</a><a href="#" data-logout>${ic('logout')}Đăng xuất</a></aside>
      <div class="ct"><button class="ib mtop" data-admmenu aria-label="Menu quản trị" style="margin-bottom:10px;background:var(--card)">${ic('menu')}</button><div id="admBody">${V[page]()}</div></div></div>`;
    V[page].after && V[page].after();
    window.scrollTo(0, 0);
    document.title = 'Quản trị · Đường May';
  };
  const rerender = () => { $('#admBody').innerHTML = V[page](); V[page].after && V[page].after(); };
  const tb = (t, actions = '') => `<div class="tb"><h1>${t}</h1><div style="display:flex;gap:8px;flex-wrap:wrap">${actions}</div></div>`;
  const V = {};

  /* ----- dashboard ----- */
  V.dash = () => {
    const os = D().orders, now = new Date();
    const dayKey = d => d.toLocaleDateString('sv');
    const days = [...Array(30)].map((_, i) => { const d = new Date(now); d.setDate(d.getDate() - 29 + i); return dayKey(d); });
    const valid = os.filter(o => !['CANCELLED', 'RETURNED'].includes(o.status));
    const rev = days.map(k => valid.filter(o => dayKey(new Date(o.created)) === k).reduce((s, o) => s + o.total, 0));
    const tot = rev.reduce((a, b) => a + b, 0), max = Math.max(...rev, 1);
    const in30 = valid.filter(o => days.includes(dayKey(new Date(o.created))));
    const prev = valid.filter(o => { const a = (now - new Date(o.created)) / 864e5; return a >= 30 && a < 60; }).reduce((s, o) => s + o.total, 0);
    const cust = D().accounts.filter(a => a.roles.includes('CUST')).length;
    const byStatus = Object.keys(STATUS).map(k => [k, os.filter(o => o.status === k).length]);
    const sold = {}; valid.forEach(o => o.items.forEach(i => sold[i.pid] = (sold[i.pid] || 0) + i.qty));
    const top = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const topMax = top.length ? top[0][1] : 1;
    const low = D().products.flatMap(p => p.variants.filter(v => v.stock <= 3).map(v => ({ p, v }))).slice(0, 8);
    const online = in30.filter(o => o.type === 'ONLINE').reduce((s, o) => s + o.total, 0);
    return tb('Tổng quan', `<span class="badge">30 ngày gần nhất</span>`) + `
    <div class="kpis"><div class="kpi"><span class="mut small">Doanh thu</span><b>${money(tot)}</b><span class="d mut">${prev ? (tot >= prev ? '▲ ' : '▼ ') + Math.abs(Math.round((tot - prev) / prev * 100)) + '% so với 30 ngày trước' : 'Online ' + Math.round(online / (tot || 1) * 100) + '% · Tại quầy ' + (100 - Math.round(online / (tot || 1) * 100)) + '%'}</span></div>
      <div class="kpi"><span class="mut small">Đơn hàng</span><b>${in30.length}</b><span class="d mut"><a href="#admin-delivery">${os.filter(o => o.status === 'PENDING').length} chờ xác nhận · ${os.filter(o => o.status === 'FAILED').length} giao thất bại</a></span></div>
      <div class="kpi"><span class="mut small">Giá trị đơn trung bình</span><b>${money(tot / (in30.length || 1))}</b><span class="d mut">Không tính đơn huỷ</span></div>
      <div class="kpi"><span class="mut small">Khách hàng</span><b>${cust}</b><span class="d mut">${D().accounts.filter(a => a.vip).length} thành viên VIP</span></div></div>
    <div class="dgrid"><div class="cardx"><h3>Doanh thu theo ngày</h3><div class="chart">${rev.map((r, i) => `<div style="height:${r / max * 100}%" data-t="${new Date(days[i]).toLocaleDateString('vi-VN')}: ${money(r)}" class="${i === 29 ? 'today' : ''}"></div>`).join('')}</div><div class="cx"><span>${new Date(days[0]).toLocaleDateString('vi-VN')}</span><span>Hôm nay</span></div></div>
      <div class="cardx"><h3>Trạng thái đơn</h3><div class="hb">${byStatus.map(([k, n]) => `<div>${STATUS[k][0]} <b style="float:right">${n}</b><span><i style="width:${n / os.length * 100}%;${k === 'CANCELLED' ? 'background:var(--acc)' : ''}"></i></span></div>`).join('')}</div></div></div>
    <div class="dgrid"><div class="cardx"><h3>Đơn hàng mới nhất</h3><div class="scroll">${orderTable([...os].sort((a, b) => b.id - a.id).slice(0, 6))}</div></div>
      <div class="cardx"><h3>Bán chạy nhất</h3><div class="hb">${top.map(([pid, n]) => `<div>${esc((DB.product(pid) || {}).name)} <b style="float:right">${n}</b><span><i style="width:${n / topMax * 100}%"></i></span></div>`).join('')}</div>
      <h3 style="margin-top:24px">Sắp hết hàng</h3>${low.length ? low.map(({ p, v }) => `<div class="small" style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line)"><span>${esc(p.name)} · ${esc(DB.color(v.color).name)}/${v.size}</span><b style="color:var(--acc)">${v.stock}</b></div>`).join('') : '<p class="mut small">Không có</p>'}</div></div>
    <p class="small mut">Số liệu tính từ các đơn trong hệ thống, gồm đơn mẫu được tạo sẵn để demo.</p>`;
  };

  /* ----- orders ----- */
  const orderTable = list => `<table class="t"><tr><th>Mã</th><th>Khách</th><th>Ngày</th><th>Loại</th><th>Tổng</th><th>Thanh toán</th><th>Trạng thái</th><th></th></tr>
    ${list.map(o => `<tr><td><b>#${o.id}</b></td><td>${esc(o.name)}<div class="mut small">${esc(o.phone || '')}</div></td><td class="small">${fmtDate(o.created)}</td><td><span class="badge">${o.type === 'POS' ? 'Tại quầy' : 'Online'}</span></td><td><b>${money(o.total)}</b></td><td class="small">${PAY[o.pay]}<br>${o.paid ? '<span style="color:var(--ok)">Đã TT</span>' : '<span class="mut">Chưa TT</span>'}</td><td><span class="badge ${STATUS[o.status][1]}">${STATUS[o.status][0]}</span>${o.shipper && DB.shipperById(o.shipper) ? `<div class="mut small" style="margin-top:4px">${ic('truck').replace('<svg', '<svg style="width:13px;height:13px;vertical-align:-2px"')} ${esc(DB.shipperById(o.shipper).name)}</div>` : ''}</td><td><button class="btn sm ghost" data-aord="${o.id}">Xem</button></td></tr>`).join('')}</table>`;
  V.orders = () => {
    let os = [...D().orders].sort((a, b) => b.id - a.id);
    if (st.status) os = os.filter(o => o.status === st.status);
    if (st.type) os = os.filter(o => o.type === st.type);
    if (st.q) { const q = st.q.toLowerCase(); os = os.filter(o => ('#' + o.id + o.name + o.phone).toLowerCase().includes(q)); }
    return tb('Đơn hàng', `<a class="btn sm" href="#admin-pos">${ic('store')} Tạo đơn tại quầy</a>`) + `<div class="af"><input class="in" id="aq" placeholder="Tìm mã đơn, tên, SĐT" value="${esc(st.q)}" aria-label="Tìm"><select class="in" id="ast" aria-label="Trạng thái"><option value="">Tất cả trạng thái</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${st.status === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select><select class="in" id="aty" aria-label="Loại"><option value="">Online & tại quầy</option><option value="ONLINE" ${st.type === 'ONLINE' ? 'selected' : ''}>Online</option><option value="POS" ${st.type === 'POS' ? 'selected' : ''}>Tại quầy</option></select></div>
     <div class="tw"><div class="scroll">${orderTable(os.slice(0, 80))}</div></div><p class="small mut">${os.length} đơn${os.length > 80 ? ' · hiển thị 80 đơn mới nhất' : ''}</p>`;
  };
  const shipperSelect = (o, idAttr) => {
    const sug = DB.suggestShipper(o), cur = o.status === 'FAILED' ? null : o.shipper;
    const list = D().shippers.filter(x => x.active).sort((a, b) => (b.areas.includes(o.province) - a.areas.includes(o.province)) || DB.shipperLoad(a.id) - DB.shipperLoad(b.id));
    if (!list.length) return '<span class="small" style="color:var(--acc)">Chưa có shipper hoạt động</span>';
    return `<select class="in" id="${idAttr}" aria-label="Chọn shipper">${list.map(x => `<option value="${x.id}" ${(cur ? cur === x.id : sug && sug.id === x.id) ? 'selected' : ''}>${esc(x.name)} · ${esc(x.areas.join(', '))} · ${DB.shipperLoad(x.id)} đơn${sug && sug.id === x.id ? ' (gợi ý)' : ''}</option>`).join('')}</select>`;
  };
  const flowButtons = (o, selId) => {
    const acts = FLOW.admin[o.status] || [], bt = (to, label, cls = 'sm') => `<button class="btn ${cls}" data-ost="${to}" data-oid="${o.id}" data-sel="${selId}">${label}</button>`;
    let h = '';
    if (acts.includes('CONFIRMED')) h += bt('CONFIRMED', 'Xác nhận đơn', 'sm acc');
    if (acts.includes('WAIT_PICKUP')) h += shipperSelect(o, selId) + bt('WAIT_PICKUP', o.status === 'CONFIRMED' ? 'Giao cho shipper' : o.status === 'FAILED' ? 'Giao lại' : 'Đổi shipper', o.status === 'WAIT_PICKUP' ? 'sm ghost' : 'sm acc');
    if (acts.includes('PICKED')) h += bt('PICKED', 'Shipper đã lấy hàng', 'sm acc');
    if (acts.includes('RETURNED')) h += bt('RETURNED', 'Hoàn về kho', 'sm ghost');
    if (acts.includes('CANCELLED')) h += bt('CANCELLED', 'Huỷ đơn', 'sm ghost');
    return h;
  };
  const orderModal = id => {
    const o = DB.order(id), sp = o.shipper && DB.shipperById(o.shipper);
    const atShipper = ['PICKED', 'RECEIVED', 'SHIPPING'].includes(o.status);
    const b = UI.modal(`<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap"><h2>Đơn #${o.id}</h2><span class="badge ${STATUS[o.status][1]}">${STATUS[o.status][0]}</span></div><div class="mut small" style="margin-bottom:14px">${fmtDate(o.created)} · ${o.type === 'POS' ? 'Tại quầy' : 'Online'}${o.user ? ' · tài khoản ' + esc(o.user) : ''}</div>
      <p class="small">${esc(o.name)} · ${esc(o.phone || '')}<br>${esc(o.address)}${o.province ? ', ' + esc(o.province) : ''}${o.note ? '<br><i>Ghi chú: ' + esc(o.note) + '</i>' : ''}</p>
      ${o.items.map(i => `<div class="oi"><img src="${img(i.img)}" alt=""><div><b>${esc(i.name)}</b><div class="mut small">${esc(DB.color(i.color).name)} / ${i.size} × ${i.qty}</div></div><span>${money(i.price * i.qty)}</span></div>`).join('')}
      <div class="sumrow"><span>Tạm tính</span><span>${money(o.subtotal)}</span></div>${o.discount ? `<div class="sumrow"><span>Giảm (${esc(o.voucher)})</span><span>−${money(o.discount)}</span></div>` : ''}<div class="sumrow"><span>Ship</span><span>${money(o.ship)}</span></div><div class="sumrow t"><span>Tổng</span><span>${money(o.total)}</span></div>
      ${o.type === 'ONLINE' ? `<div class="cardx" style="margin-top:16px;display:grid;gap:12px"><h3 style="margin:0">Giao hàng</h3>
        ${sp ? `<div class="small">${ic('truck').replace('<svg', '<svg style="width:16px;height:16px;vertical-align:-3px"')} <b>${esc(sp.name)}</b> · ${esc(sp.phone)} · ${esc(sp.vehicle)} ${esc(sp.plate)}</div>` : '<div class="small mut">Chưa phân công shipper</div>'}
        ${o.status === 'FAILED' ? `<div class="note" style="margin:0">${ic('info')}<span>Shipper báo thất bại: <b>${esc(o.failReason || '')}</b>. Chọn giao lại hoặc hoàn về kho.</span></div>` : ''}
        ${atShipper ? `<div class="note" style="margin:0">${ic('info')}<span>Đơn đang ở chỗ shipper. Các bước Đã nhận hàng → Đang giao → Đã giao / Giao thất bại do shipper cập nhật trên trang shipper.</span></div>` : ''}
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${flowButtons(o, 'moShip')}</div></div>` : ''}
      <div style="display:flex;gap:8px;align-items:end;margin-top:14px;flex-wrap:wrap"><label class="f" style="flex:1">Thanh toán<select class="in" id="moPaid"><option value="0">Chưa thanh toán</option><option value="1" ${o.paid ? 'selected' : ''}>Đã thanh toán</option></select></label><button class="btn sm ghost" id="moSave" style="min-height:48px">Lưu thanh toán</button></div>
      <details class="acc-list" style="margin-top:6px"><summary>Lịch sử trạng thái</summary>${timeline(o)}</details>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><a class="btn ghost sm" href="#order-${o.id}">Xem như khách</a></div>`, true);
    $('#moSave', b).onclick = async () => { if (await DB.act('PATCH', `/api/admin/orders/${o.id}/paid`, { paid: $('#moPaid', b).value === '1' }, 'Đã lưu thanh toán')) { rerender(); orderModal(id); } };
  };

  /* ----- phân công giao hàng ----- */
  const lastAt = o => (o.log && o.log.length ? o.log[o.log.length - 1].at : o.created);
  V.delivery = () => {
    const on = D().orders.filter(o => o.type === 'ONLINE');
    const g = sts => on.filter(o => sts.includes(o.status)).sort((a, b) => a.id - b.id);
    const pend = g(['PENDING']), conf = g(['CONFIRMED']), wait = g(['WAIT_PICKUP']), out = g(['PICKED', 'RECEIVED', 'SHIPPING']), fail = g(['FAILED']);
    const recent = on.filter(o => ['DONE', 'RETURNED'].includes(o.status) && o.shipper).sort((a, b) => lastAt(b).localeCompare(lastAt(a))).slice(0, 8);
    const spn = o => { const x = DB.shipperById(o.shipper); return x ? `<b>${esc(x.name)}</b><div class="mut small">${esc(x.phone)}</div>` : '—'; };
    const cust = o => `<b>#${o.id}</b> <a href="#" data-aord="${o.id}" class="small lnk" style="border:0">chi tiết</a><div class="small">${esc(o.name)} · ${esc(o.phone || '')}</div>`;
    const addr = o => `<div class="small"><b>${esc(o.province)}</b></div><div class="mut small">${esc(o.address)}</div>`;
    const amt = o => `<b>${money(o.total)}</b><div class="small" style="color:${o.pay === 'COD' && !o.paid ? 'var(--warn)' : 'var(--mut)'}">${o.pay === 'COD' && !o.paid ? 'Thu hộ COD' : 'Đã thanh toán'}</div>`;
    const sec = (title, n, cls, actions, head, rows) => `<div class="dsec"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h3>${title} <span class="badge ${cls}">${n}</span></h3><div style="display:flex;gap:8px">${actions || ''}</div></div>
      ${n ? `<div class="tw"><div class="scroll"><table class="t"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows}</table></div></div>` : '<p class="small mut">Không có đơn.</p>'}</div>`;
    return tb('Phân công giao hàng', `<a class="btn sm ghost" href="#shipper">${ic('truck')} Mở trang shipper</a>`) + `
    <div class="kpis"><div class="kpi"><span class="mut small">Cần phân công</span><b>${conf.length}</b><span class="d mut">${pend.length} đơn chờ xác nhận</span></div>
      <div class="kpi"><span class="mut small">Chờ shipper lấy</span><b>${wait.length}</b><span class="d mut">Shipper hoặc kho xác nhận khi bàn giao</span></div>
      <div class="kpi"><span class="mut small">Đang ở shipper</span><b>${out.length}</b><span class="d mut">Shipper cập nhật tiếp</span></div>
      <div class="kpi"><span class="mut small">Giao thất bại</span><b style="color:${fail.length ? 'var(--acc)' : 'inherit'}">${fail.length}</b><span class="d mut">Cần giao lại hoặc hoàn kho</span></div></div>
    ${sec('Chờ xác nhận', pend.length, 'warn', pend.length > 1 ? `<button class="btn sm ghost" data-dconfall>Xác nhận tất cả</button>` : '', ['Đơn', 'Địa chỉ', 'Tổng', 'Đặt lúc', ''],
      pend.map(o => `<tr><td>${cust(o)}</td><td>${addr(o)}</td><td>${amt(o)}</td><td class="small">${fmtDate(o.created)}</td><td style="white-space:nowrap">${flowButtons(o, '')}</td></tr>`).join(''))}
    ${sec('Đã xác nhận · cần phân công shipper', conf.length, '', conf.length ? `<button class="btn sm acc" data-dauto>Tự động phân công theo khu vực</button>` : '', ['Đơn', 'Địa chỉ', 'Tổng', 'Shipper', ''],
      conf.map(o => `<tr><td>${cust(o)}</td><td>${addr(o)}</td><td>${amt(o)}</td><td>${shipperSelect(o, 'as-' + o.id)}</td><td style="white-space:nowrap"><button class="btn sm acc" data-ost="WAIT_PICKUP" data-oid="${o.id}" data-sel="as-${o.id}">Giao</button> <button class="btn sm ghost" data-ost="CANCELLED" data-oid="${o.id}">Huỷ</button></td></tr>`).join(''))}
    ${sec('Chờ shipper đến lấy hàng', wait.length, 'warn', '', ['Đơn', 'Khu vực', 'Shipper', 'Phân công lúc', ''],
      wait.map(o => `<tr><td>${cust(o)}</td><td>${addr(o)}</td><td>${spn(o)}</td><td class="small">${fmtDate(lastAt(o))}</td><td style="white-space:nowrap"><button class="btn sm acc" data-ost="PICKED" data-oid="${o.id}">Shipper đã lấy hàng</button> <button class="btn sm ghost" data-aord="${o.id}">Đổi shipper</button></td></tr>`).join(''))}
    ${sec('Đang ở shipper', out.length, '', '', ['Đơn', 'Khu vực', 'Shipper', 'Trạng thái', 'Cập nhật'],
      out.map(o => `<tr><td>${cust(o)}</td><td>${addr(o)}</td><td>${spn(o)}</td><td><span class="badge ${STATUS[o.status][1]}">${STATUS[o.status][0]}</span></td><td class="small">${fmtDate(lastAt(o))}</td></tr>`).join(''))}
    ${sec('Giao thất bại · cần xử lý', fail.length, 'err', '', ['Đơn', 'Khu vực', 'Shipper', 'Lý do', 'Giao lại / hoàn kho'],
      fail.map(o => `<tr><td>${cust(o)}</td><td>${addr(o)}</td><td>${spn(o)}</td><td class="small" style="color:var(--acc)">${esc(o.failReason || '')}</td><td style="white-space:nowrap">${shipperSelect(o, 'rf-' + o.id)} <button class="btn sm acc" data-ost="WAIT_PICKUP" data-oid="${o.id}" data-sel="rf-${o.id}">Giao lại</button> <button class="btn sm ghost" data-ost="RETURNED" data-oid="${o.id}">Hoàn kho</button></td></tr>`).join(''))}
    ${sec('Kết quả gần đây từ shipper', recent.length, 'ok', '', ['Đơn', 'Khu vực', 'Shipper', 'Kết quả', 'Lúc'],
      recent.map(o => `<tr><td>${cust(o)}</td><td>${addr(o)}</td><td>${spn(o)}</td><td><span class="badge ${STATUS[o.status][1]}">${STATUS[o.status][0]}</span></td><td class="small">${fmtDate(lastAt(o))}</td></tr>`).join(''))}`;
  };

  /* ----- quản lý shipper ----- */
  const spStats = x => {
    const os = D().orders.filter(o => o.shipper === x.id);
    const ok = os.filter(o => o.status === 'DONE').length;
    const fails = os.reduce((s, o) => s + (o.log || []).filter(l => l.s === 'FAILED' && l.by === x.username).length, 0);
    return { os, ok, fails, rate: ok + fails ? Math.round(ok / (ok + fails) * 100) : null, load: DB.shipperLoad(x.id), cod: DB.codHolding(x.id) };
  };
  V.shippers = () => tb('Shipper', `<button class="btn sm acc" data-shedit="new">+ Thêm shipper</button>`) + `
    <div class="tw"><div class="scroll"><table class="t"><tr><th>Shipper</th><th>Khu vực</th><th>Phương tiện</th><th>Đang giữ</th><th>Đã giao</th><th>Thành công</th><th>COD đang giữ</th><th>Trạng thái</th><th></th></tr>
    ${D().shippers.map(x => { const k = spStats(x); return `<tr><td><a href="#" data-shview="${x.id}"><b>${esc(x.name)}</b></a><div class="mut small">@${esc(x.username)} · ${esc(x.phone)}</div></td><td class="small">${x.areas.map(esc).join(', ')}</td><td class="small">${esc(x.vehicle)}<br>${esc(x.plate)}</td>
      <td><b>${k.load}</b></td><td>${k.ok}</td><td>${k.rate === null ? '—' : `<b style="color:${k.rate < 85 ? 'var(--acc)' : 'var(--ok)'}">${k.rate}%</b>`}</td>
      <td>${k.cod ? `<b>${money(k.cod)}</b><br><button class="btn sm ghost" data-shcod="${x.id}" style="margin-top:4px">Xác nhận đã thu</button>` : '<span class="mut">0đ</span>'}</td>
      <td><button class="chip ${x.active ? 'on' : ''}" data-shtog="${x.id}">${x.active ? 'Hoạt động' : 'Tạm ngưng'}</button></td>
      <td style="white-space:nowrap"><button class="btn sm ghost" data-shview="${x.id}">Đơn</button> <button class="btn sm ghost" data-shedit="${x.id}">Sửa</button> <button class="btn sm ghost" data-shdel="${x.id}" aria-label="Xoá">✕</button></td></tr>`; }).join('')}</table></div></div>
    <p class="small mut">Shipper đăng nhập bằng tài khoản riêng để vào trang shipper. Đơn được gợi ý cho shipper cùng khu vực và đang giữ ít đơn nhất.</p>`;
  const shipperModal = id => {
    const x = id === 'new' ? { name: '', phone: '', areas: [], vehicle: 'Xe máy', plate: '', username: '', active: true } : DB.shipperById(id);
    const b = UI.modal(`<h2 style="margin-bottom:16px">${id === 'new' ? 'Thêm shipper' : 'Sửa shipper'}</h2><form id="shForm" style="display:grid;gap:12px">
      <div class="grid2"><label class="f">Họ tên<input class="in" name="name" required value="${esc(x.name)}"></label><label class="f">Số điện thoại<input class="in" name="phone" required pattern="0[0-9]{9}" title="10 số, bắt đầu bằng 0" value="${esc(x.phone)}"></label></div>
      <div class="grid2"><label class="f">Phương tiện<select class="in" name="vehicle">${['Xe máy', 'Xe tải nhỏ', 'Xe đạp điện'].map(v => `<option ${x.vehicle === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="f">Biển số<input class="in" name="plate" value="${esc(x.plate)}"></label></div>
      <div><div class="small" style="font-weight:500;margin-bottom:6px">Khu vực phụ trách</div><div class="sizes">${D().shipping.map(z => `<label class="chip"><input type="checkbox" name="area" value="${esc(z.province)}" ${x.areas.includes(z.province) ? 'checked' : ''}> ${esc(z.province)}</label>`).join('')}</div></div>
      ${id === 'new' ? `<div class="grid2"><label class="f">Tên đăng nhập<input class="in" name="username" required pattern="[a-zA-Z0-9_]{3,20}"></label><label class="f">Mật khẩu ban đầu<input class="in" name="pw" type="password" required minlength="6" autocomplete="new-password"></label></div>` : `<div class="small mut">Tài khoản đăng nhập: @${esc(x.username)}</div>`}
      <button class="btn acc">Lưu</button></form>`);
    $('#shForm', b).onsubmit = async e => {
      e.preventDefault(); e.stopPropagation(); const f = e.target;
      const v = { id: id === 'new' ? null : x.id, name: f.name.value.trim(), phone: f.phone.value.trim(), vehicle: f.vehicle.value, plate: f.plate.value.trim(), areas: $$('[name=area]:checked', f).map(i => i.value) };
      if (!v.areas.length) return UI.toast('Chọn ít nhất một khu vực');
      if (id === 'new') { v.username = f.username.value.trim(); v.password = f.pw.value; }
      if (await DB.act('POST', '/api/admin/shippers', v, 'Đã lưu shipper')) { UI.closeAll(); rerender(); }
    };
  };
  const shipperView = id => {
    const x = DB.shipperById(id), k = spStats(x);
    const cur = k.os.filter(o => ['WAIT_PICKUP', 'PICKED', 'RECEIVED', 'SHIPPING', 'FAILED'].includes(o.status)).sort((a, b) => b.id - a.id);
    const done = k.os.filter(o => ['DONE', 'RETURNED'].includes(o.status)).sort((a, b) => b.id - a.id).slice(0, 10);
    const row = o => `<tr><td><a href="#" data-aord="${o.id}"><b>#${o.id}</b></a></td><td class="small">${esc(o.province)}</td><td><span class="badge ${STATUS[o.status][1]}">${STATUS[o.status][0]}</span></td><td class="small">${fmtDate(lastAt(o))}</td></tr>`;
    UI.modal(`<h2>${esc(x.name)}</h2><div class="mut small" style="margin-bottom:14px">${esc(x.phone)} · ${esc(x.vehicle)} ${esc(x.plate)} · ${x.areas.map(esc).join(', ')}</div>
      <div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))"><div class="kpi"><span class="mut small">Đang giữ</span><b>${k.load}</b></div><div class="kpi"><span class="mut small">Đã giao</span><b>${k.ok}</b></div><div class="kpi"><span class="mut small">Thành công</span><b>${k.rate === null ? '—' : k.rate + '%'}</b></div><div class="kpi"><span class="mut small">COD giữ</span><b style="font-size:20px">${money(k.cod)}</b></div></div>
      <h3 style="margin:8px 0">Đơn đang xử lý</h3>${cur.length ? `<div class="scroll"><table class="t">${cur.map(row).join('')}</table></div>` : '<p class="small mut">Không có</p>'}
      <h3 style="margin:16px 0 8px">Gần đây</h3>${done.length ? `<div class="scroll"><table class="t">${done.map(row).join('')}</table></div>` : '<p class="small mut">Chưa có</p>'}
      <div style="display:flex;justify-content:flex-end;margin-top:14px"><a class="btn sm" href="#shipper" data-shas="${x.id}">Xem trang shipper của ${esc(x.name)}</a></div>`, true);
  };

  /* ----- products ----- */
  V.products = () => {
    let ps = D().products;
    if (st.cat) ps = ps.filter(p => p.cat === st.cat);
    if (st.q) { const q = st.q.toLowerCase(); ps = ps.filter(p => p.name.toLowerCase().includes(q)); }
    return tb('Sản phẩm', `<button class="btn sm acc" data-pedit="new">+ Thêm sản phẩm</button>`) +
      `<div class="af"><input class="in" id="aq" placeholder="Tìm tên sản phẩm" value="${esc(st.q)}" aria-label="Tìm"><select class="in" id="acat" aria-label="Danh mục"><option value="">Tất cả danh mục</option>${D().categories.map(c => `<option value="${c.id}" ${st.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      <div class="tw"><div class="scroll"><table class="t"><tr><th></th><th>Sản phẩm</th><th>Danh mục</th><th>Giá</th><th>Biến thể</th><th>Tồn kho</th><th>Đã bán</th><th>Hiển thị</th><th></th></tr>
      ${ps.map(p => { const s = DB.stockOf(p), im = (Object.values(p.images)[0] || [])[0]; return `<tr><td>${im ? `<img src="${img(im)}" alt="">` : ''}</td><td><b>${esc(p.name)}</b><div class="mut small">#${p.id} · ${esc(DB.brand(p.brand).name)}</div></td><td>${esc(DB.cat(p.cat).name)}</td><td>${money(DB.finalPrice(p))}${p.discount ? `<div class="small" style="color:var(--acc)">-${p.discount}%</div>` : ''}</td><td>${p.variants.length}</td><td><b style="color:${s < 10 ? 'var(--acc)' : 'inherit'}">${s}</b></td><td>${p.sold}</td>
        <td><button class="chip ${p.active ? 'on' : ''}" data-ptog="${p.id}">${p.active ? 'Đang bán' : 'Ẩn'}</button></td><td style="white-space:nowrap"><button class="btn sm ghost" data-pedit="${p.id}">Sửa</button> <button class="btn sm ghost" data-pdel="${p.id}" aria-label="Xoá">✕</button></td></tr>`; }).join('')}</table></div></div>`;
  };
  let ED = null;
  const productModal = id => {
    const p = id === 'new' ? { id: Math.max(0, ...D().products.map(x => x.id)) + 1, name: '', cat: D().categories[0].id, brand: D().brands[0].id, discount: 0, desc: '', material: '', sold: 0, active: true, tag: '', created: new Date().toLocaleDateString('sv'), images: {}, variants: [], isNew: true } : DB.product(id);
    ED = JSON.parse(JSON.stringify(p));
    const b = UI.modal(`<h2 style="margin-bottom:16px">${p.isNew ? 'Thêm sản phẩm' : 'Sửa: ' + esc(p.name)}</h2><form id="pForm" style="display:grid;gap:14px">
      <label class="f">Tên sản phẩm<input class="in" id="peName" required value="${esc(p.name)}"></label>
      <div class="grid2"><label class="f">Danh mục<select class="in" id="peCat">${D().categories.map(c => `<option value="${c.id}" ${p.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label><label class="f">Thương hiệu<select class="in" id="peBrand">${D().brands.map(c => `<option value="${c.id}" ${p.brand === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div>
      <div class="grid2"><label class="f">Giảm giá (%)<input class="in" id="peDisc" type="number" min="0" max="90" value="${p.discount}"></label><label class="f">Nhãn<select class="in" id="peTag">${['', 'Mới', 'Bán chạy', 'Sale'].map(t => `<option ${p.tag === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
      <label class="f">Mô tả<textarea class="in" id="peDesc">${esc(p.desc)}</textarea></label>
      <label class="f">Chất liệu<input class="in" id="peMat" value="${esc(p.material)}"></label>
      <div><b>Biến thể (màu / size / giá / tồn kho)</b><div class="scroll" style="margin-top:8px"><table class="t vt"><thead><tr><th>Màu</th><th>Size</th><th>Giá gốc</th><th>Tồn</th><th></th></tr></thead><tbody id="veRows"></tbody></table></div>
        <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn sm ghost" data-vadd>+ Thêm dòng</button></div>
        <details class="cardx" style="margin-top:10px;padding:14px"><summary style="cursor:pointer;font-weight:600">Tạo nhanh theo màu × size</summary><div class="sizes" style="margin-top:10px">${D().colors.map(c => `<label class="chip"><input type="checkbox" value="${c.id}" data-bc> ${esc(c.name)}</label>`).join('')}</div>
        <label class="f" style="margin-top:10px">Các size, cách nhau dấu phẩy<input class="in" id="bS" value="${DB.cat(p.cat).id.startsWith('quan') ? '29,30,31,32,33' : 'S,M,L,XL'}"></label><div class="grid2" style="margin-top:10px"><label class="f">Giá gốc<input class="in" id="bP" type="number" value="500000"></label><label class="f">Tồn kho mỗi biến thể<input class="in" id="bQ" type="number" value="10"></label></div><button type="button" class="btn sm" data-vbulk style="margin-top:10px">Tạo biến thể</button></details></div>
      <div><b>Ảnh theo màu</b><p class="small mut" style="margin:4px 0 8px">Ảnh đầu tiên là ảnh đại diện. Ảnh tải lên được nén còn 800px.</p><div id="imRows" style="display:grid;gap:12px"></div></div>
      <button class="btn acc">Lưu sản phẩm</button></form>`, true);
    drawVariants(); drawImgs();
  };
  const colorOpts = sel => D().colors.map(c => `<option value="${c.id}" ${sel === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  const drawVariants = () => {
    $('#veRows').innerHTML = ED.variants.map((v, i) => `<tr><td><select data-vi="${i}" data-k="color">${colorOpts(v.color)}</select></td><td><input data-vi="${i}" data-k="size" value="${esc(v.size)}" style="width:70px"></td><td><input data-vi="${i}" data-k="price" type="number" value="${v.price}" style="width:110px"></td><td><input data-vi="${i}" data-k="stock" type="number" value="${v.stock}" style="width:70px"></td><td><button type="button" class="ib" data-vdel="${i}" aria-label="Xoá dòng">✕</button></td></tr>`).join('') || '<tr><td colspan="5" class="mut small">Chưa có biến thể</td></tr>';
  };
  const drawImgs = () => {
    const cols = [...new Set(ED.variants.map(v => v.color))];
    Object.keys(ED.images).forEach(c => { if (!cols.includes(c)) delete ED.images[c]; });
    $('#imRows').innerHTML = cols.map(c => `<div><div class="small" style="margin-bottom:6px"><i class="sw" style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${DB.color(c).hex};vertical-align:-1px"></i> ${esc(DB.color(c).name)}</div><div class="imgs">${(ED.images[c] || []).map((m, i) => `<figure><img src="${img(m)}" alt=""><button type="button" data-imdel="${c}|${i}" aria-label="Xoá ảnh">✕</button></figure>`).join('')}<label class="up" title="Tải ảnh">+<input type="file" accept="image/*" multiple data-imup="${c}" hidden></label></div></div>`).join('') || '<p class="mut small">Thêm biến thể để tải ảnh theo màu.</p>';
  };
  const shrink = file => new Promise(res => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 800 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .8)); }; im.onerror = () => res(null); im.src = r.result; }; r.readAsDataURL(file); });
  const savePrd = async () => {
    if (!ED.variants.length) return UI.toast('Cần ít nhất một biến thể');
    const keys = ED.variants.map(v => v.color + '|' + v.size); if (new Set(keys).size !== keys.length) return UI.toast('Có biến thể trùng màu và size');
    const cols = [...new Set(ED.variants.map(v => v.color))];
    if (cols.some(c => !(ED.images[c] || []).length)) return UI.toast('Mỗi màu cần ít nhất một ảnh');
    const btn = $('#pForm button.acc'); if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu…'; }
    try {
      const images = {};
      for (const c of cols) {
        images[c] = [];
        for (const u of ED.images[c]) images[c].push(u.startsWith('data:') ? (await DB.call('POST', '/api/admin/upload', { dataUrl: u })).url : u);
      }
      const body = {
        id: ED.isNew ? null : ED.id, name: $('#peName').value.trim(), cat: $('#peCat').value, brand: $('#peBrand').value,
        discount: Math.max(0, Math.min(90, +$('#peDisc').value || 0)), tag: $('#peTag').value, desc: $('#peDesc').value.trim(), material: $('#peMat').value.trim(),
        active: ED.active !== false, images, variants: ED.variants.map(v => ({ id: v.id || null, color: v.color, size: String(v.size).trim(), price: +v.price || 0, stock: Math.max(0, +v.stock || 0) }))
      };
      await DB.call('POST', '/api/admin/products', body);
      await DB.reload();
      UI.closeAll(); UI.toast(ED.isNew ? 'Đã thêm sản phẩm' : 'Đã lưu sản phẩm'); rerender();
    } catch (err) {
      UI.toast(esc(err.message)); if (btn) { btn.disabled = false; btn.textContent = 'Lưu sản phẩm'; }
    }
  };


  /* ----- POS ----- */
  V.pos = () => {
    const q = st.posQ.toLowerCase();
    const ps = D().products.filter(p => p.active && (!q || p.name.toLowerCase().includes(q)));
    return tb('Bán tại quầy') + `<div class="pos"><div class="cardx"><input class="in" id="posQ" placeholder="Tìm sản phẩm…" value="${esc(st.posQ)}" style="margin-bottom:12px" aria-label="Tìm sản phẩm"><div class="posg">${ps.map(p => `<button data-pospick="${p.id}"><img src="${img(Object.values(p.images)[0][0])}" alt=""><div class="small" style="font-weight:600;line-height:1.3">${esc(p.name)}</div><div class="small">${money(DB.finalPrice(p))}</div></button>`).join('')}</div></div>
     <div class="cardx" style="align-self:start;position:sticky;top:20px"><h3>Hoá đơn</h3><div id="posCart"></div></div></div>`;
  };
  V.pos.after = () => posCart();
  const posCart = () => {
    const L = st.pos.map(x => { const f = DB.variant(x.vid); return { ...x, f, price: DB.finalPrice(f.p, f.v) }; });
    const sub = L.reduce((s, x) => s + x.price * x.qty, 0);
    $('#posCart').innerHTML = (L.length ? L.map((x, i) => `<div class="oi" style="grid-template-columns:44px minmax(0,1fr) auto"><img src="${img(x.f.p.images[x.f.v.color][0])}" style="width:44px;height:55px" alt=""><div><div class="small" style="font-weight:600">${esc(x.f.p.name)}</div><div class="mut small">${esc(DB.color(x.f.v.color).name)}/${x.f.v.size} · ${money(x.price)}</div><div class="qty" style="height:32px;margin-top:4px"><button data-posq="${i}" data-d="-1" style="width:30px;height:30px">−</button><span style="width:28px;text-align:center">${x.qty}</span><button data-posq="${i}" data-d="1" style="width:30px;height:30px">+</button></div></div><b class="small">${money(x.price * x.qty)}</b></div>`).join('') : '<p class="mut small">Chọn sản phẩm bên trái để thêm vào hoá đơn.</p>') +
      `<div class="grid2" style="margin-top:12px"><input class="in" id="posName" placeholder="Tên khách (tuỳ chọn)" aria-label="Tên khách"><input class="in" id="posPhone" placeholder="SĐT (tuỳ chọn)" aria-label="SĐT"></div>
      <label class="f" style="margin-top:10px">Khách đưa<input class="in" id="posCash" type="number" placeholder="0"></label><div class="small mut" id="posChange" style="margin-top:6px"></div>
      <div class="sumrow t"><span>Tổng</span><span>${money(sub)}</span></div><button class="btn acc block" data-posdone ${L.length ? '' : 'disabled'}>Thanh toán & in hoá đơn</button>`;
  };
  const posPick = pid => {
    const p = DB.product(pid);
    const b = UI.modal(`<h3 style="margin-bottom:14px">${esc(p.name)}</h3>${Object.keys(p.images).map(c => `<div style="margin-bottom:12px"><div class="small" style="margin-bottom:6px">${esc(DB.color(c).name)}</div><div class="sizes">${p.variants.filter(v => v.color === c).map(v => `<button class="sz" data-posv="${v.id}" ${v.stock ? '' : 'disabled'}>${v.size}<div style="font-size:11px;font-weight:400" class="mut">còn ${v.stock}</div></button>`).join('')}</div></div>`).join('')}`);
  };

  /* ----- generic CRUD ----- */
  const CRUD = {
    vouchers: { title: 'Voucher', api: 'vouchers', key: 'code', list: () => D().vouchers, fields: [['code', 'Mã', 'text'], ['desc', 'Mô tả', 'text'], ['type', 'Loại', ['percent', 'fixed']], ['value', 'Giá trị (% hoặc đ)', 'number'], ['min', 'Đơn tối thiểu', 'number'], ['max', 'Giảm tối đa (0 = không giới hạn)', 'number'], ['qty', 'Số lượt', 'number'], ['expires', 'Hạn dùng', 'date'], ['vip', 'Chỉ VIP', 'bool']],
      cols: v => [`<b>${esc(v.code)}</b><div class="mut small">${esc(v.desc)}</div>`, v.type === 'percent' ? v.value + '%' + (v.max ? ' (≤' + money(v.max) + ')' : '') : money(v.value), money(v.min), v.qty, new Date(v.expires).toLocaleDateString('vi-VN') + (new Date(v.expires + 'T23:59') < new Date() ? ' <span class="badge err">Hết hạn</span>' : ''), v.vip ? '<span class="badge acc">VIP</span>' : ''], heads: ['Mã', 'Giảm', 'Đơn tối thiểu', 'Còn', 'Hạn', ''] },
    ship: { title: 'Phí vận chuyển', api: 'shipping', key: 'id', list: () => D().shipping, fields: [['province', 'Tỉnh/thành', 'text'], ['fee', 'Phí (đ)', 'number'], ['freeFrom', 'Miễn phí từ (đ, 0 = không)', 'number']],
      cols: s => [`<b>${esc(s.province)}</b>`, money(s.fee), s.freeFrom ? money(s.freeFrom) : '—'], heads: ['Tỉnh/thành', 'Phí', 'Miễn phí từ'] },
    categories: { title: 'Danh mục', api: 'categories', key: 'id', list: () => D().categories, fields: [['id', 'Mã (không dấu, gạch nối)', 'text'], ['name', 'Tên', 'text'], ['group', 'Nhóm', ['nam', 'nu', 'unisex']]], cols: c => [`<b>${esc(c.name)}</b><div class="mut small">${esc(c.id)}</div>`, c.group, D().products.filter(p => p.cat === c.id).length], heads: ['Danh mục', 'Nhóm', 'Sản phẩm'], ref: 'cat' },
    brands: { title: 'Thương hiệu', api: 'brands', key: 'id', list: () => D().brands, fields: [['id', 'Mã', 'text'], ['name', 'Tên', 'text']], cols: c => [`<b>${esc(c.name)}</b>`, D().products.filter(p => p.brand === c.id).length], heads: ['Thương hiệu', 'Sản phẩm'], ref: 'brand' },
    colors: { title: 'Màu sắc', api: 'colors', key: 'id', list: () => D().colors, fields: [['id', 'Mã', 'text'], ['name', 'Tên', 'text'], ['hex', 'Mã màu', 'color']], cols: c => [`<i style="display:inline-block;width:18px;height:18px;border-radius:50%;background:${esc(c.hex)};vertical-align:-4px;border:1px solid var(--line)"></i> <b>${esc(c.name)}</b>`, esc(c.hex)], heads: ['Màu', 'Mã'], ref: 'color' }
  };
  const crudTable = k => { const c = CRUD[k]; return `<div class="tw"><div class="scroll"><table class="t"><tr>${c.heads.map(h => `<th>${h}</th>`).join('')}<th></th></tr>${c.list().map((r, i) => `<tr>${c.cols(r).map(x => `<td>${x}</td>`).join('')}<td style="white-space:nowrap;text-align:right"><button class="btn sm ghost" data-cedit="${k}|${i}">Sửa</button> <button class="btn sm ghost" data-cdel="${k}|${i}" aria-label="Xoá">✕</button></td></tr>`).join('')}</table></div></div>`; };
  const crudModal = (k, i) => {
    const c = CRUD[k], r = i === 'new' ? {} : c.list()[+i];
    const b = UI.modal(`<h2 style="margin-bottom:16px">${i === 'new' ? 'Thêm' : 'Sửa'} ${c.title.toLowerCase()}</h2><form id="cForm" style="display:grid;gap:12px">${c.fields.map(([f, n, t]) => Array.isArray(t) ? `<label class="f">${n}<select class="in" name="${f}">${t.map(o => `<option ${r[f] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>` : t === 'bool' ? `<label class="ck"><input type="checkbox" name="${f}" ${r[f] ? 'checked' : ''}>${n}</label>` : `<label class="f">${n}<input class="in" name="${f}" type="${t}" value="${esc(r[f] ?? (t === 'color' ? '#888888' : ''))}" ${f === c.key && i !== 'new' ? 'readonly' : ''} required></label>`).join('')}<button class="btn acc">Lưu</button></form>`);
    $('#cForm', b).onsubmit = async e => {
      e.preventDefault(); e.stopPropagation();
      const o = {}; c.fields.forEach(([f, , t]) => { const el = $(`[name=${f}]`, b); o[f] = t === 'bool' ? el.checked : t === 'number' ? +el.value : el.value.trim(); });
      if (k === 'vouchers') o.code = o.code.toUpperCase();
      const orig = i === 'new' ? null : String(r[c.key]);
      if (await DB.act('POST', '/api/admin/' + c.api, { orig, data: o }, 'Đã lưu')) { UI.closeAll(); rerender(); }
    };
  };
  V.vouchers = () => tb('Voucher', `<button class="btn sm acc" data-cedit="vouchers|new">+ Thêm voucher</button><button class="btn sm ghost" data-vipmail>Gửi thông báo VIP</button>`) + crudTable('vouchers');
  V.ship = () => tb('Phí vận chuyển', `<button class="btn sm acc" data-cedit="ship|new">+ Thêm khu vực</button>`) + `<p class="mut small" style="margin-top:-10px">“Tỉnh thành khác” được dùng cho mọi tỉnh không có trong danh sách.</p>` + crudTable('ship');
  V.catalog = () => tb('Danh mục, thương hiệu, màu') + ['categories', 'brands', 'colors'].map(k => `<div style="display:flex;justify-content:space-between;align-items:center;margin:24px 0 10px"><h3>${CRUD[k].title}</h3><button class="btn sm ghost" data-cedit="${k}|new">+ Thêm</button></div>${crudTable(k)}`).join('');

  /* ----- customers & roles ----- */
  V.customers = () => {
    let as = D().accounts.filter(a => !a.roles.includes('SHIPPER')); if (st.q) { const q = st.q.toLowerCase(); as = as.filter(a => (a.username + a.fullname + a.email + (a.phone || '')).toLowerCase().includes(q)); }
    return tb('Khách hàng & phân quyền') + `<div class="af"><input class="in" id="aq" placeholder="Tìm tên, email, SĐT" value="${esc(st.q)}" aria-label="Tìm"></div><div class="tw"><div class="scroll"><table class="t"><tr><th>Tài khoản</th><th>Liên hệ</th><th>Đơn</th><th>Chi tiêu</th><th>VIP</th><th>Quyền</th><th>Trạng thái</th></tr>
    ${as.map(a => { const os = D().orders.filter(o => o.user === a.username && o.status !== 'CANCELLED'); const self = a.username === DB.s.user; return `<tr><td><b>${esc(a.fullname)}</b><div class="mut small">@${esc(a.username)}</div></td><td class="small">${esc(a.email)}<br>${esc(a.phone || '')}</td><td>${os.length}</td><td>${money(os.reduce((s, o) => s + o.total, 0))}</td>
      <td><button class="chip ${a.vip ? 'on' : ''}" data-avip="${esc(a.username)}">${a.vip ? 'VIP' : 'Thường'}</button></td>
      <td><select class="in" style="min-height:38px;width:auto" data-arole="${esc(a.username)}" ${self ? 'disabled' : ''} aria-label="Quyền">${[['CUST', 'Khách hàng'], ['STAFF', 'Nhân viên'], ['ADMIN', 'Quản trị']].map(([r, n]) => `<option value="${r}" ${a.roles[0] === r ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
      <td>${self ? '<span class="badge">Bạn</span>' : `<button class="chip ${a.locked ? '' : 'on'}" data-alock="${esc(a.username)}">${a.locked ? 'Đã khoá' : 'Hoạt động'}</button>`}</td></tr>`; }).join('')}</table></div></div>
    <div class="cardx" style="margin-top:24px"><h3>Dữ liệu demo</h3><p class="small mut">Khôi phục toàn bộ sản phẩm, đơn hàng, tài khoản về dữ liệu mẫu ban đầu.</p><button class="btn sm ghost" data-areset>Khôi phục dữ liệu mẫu</button></div>`;
  };

  /* ----- events ----- */
  document.addEventListener('click', e => {
    if (!document.body.classList.contains('is-admin')) return;
    const t = e.target.closest('button,a,label'); if (!t) return; const d = t.dataset;
    if (d.admmenu !== undefined) return $('#admSide').classList.toggle('on');
    if (d.aord) { e.preventDefault(); return orderModal(d.aord); }
    if (d.ost) {
      const id = +d.oid, to = d.ost, fromModal = !!t.closest('#modal');
      const go = async () => {
        const sel = d.sel && document.getElementById(d.sel);
        if (to === 'WAIT_PICKUP' && !sel) return UI.toast('Chưa có shipper hoạt động');
        const err = await DB.setStatus(id, to, 'admin', to === 'WAIT_PICKUP' ? { shipper: +sel.value } : { note: to === 'RETURNED' ? 'Đã nhập lại kho' : to === 'CANCELLED' ? 'Cửa hàng huỷ đơn' : '' });
        if (err) return UI.toast(esc(err));
        UI.toast('#' + id + ': ' + STATUS[DB.order(id).status][0]); rerender(); if (fromModal) orderModal(id); else UI.closeAll();
      };
      if (to === 'CANCELLED' || to === 'RETURNED') return UI.ask(to === 'CANCELLED' ? 'Huỷ đơn #' + id + '? Hàng sẽ hoàn lại kho.' : 'Hoàn đơn #' + id + ' về kho và cộng lại tồn kho?', go, to === 'CANCELLED' ? 'Huỷ đơn' : 'Hoàn kho');
      return go();
    }
    if (d.dconfall !== undefined) { DB.act('POST', '/api/admin/delivery/confirm-all').then(r => { if (r) { UI.toast('Đã xác nhận ' + r.count + ' đơn'); rerender(); } }); return; }
    if (d.dauto !== undefined) { DB.act('POST', '/api/admin/delivery/auto').then(r => { if (r) { UI.toast(r.count ? 'Đã phân công ' + r.count + ' đơn' : 'Không có shipper phù hợp'); rerender(); } }); return; }
    if (d.shedit) return shipperModal(d.shedit);
    if (d.shview) { e.preventDefault(); return shipperView(d.shview); }
    if (d.shas) { SHIPPER.as(+d.shas); return; }
    if (d.shtog) {
      const x = DB.shipperById(d.shtog);
      if (x.active && DB.shipperLoad(x.id)) return UI.toast('Shipper đang giữ ' + DB.shipperLoad(x.id) + ' đơn, hãy chuyển đơn trước khi tạm ngưng');
      DB.act('PATCH', `/api/admin/shippers/${x.id}/toggle`).then(r => r && rerender()); return;
    }
    if (d.shdel) {
      const x = DB.shipperById(d.shdel);
      if (D().orders.some(o => o.shipper === x.id)) return UI.toast('Shipper đã có lịch sử đơn, chỉ có thể tạm ngưng');
      return UI.ask('Xoá shipper ' + x.name + '?', async () => { if (await DB.act('DELETE', `/api/admin/shippers/${x.id}`, undefined, 'Đã xoá shipper')) rerender(); }, 'Xoá');
    }
    if (d.shcod) {
      const x = DB.shipperById(d.shcod), amt = DB.codHolding(x.id);
      return UI.ask(`Xác nhận đã nhận ${money(amt)} tiền COD từ ${esc(x.name)}?`, async () => { const r = await DB.act('POST', `/api/admin/shippers/${x.id}/cod-settle`); if (r) { UI.toast('Đã đối soát ' + money(r.amount)); rerender(); } }, 'Đã thu');
    }
    if (d.pedit) return productModal(d.pedit);
    if (d.ptog) { DB.act('PATCH', `/api/admin/products/${d.ptog}/toggle`).then(r => r && rerender()); return; }
    if (d.pdel) return UI.ask('Xoá sản phẩm này? Đơn hàng cũ vẫn giữ thông tin.', async () => { if (await DB.act('DELETE', `/api/admin/products/${d.pdel}`, undefined, 'Đã xoá')) rerender(); }, 'Xoá');
    if (d.vadd !== undefined) { const last = ED.variants[ED.variants.length - 1]; ED.variants.push({ id: 0, color: last ? last.color : D().colors[0].id, size: '', price: last ? last.price : 0, stock: 10 }); drawVariants(); drawImgs(); return; }
    if (d.vbulk !== undefined) {
      const box = t.closest('details');
      const cs = $$('[data-bc]:checked', box).map(x => x.value), ss = $('#bS', box).value.split(',').map(x => x.trim()).filter(Boolean);
      if (!cs.length || !ss.length) return UI.toast('Chọn ít nhất một màu và một size');
      let n = 0; cs.forEach(c => ss.forEach(sz => { if (!ED.variants.some(v => v.color === c && v.size === sz)) { ED.variants.push({ id: 0, color: c, size: sz, price: +$('#bP', box).value || 0, stock: +$('#bQ', box).value || 0 }); n++; } }));
      box.open = false; drawVariants(); drawImgs(); return UI.toast('Đã thêm ' + n + ' biến thể');
    }
    if (d.vdel) { ED.variants.splice(+d.vdel, 1); drawVariants(); drawImgs(); return; }
    if (d.imdel) { const [c, i] = d.imdel.split('|'); ED.images[c].splice(+i, 1); drawImgs(); return; }
    if (d.pospick) return posPick(d.pospick);
    if (d.posv) { const it = st.pos.find(x => x.vid === +d.posv), f = DB.variant(d.posv); if (it) it.qty = Math.min(f.v.stock, it.qty + 1); else st.pos.push({ vid: +d.posv, qty: 1 }); UI.closeAll(); return posCart(); }
    if (d.posq) { const it = st.pos[+d.posq], f = DB.variant(it.vid); it.qty += +d.d; if (it.qty <= 0) st.pos.splice(+d.posq, 1); else it.qty = Math.min(f.v.stock, it.qty); return posCart(); }
    if (d.posdone !== undefined) {
      const body = { items: st.pos.map(x => ({ vid: x.vid, qty: x.qty })), name: $('#posName').value.trim(), phone: $('#posPhone').value.trim() };
      DB.act('POST', '/api/admin/pos', body).then(r => { if (r) { st.pos = []; UI.toast('Đã tạo hoá đơn #' + r.id); rerender(); orderModal(r.id); } }); return;
    }
    if (d.cedit) { const [k, i] = d.cedit.split('|'); return crudModal(k, i); }
    if (d.cdel) {
      const [k, i] = d.cdel.split('|'), c = CRUD[k], r = c.list()[+i];
      if (c.ref && D().products.some(p => k === 'colors' ? p.variants.some(v => v.color === r.id) : p[c.ref] === r.id)) return UI.toast('Không thể xoá: đang có sản phẩm sử dụng');
      return UI.ask('Xoá mục này?', async () => { if (await DB.act('DELETE', `/api/admin/${c.api}/${encodeURIComponent(r[c.key])}`, undefined, 'Đã xoá')) rerender(); }, 'Xoá');
    }
    if (d.vipmail !== undefined) { const n = D().accounts.filter(a => a.vip).length; return UI.toast(`Có ${n} thành viên VIP. Gửi email cần cấu hình spring.mail (chưa có trong bản này).`); }
    if (d.avip) { const a = D().accounts.find(x => x.username === d.avip); DB.act('PATCH', '/api/admin/accounts/' + encodeURIComponent(a.username), { vip: !a.vip }).then(r => r && rerender()); return; }
    if (d.alock) { const a = D().accounts.find(x => x.username === d.alock); DB.act('PATCH', '/api/admin/accounts/' + encodeURIComponent(a.username), { locked: !a.locked }).then(r => r && rerender()); return; }
    if (d.areset !== undefined) return UI.ask('Khôi phục dữ liệu mẫu? Mọi thay đổi sẽ mất.', async () => { DB.s.cart = []; DB.saveS(); if (await DB.act('POST', '/api/admin/reset', undefined, 'Đã khôi phục dữ liệu mẫu')) rerender(); }, 'Khôi phục');
  });
  document.addEventListener('input', e => {
    if (!document.body.classList.contains('is-admin')) return;
    const t = e.target;
    if (t.id === 'aq') { st.q = t.value; clearTimeout(t._t); t._t = setTimeout(() => { rerender(); const n = $('#aq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); }
    if (t.id === 'posQ') { st.posQ = t.value; clearTimeout(t._t); t._t = setTimeout(() => { rerender(); const n = $('#posQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200); }
    if (t.id === 'posCash') { const tot = st.pos.reduce((s, x) => { const f = DB.variant(x.vid); return s + DB.finalPrice(f.p, f.v) * x.qty; }, 0); const c = +t.value - tot; $('#posChange').textContent = t.value ? (c >= 0 ? 'Tiền thừa trả khách: ' + money(c) : 'Còn thiếu ' + money(-c)) : ''; }
    if (t.dataset.vi !== undefined) { const v = ED.variants[+t.dataset.vi]; v[t.dataset.k] = t.dataset.k === 'price' || t.dataset.k === 'stock' ? +t.value : t.value; }
  });
  document.addEventListener('change', async e => {
    if (!document.body.classList.contains('is-admin')) return;
    const t = e.target;
    if (t.id === 'ast') { st.status = t.value; rerender(); }
    if (t.id === 'aty') { st.type = t.value; rerender(); }
    if (t.id === 'acat') { st.cat = t.value; rerender(); }
    if (t.dataset.vi !== undefined && t.dataset.k === 'color') { ED.variants[+t.dataset.vi].color = t.value; drawImgs(); }
    if (t.dataset.arole) { if (await DB.act('PATCH', '/api/admin/accounts/' + encodeURIComponent(t.dataset.arole), { role: t.value }, 'Đã cập nhật quyền')) rerender(); else rerender(); }
    if (t.dataset.imup) { const c = t.dataset.imup; for (const f of t.files) { const u = await shrink(f); if (u) (ED.images[c] = ED.images[c] || []).push(u); } drawImgs(); }
  });
  document.addEventListener('submit', e => { if (e.target.id === 'pForm') { e.preventDefault(); e.stopImmediatePropagation(); savePrd(); } }, true);
  return { render };
})();
