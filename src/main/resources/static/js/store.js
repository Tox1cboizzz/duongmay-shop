/* Lớp dữ liệu: đọc/ghi qua REST API của Spring Boot.
   - GET /api/bootstrap trả về toàn bộ dữ liệu trang cần (đã lọc theo người đăng nhập).
   - Mọi thao tác ghi gọi API rồi tải lại dữ liệu bằng DB.reload().
   - Giỏ hàng và danh sách yêu thích lưu ở trình duyệt (localStorage). */
window.DB = (() => {
  const SKEY = 'duongmay_session_v2';
  let mem = { colors: [], categories: [], brands: [], products: [], vouchers: [], shipping: [], accounts: [], shippers: [], orders: [], reviews: [], me: null, config: {} };
  let session = { user: null, cart: [], wish: [], voucher: '' };
  let kept = []; // đơn của khách vãng lai vừa đặt (server không trả lại trong bootstrap)
  try { const s = localStorage.getItem(SKEY); if (s) session = Object.assign(session, JSON.parse(s)); } catch (e) { }
  const saveS = () => { try { localStorage.setItem(SKEY, JSON.stringify({ cart: session.cart, wish: session.wish, voucher: session.voucher })); } catch (e) { } };

  /* ---------- gọi API (kèm token chống CSRF) ---------- */
  const xsrf = () => { const m = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/); return m ? decodeURIComponent(m[1]) : null; };
  async function call(method, url, body) {
    const headers = { 'Accept': 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const t = xsrf(); if (t && method !== 'GET') headers['X-XSRF-TOKEN'] = t;
    const r = await fetch(url, { method, headers, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) });
    let j = null; try { j = await r.json(); } catch (e) { }
    if (!r.ok) throw new Error((j && j.error) || ('Lỗi ' + r.status));
    return j || {};
  }

  async function reload() {
    const d = await call('GET', '/api/bootstrap');
    kept = kept.filter(k => !d.orders.some(o => o.id === k.id));
    d.orders = d.orders.concat(kept);
    mem = d;
    session.user = d.me ? d.me.username : null;
    // bỏ khỏi giỏ những biến thể không còn
    session.cart = session.cart.filter(c => api.variant(c.vid));
  }

  const api = {
    get d() { return mem },
    get s() { return session },
    call, reload, saveS,
    save() { }, // giữ để tương thích, dữ liệu đã lưu ở server
    init: () => reload(),
    /** Gọi API ghi dữ liệu → tải lại → thông báo. Trả về kết quả hoặc null nếu lỗi. */
    async act(method, url, body, okMsg) {
      try {
        const r = await call(method, url, body);
        await reload();
        if (okMsg) UI.toast(okMsg);
        return r;
      } catch (e) { UI.toast(esc(e.message)); return null; }
    },
    keepOrder(o) { kept = kept.filter(k => k.id !== o.id).concat(o); mem.orders = mem.orders.filter(x => x.id !== o.id).concat(o); },
    // ----- sản phẩm
    product: id => mem.products.find(p => p.id === +id),
    variant: vid => { for (const p of mem.products) { const v = p.variants.find(x => x.id === +vid); if (v) return { p, v }; } return null; },
    finalPrice: (p, v) => Math.round((v ? v.price : Math.min(...p.variants.map(x => x.price))) * (100 - (p.discount || 0)) / 100),
    basePrice: p => Math.min(...p.variants.map(x => x.price)),
    stockOf: p => p.variants.reduce((s, v) => s + v.stock, 0),
    color: id => mem.colors.find(c => c.id === id) || { id, name: id, hex: '#ccc' },
    cat: id => mem.categories.find(c => c.id === id) || { id, name: id },
    brand: id => mem.brands.find(c => c.id === id) || { id, name: id },
    rating(pid) {
      const r = mem.reviews.filter(x => x.pid === +pid);
      return { n: r.length, avg: r.length ? r.reduce((s, x) => s + x.star, 0) / r.length : 0, list: r };
    },
    // ----- tài khoản
    me: () => mem.me,
    isAdmin() { const m = mem.me; return !!m && (m.roles.includes('ADMIN') || m.roles.includes('STAFF')); },
    /** portal = 'shipper' khi đăng nhập ở trang shipper (server từ chối tài khoản không phải shipper) */
    async login(u, p, portal) {
      try { await call('POST', '/api/auth/login', { username: u.trim(), password: p, portal: portal || null }); await reload(); return null; }
      catch (e) { return e.message; }
    },
    async logout() { try { await call('POST', '/api/auth/logout'); } catch (e) { } await reload(); },
    async signup(o) {
      try { await call('POST', '/api/auth/signup', o); await reload(); return null; }
      catch (e) { return e.message; }
    },
    // ----- giỏ hàng (trình duyệt)
    cartAdd(vid, qty) {
      const f = api.variant(vid); if (!f) return false;
      const it = session.cart.find(x => x.vid === +vid);
      const cur = it ? it.qty : 0, n = Math.min(f.v.stock, cur + qty);
      if (n <= cur) return false;
      if (it) it.qty = n; else session.cart.push({ vid: +vid, qty: n });
      saveS(); return true;
    },
    cartSet(vid, qty) {
      const it = session.cart.find(x => x.vid === +vid); const f = api.variant(vid); if (!it || !f) return;
      it.qty = Math.max(1, Math.min(f.v.stock, qty)); saveS();
    },
    cartRemove(vid) { session.cart = session.cart.filter(x => x.vid !== +vid); saveS(); },
    cartClear() { session.cart = []; session.voucher = ''; saveS(); },
    cartLines() {
      return session.cart.map(c => {
        const f = api.variant(c.vid); if (!f) return null;
        const price = api.finalPrice(f.p, f.v);
        return { ...c, p: f.p, v: f.v, price, line: price * c.qty, img: (f.p.images[f.v.color] || [])[0] };
      }).filter(Boolean);
    },
    cartCount: () => session.cart.reduce((s, x) => s + x.qty, 0),
    // ----- voucher & phí ship: tính để hiển thị, server luôn tính lại khi đặt hàng
    checkVoucher(code, subtotal) {
      code = (code || '').trim().toUpperCase(); if (!code) return { ok: false, msg: '' };
      const v = mem.vouchers.find(x => x.code === code);
      if (!v) return { ok: false, msg: 'Mã không tồn tại' };
      if (v.qty <= 0) return { ok: false, msg: 'Mã đã hết lượt dùng' };
      if (new Date(v.expires + 'T23:59:59') < new Date()) return { ok: false, msg: 'Mã đã hết hạn' };
      const me = api.me();
      if (v.vip && !(me && me.vip)) return { ok: false, msg: 'Mã chỉ dành cho thành viên VIP' };
      if (subtotal < v.min) return { ok: false, msg: 'Đơn tối thiểu ' + money(v.min) };
      let d = v.type === 'percent' ? Math.round(subtotal * v.value / 100) : v.value;
      if (v.max) d = Math.min(d, v.max);
      return { ok: true, v, discount: Math.min(d, subtotal), msg: 'Đã áp dụng ' + v.code };
    },
    shipFee(province, subtotal) {
      const s = mem.shipping.find(x => x.province === province) || mem.shipping.find(x => x.province === 'Tỉnh thành khác') || { fee: 30000, freeFrom: 0 };
      return { fee: subtotal >= s.freeFrom && s.freeFrom > 0 ? 0 : s.fee, rule: s };
    },
    // ----- đơn hàng
    async placeOrder(o) {
      try {
        const r = await call('POST', '/api/orders', o);
        await reload();
        if (!mem.orders.some(x => x.id === r.order.id)) api.keepOrder(r.order);
        return { order: r.order };
      } catch (e) { return { err: e.message }; }
    },
    order: id => mem.orders.find(x => x.id === +id),
    /** who: customer | admin | shipper. Trả về null nếu thành công, chuỗi lỗi nếu thất bại. */
    async setStatus(id, to, who, extra = {}) {
      const url = who === 'admin' ? `/api/admin/orders/${id}/status` : who === 'shipper' ? `/api/shipper/orders/${id}/status` : `/api/orders/${id}/cancel`;
      try { await call('POST', url, { to, shipper: extra.shipper, note: extra.note }); await reload(); return null; }
      catch (e) { return e.message; }
    },
    async cancelOrder(id) { return !(await api.setStatus(id, 'CANCELLED', 'customer')); },
    // ----- shipper
    shipperById: id => (mem.shippers || []).find(s => s.id === +id),
    myShipper() { const m = api.me(); return m && m.roles.includes('SHIPPER') ? mem.shippers.find(s => s.username === m.username) : null; },
    isShipper() { return !!api.myShipper(); },
    shipperLoad: id => mem.orders.filter(o => o.shipper === +id && ['WAIT_PICKUP', 'PICKED', 'RECEIVED', 'SHIPPING'].includes(o.status)).length,
    codHolding: id => mem.orders.filter(o => o.shipper === +id && o.status === 'DONE' && o.pay === 'COD' && !o.codSettled).reduce((s, o) => s + o.total, 0),
    suggestShipper(o) {
      const act = mem.shippers.filter(s => s.active);
      const local = act.filter(s => s.areas.includes(o.province));
      const pool = local.length ? local : act.filter(s => s.areas.includes('Tỉnh thành khác')).concat(local.length ? [] : act);
      return pool.sort((a, b) => api.shipperLoad(a.id) - api.shipperLoad(b.id))[0];
    }
  };
  return api;
})();

/* tiện ích dùng chung */
window.money = n => (Math.round(n) || 0).toLocaleString('vi-VN') + 'đ';
window.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
window.img = n => !n ? '' : (/^(data:|\/|https?:)/.test(n) ? n : 'img/' + n + '.jpg');
window.fmtDate = iso => { const d = new Date(iso); return d.toLocaleDateString('vi-VN') + ' ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); };
window.STATUS = {
  PENDING: ['Chờ xác nhận', 'warn'], CONFIRMED: ['Đã xác nhận', ''], WAIT_PICKUP: ['Chờ shipper lấy hàng', 'warn'],
  PICKED: ['Shipper đã lấy hàng', ''], RECEIVED: ['Shipper đã nhận hàng', ''], SHIPPING: ['Đang giao', ''],
  DONE: ['Đã giao', 'ok'], FAILED: ['Giao thất bại', 'err'], RETURNED: ['Đã hoàn về kho', 'err'], CANCELLED: ['Đã huỷ', 'err']
};
/* Ai được chuyển trạng thái nào (server kiểm tra lại y hệt trong OrderService.FLOW) */
window.FLOW = {
  customer: { PENDING: ['CANCELLED'], CONFIRMED: ['CANCELLED'] },
  admin: { PENDING: ['CONFIRMED', 'CANCELLED'], CONFIRMED: ['WAIT_PICKUP', 'CANCELLED'], WAIT_PICKUP: ['WAIT_PICKUP', 'PICKED', 'CANCELLED'], FAILED: ['WAIT_PICKUP', 'RETURNED'] },
  shipper: { WAIT_PICKUP: ['PICKED'], PICKED: ['RECEIVED'], RECEIVED: ['SHIPPING'], SHIPPING: ['DONE', 'FAILED'] }
};
window.FAIL_REASONS = ['Khách không nghe máy', 'Khách hẹn giao lại', 'Sai địa chỉ / không tìm thấy nhà', 'Khách từ chối nhận hàng', 'Hàng bị hư hỏng khi vận chuyển', 'Lý do khác'];
window.PAY = { COD: 'Thanh toán khi nhận hàng', VNPAY: 'VNPay', BANK: 'Chuyển khoản', CASH: 'Tiền mặt tại quầy' };
