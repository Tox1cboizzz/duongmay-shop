package com.duongmay.service;

import com.duongmay.entity.*;
import com.duongmay.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;

/**
 * Dữ liệu frontend cần khi tải trang, lọc theo vai trò:
 * khách chỉ thấy đơn của mình, shipper thấy đơn được giao, admin/nhân viên thấy tất cả.
 */
@Service
public class BootstrapService {
    private final AccountRepository accounts;
    private final ColorRepository colors;
    private final CategoryRepository categories;
    private final BrandRepository brands;
    private final ProductRepository products;
    private final VoucherRepository vouchers;
    private final ShippingFeeRepository shipping;
    private final ReviewRepository reviews;
    private final OrderRepository orders;
    private final ShipperRepository shippers;
    private final VnPayService vnPay;

    @Value("${app.payment.mock:true}")
    private boolean mockPay;

    public BootstrapService(AccountRepository accounts, ColorRepository colors, CategoryRepository categories,
                            BrandRepository brands, ProductRepository products, VoucherRepository vouchers,
                            ShippingFeeRepository shipping, ReviewRepository reviews, OrderRepository orders,
                            ShipperRepository shippers, VnPayService vnPay) {
        this.accounts = accounts;
        this.colors = colors;
        this.categories = categories;
        this.brands = brands;
        this.products = products;
        this.vouchers = vouchers;
        this.shipping = shipping;
        this.reviews = reviews;
        this.orders = orders;
        this.shippers = shippers;
        this.vnPay = vnPay;
    }

    /** Tên hiển thị trong lịch sử đơn */
    public Function<String, String> nameResolver() {
        Map<String, String> cache = new HashMap<>();
        return u -> {
            if (u == null || u.isBlank()) return "";
            return cache.computeIfAbsent(u, k -> {
                Optional<Shipper> s = shippers.findByUsername(k);
                if (s.isPresent()) return "Shipper " + s.get().getName();
                return accounts.findById(k)
                        .map(a -> "CUST".equals(a.getRole()) ? "Khách hàng" : a.getFullname())
                        .orElse("khách".equals(k) ? "Khách hàng" : k);
            });
        };
    }

    @Transactional(readOnly = true)
    public Map<String, Object> order(Long id) {
        return Views.order(orders.findById(id).orElseThrow(), nameResolver());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> build(String username) {
        Account me = username == null ? null : accounts.findById(username).orElse(null);
        String role = me == null ? "" : me.getRole();
        boolean staff = "ADMIN".equals(role) || "STAFF".equals(role);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("me", me == null ? null : Views.account(me));
        out.put("colors", colors.findAll().stream().map(Views::color).toList());
        out.put("categories", categories.findAll().stream().map(Views::category).toList());
        out.put("brands", brands.findAll().stream().map(Views::brand).toList());
        out.put("products", products.findAllByOrderByIdAsc().stream().filter(p -> staff || p.isActive()).map(Views::product).toList());
        out.put("vouchers", vouchers.findAll().stream().map(Views::voucher).toList());
        out.put("shipping", shipping.findAll().stream().sorted(Comparator.comparing(ShippingFee::getId)).map(Views::shipping).toList());
        out.put("reviews", reviews.findAllByOrderByReviewDateDescIdDesc().stream().map(Views::review).toList());

        List<ShopOrder> list;
        List<Shipper> visibleShippers;
        if (staff) {
            list = orders.findAllByOrderByIdDesc();
            visibleShippers = shippers.findAllByOrderByIdAsc();
        } else if ("SHIPPER".equals(role)) {
            Optional<Shipper> mine = shippers.findByUsername(username);
            list = mine.map(s -> orders.findByShipperIdOrderByIdDesc(s.getId())).orElse(List.of());
            visibleShippers = mine.map(List::of).orElse(List.of());
        } else if (me != null) {
            list = orders.findByAccountOrderByIdDesc(username);
            visibleShippers = list.stream().map(ShopOrder::getShipper).filter(Objects::nonNull).distinct().toList();
        } else {
            list = List.of();
            visibleShippers = List.of();
        }
        Function<String, String> names = nameResolver();
        out.put("orders", list.stream().map(o -> Views.order(o, names)).toList());
        out.put("shippers", visibleShippers.stream().map(Views::shipper).toList());
        out.put("accounts", staff ? accounts.findAllByOrderByCreatedAsc().stream().map(Views::account).toList() : List.of());
        out.put("config", Map.of("vnpay", vnPay.configured(), "mockPay", mockPay && !vnPay.configured()));
        return out;
    }
}
