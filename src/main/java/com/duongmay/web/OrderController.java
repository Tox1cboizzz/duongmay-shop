package com.duongmay.web;

import com.duongmay.config.ApiException;
import com.duongmay.config.CurrentUser;
import com.duongmay.entity.ShopOrder;
import com.duongmay.repository.OrderRepository;
import com.duongmay.service.BootstrapService;
import com.duongmay.service.OrderService;
import com.duongmay.service.VnPayService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/** Đặt hàng, huỷ, đánh giá, thanh toán (khách hàng & khách vãng lai) */
@RestController
@RequestMapping("/api/orders")
public class OrderController {
    private final OrderService orderService;
    private final BootstrapService bootstrap;
    private final VnPayService vnPay;
    private final OrderRepository orders;

    @Value("${app.payment.mock:true}")
    private boolean mockPay;

    public OrderController(OrderService orderService, BootstrapService bootstrap, VnPayService vnPay, OrderRepository orders) {
        this.orderService = orderService;
        this.bootstrap = bootstrap;
        this.vnPay = vnPay;
        this.orders = orders;
    }

    @PostMapping
    public Map<String, Object> place(@RequestBody OrderService.PlaceReq r) {
        ShopOrder o = orderService.placeOnline(r, CurrentUser.username());
        return Map.of("order", bootstrap.order(o.getId()));
    }

    @PostMapping("/{id}/cancel")
    public Map<String, Object> cancel(@PathVariable("id") Long id) {
        orderService.changeStatus(id, "CANCELLED", "customer", CurrentUser.require(), null, "Khách huỷ đơn");
        return Map.of("ok", true);
    }

    @PostMapping("/{id}/reviews")
    public Map<String, Object> review(@PathVariable("id") Long id, @RequestBody List<OrderService.ReviewReq> list) {
        orderService.addReviews(id, CurrentUser.require(), list);
        return Map.of("ok", true);
    }

    /** Tạo link thanh toán VNPay. url = null nghĩa là chưa cấu hình VNPay (dùng trang mô phỏng). */
    @PostMapping("/{id}/vnpay")
    public Map<String, Object> vnpay(@PathVariable("id") Long id, HttpServletRequest req) {
        ShopOrder o = ownOrGuest(id);
        if (o.isPaid()) throw new ApiException("Đơn đã được thanh toán");
        Map<String, Object> out = new HashMap<>();
        out.put("url", vnPay.configured() ? vnPay.createPaymentUrl(o, req.getRemoteAddr()) : null);
        return out;
    }

    /** Chỉ dùng khi chưa cấu hình VNPay và app.payment.mock=true */
    @PostMapping("/{id}/mock-pay")
    public Map<String, Object> mockPay(@PathVariable("id") Long id, @RequestBody(required = false) Map<String, String> body) {
        if (!mockPay || vnPay.configured()) throw new ApiException(HttpStatus.FORBIDDEN, "Thanh toán mô phỏng đã tắt");
        ShopOrder o = ownOrGuest(id);
        if (!"VNPAY".equals(o.getPayMethod())) throw new ApiException("Đơn không dùng VNPay");
        String bank = body == null ? "" : body.getOrDefault("bank", "");
        orderService.markPaid(id, "vnpay", "Thanh toán VNPay (mô phỏng) qua " + bank);
        return Map.of("order", bootstrap.order(id));
    }

    private ShopOrder ownOrGuest(Long id) {
        ShopOrder o = orders.findById(id).orElseThrow(() -> ApiException.notFound("đơn hàng"));
        if (o.getAccount() != null && !Objects.equals(o.getAccount(), CurrentUser.username())) throw ApiException.forbidden();
        return o;
    }
}
