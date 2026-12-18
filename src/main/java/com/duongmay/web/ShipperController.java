package com.duongmay.web;

import com.duongmay.config.ApiException;
import com.duongmay.config.CurrentUser;
import com.duongmay.service.AdminService;
import com.duongmay.service.OrderService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Trang shipper: cập nhật Đã nhận hàng → Đang giao → Đã giao / Giao thất bại */
@RestController
@RequestMapping("/api/shipper")
public class ShipperController {
    public record StatusReq(String to, String note) {
    }

    private final OrderService orderService;
    private final AdminService adminService;

    public ShipperController(OrderService orderService, AdminService adminService) {
        this.orderService = orderService;
        this.adminService = adminService;
    }

    @PostMapping("/orders/{id}/status")
    public Map<String, Object> status(@PathVariable("id") Long id, @RequestBody StatusReq r) {
        if (r.to() == null || !List.of("PICKED", "RECEIVED", "SHIPPING", "DONE", "FAILED").contains(r.to())) throw new ApiException("Trạng thái không hợp lệ");
        orderService.changeStatus(id, r.to(), "shipper", CurrentUser.require(), null, r.note());
        return Map.of("ok", true);
    }

    @PutMapping("/me")
    public Map<String, Object> profile(@RequestBody Map<String, Object> body) {
        adminService.updateShipperProfile(CurrentUser.require(), body);
        return Map.of("ok", true);
    }
}
