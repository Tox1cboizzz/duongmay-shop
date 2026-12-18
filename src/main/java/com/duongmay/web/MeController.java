package com.duongmay.web;

import com.duongmay.config.CurrentUser;
import com.duongmay.service.AccountService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** Tài khoản của người đang đăng nhập */
@RestController
@RequestMapping("/api/me")
public class MeController {
    private final AccountService accountService;

    public MeController(AccountService accountService) {
        this.accountService = accountService;
    }

    @PutMapping
    public Map<String, Object> update(@RequestBody AccountService.ProfileReq r) {
        accountService.updateProfile(CurrentUser.require(), r);
        return Map.of("ok", true);
    }

    @PostMapping("/password")
    public Map<String, Object> password(@RequestBody AccountService.PasswordReq r) {
        accountService.changePassword(CurrentUser.require(), r);
        return Map.of("ok", true);
    }

    @PostMapping("/vip")
    public Map<String, Object> vip() {
        accountService.becomeVip(CurrentUser.require());
        return Map.of("ok", true);
    }

    @PostMapping("/wallet/{code}")
    public Map<String, Object> saveVoucher(@PathVariable("code") String code) {
        accountService.saveVoucher(CurrentUser.require(), code);
        return Map.of("ok", true);
    }
}
