package com.duongmay.service;

import com.duongmay.config.ApiException;
import com.duongmay.entity.*;
import com.duongmay.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Nghiệp vụ đơn hàng: đặt hàng, tính voucher/phí ship, luồng trạng thái giao hàng, hoàn kho, đánh giá.
 * Giá, tồn kho, voucher, phí ship luôn được tính lại ở server (không tin số liệu từ trình duyệt).
 */
@Service
public class OrderService {

    public static final Map<String, String> STATUS = new LinkedHashMap<>();
    static {
        STATUS.put("PENDING", "Chờ xác nhận");
        STATUS.put("CONFIRMED", "Đã xác nhận");
        STATUS.put("WAIT_PICKUP", "Chờ shipper lấy hàng");
        STATUS.put("PICKED", "Shipper đã lấy hàng");
        STATUS.put("RECEIVED", "Shipper đã nhận hàng");
        STATUS.put("SHIPPING", "Đang giao");
        STATUS.put("DONE", "Đã giao");
        STATUS.put("FAILED", "Giao thất bại");
        STATUS.put("RETURNED", "Đã hoàn về kho");
        STATUS.put("CANCELLED", "Đã huỷ");
    }

    /** Ai được chuyển từ trạng thái nào sang trạng thái nào (giống FLOW trong js/store.js) */
    public static final Map<String, Map<String, List<String>>> FLOW = Map.of(
            "customer", Map.of(
                    "PENDING", List.of("CANCELLED"),
                    "CONFIRMED", List.of("CANCELLED")),
            "admin", Map.of(
                    "PENDING", List.of("CONFIRMED", "CANCELLED"),
                    "CONFIRMED", List.of("WAIT_PICKUP", "CANCELLED"),
                    "WAIT_PICKUP", List.of("WAIT_PICKUP", "PICKED", "CANCELLED"),
                    "FAILED", List.of("WAIT_PICKUP", "RETURNED")),
            "shipper", Map.of(
                    "WAIT_PICKUP", List.of("PICKED"),
                    "PICKED", List.of("RECEIVED"),
                    "RECEIVED", List.of("SHIPPING"),
                    "SHIPPING", List.of("DONE", "FAILED")));

    public static final List<String> AT_SHIPPER = List.of("WAIT_PICKUP", "PICKED", "RECEIVED", "SHIPPING");

    public record ItemReq(Integer vid, Integer qty) {
    }

    public record PlaceReq(List<ItemReq> items, String name, String phone, String email, String address,
                           String district, String province, String note, String voucher, String pay) {
    }

    public record PosReq(List<ItemReq> items, String name, String phone) {
    }

    public record ReviewReq(Integer vid, Integer star, String text) {
    }

    private final OrderRepository orders;
    private final VariantRepository variants;
    private final VoucherRepository vouchers;
    private final ShippingFeeRepository shipping;
    private final ShipperRepository shippers;
    private final AccountRepository accounts;
    private final ReviewRepository reviews;
    private final ColorRepository colors;

    public OrderService(OrderRepository orders, VariantRepository variants, VoucherRepository vouchers,
                        ShippingFeeRepository shipping, ShipperRepository shippers, AccountRepository accounts,
                        ReviewRepository reviews, ColorRepository colors) {
        this.orders = orders;
        this.variants = variants;
        this.vouchers = vouchers;
        this.shipping = shipping;
        this.shippers = shippers;
        this.accounts = accounts;
        this.reviews = reviews;
        this.colors = colors;
    }

    public static String label(String status) {
        return STATUS.getOrDefault(status, status);
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }

    // ------------------------------------------------------------------ đặt hàng

    @Transactional
    public ShopOrder placeOnline(PlaceReq r, String username) {
        if (blank(r.name()) || blank(r.address()) || blank(r.province())) throw new ApiException("Vui lòng nhập đủ họ tên, địa chỉ, tỉnh/thành");
        if (r.phone() == null || !r.phone().trim().matches("0\\d{9}")) throw new ApiException("Số điện thoại phải gồm 10 số, bắt đầu bằng 0");
        String pay = r.pay() == null ? "COD" : r.pay();
        if (!List.of("COD", "VNPAY", "BANK").contains(pay)) throw new ApiException("Phương thức thanh toán không hợp lệ");
        Account acc = username == null ? null : accounts.findById(username).orElse(null);
        if (acc != null && "SHIPPER".equals(acc.getRole())) throw new ApiException("Tài khoản shipper không thể đặt hàng");

        ShopOrder o = new ShopOrder();
        long sub = addItems(o, r.items());
        long discount = 0;
        String code = blank(r.voucher()) ? "" : r.voucher().trim().toUpperCase();
        if (!code.isEmpty()) {
            Voucher v = vouchers.findById(code).orElseThrow(() -> new ApiException("Mã giảm giá không tồn tại"));
            discount = voucherDiscount(v, sub, acc);
            v.setQty(v.getQty() - 1);
        }
        long ship = shipFee(r.province(), sub);

        o.setAccount(acc == null ? null : acc.getUsername());
        o.setName(r.name().trim());
        o.setPhone(r.phone().trim());
        o.setEmail(r.email() == null ? "" : r.email().trim());
        o.setAddress(r.address().trim() + (blank(r.district()) ? "" : ", " + r.district().trim()));
        o.setProvince(r.province());
        o.setNote(r.note() == null ? "" : r.note().trim());
        o.setSubtotal(sub);
        o.setDiscount(discount);
        o.setVoucher(code);
        o.setShipFee(ship);
        o.setTotal(Math.max(0, sub - discount + ship));
        o.setPayMethod(pay);
        o.setPaid(false);
        o.setStatus("PENDING");
        o.setType("ONLINE");
        o.setCreated(LocalDateTime.now());
        o.addLog("PENDING", acc == null ? "khách" : acc.getUsername(), "");
        return orders.save(o);
    }

    @Transactional
    public ShopOrder placePos(PosReq r, String staff) {
        ShopOrder o = new ShopOrder();
        long sub = addItems(o, r.items());
        o.setName(blank(r.name()) ? "Khách lẻ" : r.name().trim());
        o.setPhone(r.phone() == null ? "" : r.phone().trim());
        o.setAddress("Mua tại cửa hàng");
        o.setProvince("");
        o.setSubtotal(sub);
        o.setTotal(sub);
        o.setPayMethod("CASH");
        o.setPaid(true);
        o.setStatus("DONE");
        o.setType("POS");
        o.setStaff(staff);
        o.setCreated(LocalDateTime.now());
        o.addLog("DONE", staff, "Bán tại quầy");
        return orders.save(o);
    }

    /** Thêm dòng hàng, kiểm tra và trừ tồn kho. Trả về tạm tính. */
    private long addItems(ShopOrder o, List<ItemReq> items) {
        if (items == null || items.isEmpty()) throw new ApiException("Giỏ hàng trống");
        Map<Integer, Integer> merged = new LinkedHashMap<>();
        for (ItemReq it : items) {
            if (it == null || it.vid() == null || it.qty() == null || it.qty() < 1) throw new ApiException("Số lượng không hợp lệ");
            merged.merge(it.vid(), it.qty(), Integer::sum);
        }
        long sub = 0;
        for (Map.Entry<Integer, Integer> e : merged.entrySet()) {
            Variant v = variants.findById(e.getKey()).orElseThrow(() -> new ApiException("Có sản phẩm không còn tồn tại, hãy xoá khỏi giỏ"));
            Product p = v.getProduct();
            int qty = e.getValue();
            if (!p.isActive()) throw new ApiException("Sản phẩm \"" + p.getName() + "\" đã ngừng bán");
            if (v.getStock() < qty) throw new ApiException("Sản phẩm \"" + p.getName() + "\" (" + v.getSize() + ") chỉ còn " + v.getStock());
            v.setStock(v.getStock() - qty);
            p.setSold(p.getSold() + qty);
            long price = p.finalPrice(v);
            OrderItem i = new OrderItem();
            i.setOrder(o);
            i.setProductId(p.getId());
            i.setVariantId(v.getId());
            i.setName(p.getName());
            i.setColor(v.getColor());
            i.setSize(v.getSize());
            i.setPrice(price);
            i.setQty(qty);
            i.setImg(p.getImages().stream().filter(im -> im.getColor().equals(v.getColor())).map(ProductImage::getUrl)
                    .findFirst().orElse(p.getImages().isEmpty() ? "" : p.getImages().get(0).getUrl()));
            o.getItems().add(i);
            sub += price * qty;
        }
        return sub;
    }

    public long voucherDiscount(Voucher v, long subtotal, Account acc) {
        if (v.getQty() <= 0) throw new ApiException("Mã đã hết lượt dùng");
        if (v.getExpires() != null && v.getExpires().isBefore(LocalDate.now())) throw new ApiException("Mã đã hết hạn");
        if (v.isVip() && (acc == null || !acc.isVip())) throw new ApiException("Mã chỉ dành cho thành viên VIP");
        if (subtotal < v.getMinOrder()) throw new ApiException("Mã áp dụng cho đơn từ " + String.format("%,d", v.getMinOrder()).replace(',', '.') + "đ");
        long d = "percent".equals(v.getType()) ? Math.round(subtotal * v.getValue() / 100.0) : v.getValue();
        if (v.getMaxDiscount() > 0) d = Math.min(d, v.getMaxDiscount());
        return Math.min(d, subtotal);
    }

    public long shipFee(String province, long subtotal) {
        ShippingFee s = shipping.findByProvince(province)
                .or(() -> shipping.findByProvince(ShippingFee.OTHER))
                .orElse(null);
        if (s == null) return 30000;
        return s.getFreeFrom() > 0 && subtotal >= s.getFreeFrom() ? 0 : s.getFee();
    }

    // ------------------------------------------------------------------ luồng trạng thái

    /**
     * @param who     customer | admin | shipper
     * @param actor   username người thao tác
     */
    @Transactional
    public ShopOrder changeStatus(Long id, String to, String who, String actor, Integer shipperId, String note) {
        ShopOrder o = orders.findById(id).orElseThrow(() -> ApiException.notFound("đơn hàng"));
        if ("customer".equals(who) && !Objects.equals(actor, o.getAccount())) throw ApiException.forbidden();
        if ("shipper".equals(who) && (o.getShipper() == null || !actor.equals(o.getShipper().getUsername()))) throw ApiException.forbidden();
        List<String> allowed = FLOW.getOrDefault(who, Map.of()).getOrDefault(o.getStatus(), List.of());
        if (!allowed.contains(to)) {
            throw new ApiException("Không thể chuyển từ \"" + label(o.getStatus()) + "\" sang \"" + label(to) + "\"");
        }
        String logNote = note == null ? "" : note.trim();
        switch (to) {
            case "WAIT_PICKUP" -> {
                Shipper s = (shipperId == null ? Optional.<Shipper>empty() : shippers.findById(shipperId))
                        .filter(Shipper::isActive)
                        .orElseThrow(() -> new ApiException("Chọn shipper đang hoạt động"));
                o.setShipper(s);
                if (logNote.isEmpty()) logNote = "Giao cho shipper " + s.getName();
            }
            case "FAILED" -> {
                if (logNote.isEmpty()) logNote = "Không rõ lý do";
                o.setFailReason(logNote);
            }
            case "DONE" -> {
                if ("COD".equals(o.getPayMethod())) {
                    o.setPaid(true);
                    o.setCodSettled(false);
                }
            }
            case "CANCELLED", "RETURNED" -> restock(o);
            default -> {
            }
        }
        o.setStatus(to);
        o.addLog(to, actor, logNote);
        return o;
    }

    private void restock(ShopOrder o) {
        for (OrderItem i : o.getItems()) {
            if (i.getVariantId() == null) continue;
            variants.findById(i.getVariantId()).ifPresent(v -> {
                v.setStock(v.getStock() + i.getQty());
                Product p = v.getProduct();
                p.setSold(Math.max(0, p.getSold() - i.getQty()));
            });
        }
    }

    public long load(Integer shipperId) {
        return orders.countByShipperIdAndStatusIn(shipperId, AT_SHIPPER);
    }

    /** Gợi ý shipper: cùng khu vực, đang giữ ít đơn nhất. */
    public Optional<Shipper> suggest(ShopOrder o) {
        List<Shipper> active = shippers.findAllByOrderByIdAsc().stream().filter(Shipper::isActive).toList();
        List<Shipper> pool = active.stream().filter(s -> s.getAreas().contains(o.getProvince())).toList();
        if (pool.isEmpty()) pool = active.stream().filter(s -> s.getAreas().contains(ShippingFee.OTHER)).toList();
        if (pool.isEmpty()) pool = active;
        return pool.stream().min(Comparator.comparingLong(s -> load(s.getId())));
    }

    @Transactional
    public int confirmAll(String actor) {
        List<ShopOrder> list = orders.findByTypeAndStatusOrderByIdAsc("ONLINE", "PENDING");
        for (ShopOrder o : list) changeStatus(o.getId(), "CONFIRMED", "admin", actor, null, "");
        return list.size();
    }

    @Transactional
    public int autoAssign(String actor) {
        int n = 0;
        for (ShopOrder o : orders.findByTypeAndStatusOrderByIdAsc("ONLINE", "CONFIRMED")) {
            Optional<Shipper> s = suggest(o);
            if (s.isPresent()) {
                changeStatus(o.getId(), "WAIT_PICKUP", "admin", actor, s.get().getId(), null);
                orders.flush();
                n++;
            }
        }
        return n;
    }

    // ------------------------------------------------------------------ thanh toán & đánh giá

    @Transactional
    public ShopOrder markPaid(Long id, String actor, String note) {
        ShopOrder o = orders.findById(id).orElseThrow(() -> ApiException.notFound("đơn hàng"));
        if (o.isPaid()) return o;
        o.setPaid(true);
        if ("PENDING".equals(o.getStatus())) {
            o.setStatus("CONFIRMED");
            o.addLog("CONFIRMED", actor, note);
        }
        return o;
    }

    @Transactional
    public void addReviews(Long orderId, String username, List<ReviewReq> list) {
        ShopOrder o = orders.findById(orderId).orElseThrow(() -> ApiException.notFound("đơn hàng"));
        if (!username.equals(o.getAccount())) throw ApiException.forbidden();
        if (!"DONE".equals(o.getStatus())) throw new ApiException("Chỉ đánh giá được sau khi đã nhận hàng");
        Account acc = accounts.findById(username).orElseThrow();
        for (ReviewReq r : list == null ? List.<ReviewReq>of() : list) {
            OrderItem it = o.getItems().stream().filter(i -> Objects.equals(i.getVariantId(), r.vid()) && !i.isReviewed())
                    .findFirst().orElse(null);
            if (it == null) continue;
            int star = r.star() == null ? 5 : Math.max(1, Math.min(5, r.star()));
            Review rv = new Review();
            rv.setProductId(it.getProductId());
            rv.setUsername(username);
            rv.setName(acc.getFullname());
            rv.setStar(star);
            String text = r.text() == null || r.text().isBlank() ? "Hài lòng với sản phẩm." : r.text().trim();
            rv.setContent(text.length() > 1000 ? text.substring(0, 1000) : text);
            rv.setVariantLabel(colors.findById(it.getColor()).map(Color::getName).orElse(it.getColor()) + " / " + it.getSize());
            rv.setReviewDate(LocalDate.now());
            reviews.save(rv);
            it.setReviewed(true);
        }
    }
}
