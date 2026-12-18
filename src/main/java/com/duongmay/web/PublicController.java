package com.duongmay.web;

import com.duongmay.config.CurrentUser;
import com.duongmay.service.BootstrapService;
import com.duongmay.service.OrderService;
import com.duongmay.service.VnPayService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.view.RedirectView;

import java.util.Map;

@RestController
public class PublicController {
    private final BootstrapService bootstrap;
    private final VnPayService vnPay;
    private final OrderService orderService;

    public PublicController(BootstrapService bootstrap, VnPayService vnPay, OrderService orderService) {
        this.bootstrap = bootstrap;
        this.vnPay = vnPay;
        this.orderService = orderService;
    }

    /** Toàn bộ dữ liệu trang cần khi tải (lọc theo người đăng nhập) */
    @GetMapping("/api/bootstrap")
    public Map<String, Object> bootstrap() {
        return bootstrap.build(CurrentUser.username());
    }

    /** VNPay chuyển trình duyệt về đây sau khi thanh toán */
    @GetMapping("/api/pay/vnpay-return")
    public RedirectView vnpayReturn(@RequestParam Map<String, String> params) {
        Long id = VnPayService.orderIdFromTxnRef(params.getOrDefault("vnp_TxnRef", ""));
        if (id == null || !vnPay.configured() || !vnPay.verify(params)) return new RedirectView("/#home");
        if ("00".equals(params.get("vnp_ResponseCode"))) {
            orderService.markPaid(id, "vnpay", "Thanh toán VNPay thành công, mã GD " + params.getOrDefault("vnp_TransactionNo", ""));
            return new RedirectView("/#done-" + id);
        }
        return new RedirectView("/#order-" + id);
    }
}
