package com.duongmay.web;

import com.duongmay.config.ApiException;
import com.duongmay.config.CurrentUser;
import com.duongmay.entity.Account;
import com.duongmay.entity.ShopOrder;
import com.duongmay.repository.AccountRepository;
import com.duongmay.service.AdminService;
import com.duongmay.service.OrderService;
import com.duongmay.service.SeedService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * API trang quản trị. Mặc định ADMIN và STAFF đều vào được (xem SecurityConfig);
 * các thao tác có @PreAuthorize("hasRole('ADMIN')") chỉ ADMIN được làm.
 */
@RestController
@RequestMapping("/api/admin")
public class AdminController {
    public record StatusReq(String to, Integer shipper, String note) {
    }

    public record PaidReq(Boolean paid) {
    }

    public record UploadReq(String dataUrl) {
    }

    private static final String ADMIN = "hasRole('ADMIN')";

    private final AdminService admin;
    private final OrderService orderService;
    private final SeedService seedService;
    private final AccountRepository accounts;

    @Value("${app.demo.allow-reset:false}")
    private boolean allowReset;

    public AdminController(AdminService admin, OrderService orderService, SeedService seedService, AccountRepository accounts) {
        this.admin = admin;
        this.orderService = orderService;
        this.seedService = seedService;
        this.accounts = accounts;
    }

    private static Map<String, Object> ok() {
        return Map.of("ok", true);
    }

    private boolean isAdmin() {
        return accounts.findById(CurrentUser.require()).map(Account::getRole).filter("ADMIN"::equals).isPresent();
    }

    // ----- đơn hàng & giao hàng (ADMIN + STAFF)
    @PostMapping("/orders/{id}/status")
    public Map<String, Object> status(@PathVariable("id") Long id, @RequestBody StatusReq r) {
        orderService.changeStatus(id, r.to(), "admin", CurrentUser.require(), r.shipper(), r.note());
        return ok();
    }

    @PatchMapping("/orders/{id}/paid")
    public Map<String, Object> paid(@PathVariable("id") Long id, @RequestBody PaidReq r) {
        admin.setPaid(id, Boolean.TRUE.equals(r.paid()));
        return ok();
    }

    @PostMapping("/delivery/confirm-all")
    public Map<String, Object> confirmAll() {
        return Map.of("count", orderService.confirmAll(CurrentUser.require()));
    }

    @PostMapping("/delivery/auto")
    public Map<String, Object> autoAssign() {
        return Map.of("count", orderService.autoAssign(CurrentUser.require()));
    }

    @PostMapping("/pos")
    public Map<String, Object> pos(@RequestBody OrderService.PosReq r) {
        ShopOrder o = orderService.placePos(r, CurrentUser.require());
        return Map.of("id", o.getId());
    }

    // ----- sản phẩm (ADMIN)
    @PreAuthorize(ADMIN)
    @PostMapping("/products")
    public Map<String, Object> saveProduct(@RequestBody AdminService.ProductReq r) {
        return Map.of("id", admin.saveProduct(r));
    }

    @PreAuthorize(ADMIN)
    @PatchMapping("/products/{id}/toggle")
    public Map<String, Object> toggleProduct(@PathVariable("id") Integer id) {
        admin.toggleProduct(id);
        return ok();
    }

    @PreAuthorize(ADMIN)
    @DeleteMapping("/products/{id}")
    public Map<String, Object> deleteProduct(@PathVariable("id") Integer id) {
        admin.deleteProduct(id);
        return ok();
    }

    @PreAuthorize(ADMIN)
    @PostMapping("/upload")
    public Map<String, Object> upload(@RequestBody UploadReq r) {
        return Map.of("url", admin.upload(r.dataUrl()));
    }

    // ----- danh mục, thương hiệu, màu, voucher, phí ship (ADMIN)
    @PreAuthorize(ADMIN)
    @PostMapping("/{kind}")
    public Map<String, Object> saveCatalog(@PathVariable("kind") String kind, @RequestBody AdminService.CatalogReq r) {
        if (r.data() == null) throw new ApiException("Thiếu dữ liệu");
        switch (kind) {
            case "categories" -> admin.saveCategory(r);
            case "brands" -> admin.saveBrand(r);
            case "colors" -> admin.saveColor(r);
            case "vouchers" -> admin.saveVoucher(r);
            case "shipping" -> admin.saveShipping(r);
            default -> throw ApiException.notFound("mục " + kind);
        }
        return ok();
    }

    @PreAuthorize(ADMIN)
    @DeleteMapping("/{kind}/{key}")
    public Map<String, Object> deleteCatalog(@PathVariable("kind") String kind, @PathVariable("key") String key) {
        switch (kind) {
            case "categories" -> admin.deleteCategory(key);
            case "brands" -> admin.deleteBrand(key);
            case "colors" -> admin.deleteColor(key);
            case "vouchers" -> admin.deleteVoucher(key);
            case "shipping" -> admin.deleteShipping(Long.valueOf(key));
            default -> throw ApiException.notFound("mục " + kind);
        }
        return ok();
    }

    // ----- khách hàng & phân quyền
    @PreAuthorize(ADMIN)
    @PatchMapping("/accounts/{username}")
    public Map<String, Object> patchAccount(@PathVariable("username") String username, @RequestBody AdminService.AccountPatch r) {
        admin.patchAccount(username, r, CurrentUser.require(), isAdmin());
        return ok();
    }

    // ----- shipper (ADMIN)
    @PreAuthorize(ADMIN)
    @PostMapping("/shippers")
    public Map<String, Object> saveShipper(@RequestBody AdminService.ShipperReq r) {
        admin.saveShipper(r);
        return ok();
    }

    @PreAuthorize(ADMIN)
    @PatchMapping("/shippers/{id}/toggle")
    public Map<String, Object> toggleShipper(@PathVariable("id") Integer id) {
        admin.toggleShipper(id);
        return ok();
    }

    @PreAuthorize(ADMIN)
    @DeleteMapping("/shippers/{id}")
    public Map<String, Object> deleteShipper(@PathVariable("id") Integer id) {
        admin.deleteShipper(id);
        return ok();
    }

    @PreAuthorize(ADMIN)
    @PostMapping("/shippers/{id}/cod-settle")
    public Map<String, Object> settle(@PathVariable("id") Integer id) {
        return Map.of("amount", admin.settleCod(id));
    }

    // ----- khôi phục dữ liệu mẫu (chỉ khi app.demo.allow-reset=true)
    @PreAuthorize(ADMIN)
    @PostMapping("/reset")
    public Map<String, Object> reset() throws Exception {
        if (!allowReset) throw new ApiException(HttpStatus.FORBIDDEN, "Chức năng khôi phục đang tắt");
        seedService.reset();
        return ok();
    }
}
