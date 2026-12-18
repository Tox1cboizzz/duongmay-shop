/* Trang shipper: nhận đơn được phân công, cập nhật Đã nhận hàng → Đang giao → Đã giao / Giao thất bại.
   Kết quả ghi vào đơn hàng nên trang admin thấy ngay. */
window.SHIPPER = (() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const D = () => DB.d;
  let tab = 'pickup', viewAs = null, lastSp = null;
  const TABS = [['pickup', 'Chờ lấy hàng', ['WAIT_PICKUP', 'PICKED']], ['ship', 'Đang giao', ['RECEIVED', 'SHIPPING']], ['done', 'Đã xong', ['DONE', 'FAILED', 'RETURNED']], ['cod', 'Đối soát COD'], ['me', 'Hồ sơ']];

  const current = () => {
    const mine = DB.myShipper(); if (mine) return mine;
    if (DB.isAdmin()) { const list = D().shippers; return DB.shipperById(viewAs) || list[0]; }
    return null;
  };
  const isToday = iso => new Date(iso).toDateString() === new Date().toDateString();
  const lastAt = (o, s) => { const l = (o.log || []).filter(x => x.s === s).pop(); return l ? l.at : o.created; };
  const cod = o => o.pay === 'COD' && !o.paid;

  const card = o => {
    const tel = esc(o.phone || '');
    const map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.address + ', ' + o.province);
    const act = {
      WAIT_PICKUP: `<div class="note" style="margin:0">${ic('store')}<span>Đến kho cửa hàng lấy hàng, bấm xác nhận khi đã cầm hàng trên tay.</span></div><button class="btn acc block" data-sx="PICKED" data-id="${o.id}">${ic('check')} Xác nhận đã lấy hàng</button>`,
      PICKED: `<button class="btn acc block" data-sx="RECEIVED" data-id="${o.id}">${ic('check')} Xác nhận đã nhận hàng</button>`,
      RECEIVED: `<button class="btn block" data-sx="SHIPPING" data-id="${o.id}">${ic('truck')} Bắt đầu giao</button>`,
      SHIPPING: `<div class="grid2"><button class="btn ghost" data-sfail="${o.id}">Giao thất bại</button><button class="btn acc" data-sdone="${o.id}">${ic('check')} Đã giao</button></div>`
    }[o.status] || '';
    return `<article class="sc"><div class="sch"><div><b>#${o.id}</b> <span class="mut small">· ${fmtDate(o.created)}</span></div><span class="badge ${STATUS[o.status][1]}">${STATUS[o.status][0]}</span></div>
      <div class="scb"><div><b>${esc(o.name)}</b> · <a href="tel:${tel}" class="lnk" style="border:0">${tel}</a></div>
      <div class="small">${esc(o.address)}, ${esc(o.province)} · <a href="${map}" target="_blank" rel="noopener" class="lnk small" style="border:0">Xem bản đồ</a></div>
      ${o.note ? `<div class="small" style="color:var(--warn)">Ghi chú: ${esc(o.note)}</div>` : ''}
      <div class="small mut">${o.items.map(i => `${esc(i.name)} (${esc(DB.color(i.color).name)}/${i.size}) ×${i.qty}`).join(' · ')}</div>
      <div class="cod ${cod(o) ? 'y' : ''}">${cod(o) ? `Thu hộ COD <b>${money(o.total)}</b>` : o.status === 'DONE' && o.pay === 'COD' ? `Đã thu <b>${money(o.total)}</b>${o.codSettled ? ' · đã nộp' : ' · chưa nộp'}` : 'Đã thanh toán · không thu tiền'}</div>
      ${o.status === 'FAILED' || o.status === 'RETURNED' ? `<div class="small" style="color:var(--acc)">Lý do: ${esc(o.failReason || '')}</div>` : ''}
      ${act}
      <details><summary class="small mut" style="cursor:pointer">Lịch sử</summary>${timeline(o)}</details></div></article>`;
  };

  const render = () => {
    const sp = current();
    document.body.classList.add('is-shipper'); document.body.classList.remove('is-admin');
    if (sp && sp.id !== lastSp) { tab = 'pickup'; lastSp = sp.id; }
    if (!sp) { $('#app').innerHTML = `<div class="page wrap"><div class="empty"><p>Chưa có shipper nào.</p></div></div>`; return; }
    const mine = D().orders.filter(o => o.shipper === sp.id).sort((a, b) => b.id - a.id);
    const by = st => mine.filter(o => st.includes(o.status));
    const holding = DB.codHolding(sp.id);
    const doneToday = mine.filter(o => o.status === 'DONE' && isToday(lastAt(o, 'DONE'))).length;
    let body = '';
    const t = TABS.find(x => x[0] === tab);
    if (t[2]) {
      let list = by(t[2]); if (tab === 'done') list = list.slice(0, 30);
      body = list.length ? list.map(card).join('') : `<div class="empty">${ic('box')}<p>Không có đơn nào</p></div>`;
    } else if (tab === 'cod') {
      const l = mine.filter(o => o.status === 'DONE' && o.pay === 'COD' && !o.codSettled);
      body = `<div class="cardx" style="margin-bottom:12px"><div class="mut small">Tiền COD đang giữ</div><b style="font-size:30px">${money(holding)}</b><p class="small mut" style="margin:6px 0 0">Nộp tiền về cửa hàng cuối ngày. Quản trị viên xác nhận đã thu thì đơn sẽ rời khỏi danh sách này.</p></div>` +
        (l.length ? `<div class="tw"><table class="t"><tr><th>Đơn</th><th>Giao lúc</th><th style="text-align:right">Số tiền</th></tr>${l.map(o => `<tr><td><b>#${o.id}</b><div class="small mut">${esc(o.name)}</div></td><td class="small">${fmtDate(lastAt(o, 'DONE'))}</td><td style="text-align:right"><b>${money(o.total)}</b></td></tr>`).join('')}</table></div>` : `<p class="mut">Không có khoản nào cần nộp.</p>`);
    } else {
      const ok = mine.filter(o => o.status === 'DONE').length, fails = mine.reduce((s, o) => s + (o.log || []).filter(l => l.s === 'FAILED').length, 0);
      body = `<div class="kp3"><div class="cardx"><span class="mut small">Đã giao</span><b>${ok}</b></div><div class="cardx"><span class="mut small">Lần thất bại</span><b>${fails}</b></div><div class="cardx"><span class="mut small">Tỉ lệ thành công</span><b>${ok + fails ? Math.round(ok / (ok + fails) * 100) : 100}%</b></div></div>
      <form id="spForm" class="cardx" style="display:grid;gap:12px;margin-top:12px"><h3>Thông tin của tôi</h3>
        <label class="f">Họ tên<input class="in" value="${esc(sp.name)}" disabled></label>
        <div class="grid2"><label class="f">Số điện thoại<input class="in" id="spPhone" value="${esc(sp.phone)}" required pattern="0[0-9]{9}"></label><label class="f">Biển số xe<input class="in" id="spPlate" value="${esc(sp.plate)}"></label></div>
        <label class="f">Phương tiện<select class="in" id="spVeh">${['Xe máy', 'Xe tải nhỏ', 'Xe đạp điện'].map(v => `<option ${sp.vehicle === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <div class="small mut">Khu vực phụ trách: ${sp.areas.map(esc).join(', ')} (do quản trị viên phân)</div>
        <button class="btn">Lưu</button></form>`;
    }
    $('#app').innerHTML = `<div class="spw">
      <div class="sptop"><span class="logo" style="font-size:21px">đường may<i>.</i></span><span class="badge">Shipper</span><span style="flex:1"></span>
        ${DB.isAdmin() && !DB.myShipper() ? `<select class="in" id="spAs" style="min-height:38px;width:auto" aria-label="Xem với tư cách">${D().shippers.map(s => `<option value="${s.id}" ${s.id === sp.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><a class="btn sm ghost" href="#admin-delivery">Về admin</a>` : `<button class="btn sm ghost" data-logout>Đăng xuất</button>`}</div>
      <div class="sphero"><div><div class="mut small">Xin chào</div><h2>${esc(sp.name)}</h2><div class="small mut">${esc(sp.vehicle)} · ${esc(sp.plate)} · ${sp.areas.map(esc).join(', ')}</div>${sp.active ? '' : '<span class="badge err">Đang tạm ngưng</span>'}</div></div>
      <div class="kp4"><div><b>${by(['WAIT_PICKUP', 'PICKED']).length}</b><span>Chờ lấy</span></div><div><b>${by(['RECEIVED', 'SHIPPING']).length}</b><span>Đang giao</span></div><div><b>${doneToday}</b><span>Giao hôm nay</span></div><div><b>${money(holding)}</b><span>COD đang giữ</span></div></div>
      <div class="tabs sptabs">${TABS.map(([k, n, st]) => `<button class="chip ${tab === k ? 'on' : ''}" data-stab="${k}">${n}${st && k !== 'done' ? ' ' + by(st).length : ''}</button>`).join('')}</div>
      <div id="spBody">${body}</div></div>`;
    document.title = 'Shipper · Đường May';
    window.scrollTo(0, 0);
  };

  const doneModal = id => {
    const o = DB.order(id);
    const b = UI.modal(`<h2 style="margin-bottom:8px">Xác nhận giao thành công #${o.id}</h2><p class="mut small">${esc(o.name)} · ${esc(o.address)}</p>
      ${cod(o) ? `<label class="ck" style="margin:14px 0"><input type="checkbox" id="sdCash"> Đã thu đủ <b>${money(o.total)}</b> tiền mặt</label>` : '<p>Đơn đã thanh toán trước, không thu tiền.</p>'}
      <label class="f">Ghi chú (tuỳ chọn)<input class="in" id="sdNote" placeholder="Ví dụ: giao cho lễ tân"></label>
      <button class="btn acc block" id="sdGo" style="margin-top:14px">Xác nhận đã giao</button>`);
    $('#sdGo', b).onclick = async () => {
      if (cod(o) && !$('#sdCash', b).checked) return UI.toast('Vui lòng xác nhận đã thu tiền COD');
      const err = await DB.setStatus(id, 'DONE', 'shipper', { note: $('#sdNote', b).value.trim() || 'Giao thành công' });
      if (err) return UI.toast(esc(err)); UI.closeAll(); UI.toast('Đã cập nhật: giao thành công'); render();
    };
  };
  const failModal = id => {
    const o = DB.order(id);
    const b = UI.modal(`<h2 style="margin-bottom:12px">Báo giao thất bại #${o.id}</h2>
      <div class="pm">${FAIL_REASONS.map((r, i) => `<label><input type="radio" name="fr" value="${esc(r)}" ${i ? '' : 'checked'}><span>${esc(r)}</span></label>`).join('')}</div>
      <label class="f" style="margin-top:12px">Mô tả thêm<input class="in" id="sfNote" placeholder="Ví dụ: gọi 3 lần không nghe máy"></label>
      <button class="btn acc block" id="sfGo" style="margin-top:14px">Gửi kết quả về cửa hàng</button>`);
    $('#sfGo', b).onclick = async () => {
      const r = $('input[name=fr]:checked', b).value, n = $('#sfNote', b).value.trim();
      if (r === 'Lý do khác' && !n) return UI.toast('Vui lòng mô tả lý do');
      const err = await DB.setStatus(id, 'FAILED', 'shipper', { note: n ? r + ' – ' + n : r });
      if (err) return UI.toast(esc(err)); UI.closeAll(); UI.toast('Đã báo giao thất bại. Cửa hàng sẽ xử lý tiếp.'); render();
    };
  };

  document.addEventListener('click', async e => {
    if (!document.body.classList.contains('is-shipper')) return;
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
    if (d.stab) { tab = d.stab; return render(); }
    if (d.sx) { t.disabled = true; const err = await DB.setStatus(d.id, d.sx, 'shipper'); if (err) { t.disabled = false; return UI.toast(esc(err)); } UI.toast(STATUS[d.sx][0]); return render(); }
    if (d.sdone) return doneModal(d.sdone);
    if (d.sfail) return failModal(d.sfail);
  });
  document.addEventListener('change', e => { if (e.target.id === 'spAs') { viewAs = +e.target.value; render(); } });
  document.addEventListener('submit', async e => {
    if (e.target.id !== 'spForm') return; e.preventDefault(); e.stopImmediatePropagation();
    if (await DB.act('PUT', '/api/shipper/me', { phone: $('#spPhone').value.trim(), plate: $('#spPlate').value.trim(), vehicle: $('#spVeh').value }, 'Đã lưu thông tin')) render();
  }, true);
  return { render: () => { tab = 'pickup'; render(); }, as: id => { viewAs = id; } };
})();
