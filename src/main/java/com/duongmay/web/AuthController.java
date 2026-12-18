package com.duongmay.web;

import com.duongmay.config.ApiException;
import com.duongmay.service.AccountService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** Đăng nhập / đăng ký. Đăng xuất: POST /api/auth/logout (Spring Security xử lý). */
@RestController
@RequestMapping("/api/auth")
public class AuthController {
    /** portal = "shipper" khi đăng nhập từ trang shipper */
    public record LoginReq(String username, String password, String portal) {
    }

    private final AuthenticationManager authManager;
    private final SecurityContextRepository contextRepository;
    private final AccountService accountService;

    public AuthController(AuthenticationManager authManager, SecurityContextRepository contextRepository, AccountService accountService) {
        this.authManager = authManager;
        this.contextRepository = contextRepository;
        this.accountService = accountService;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody LoginReq r, HttpServletRequest req, HttpServletResponse res) {
        if (r.username() == null || r.password() == null) throw new ApiException("Nhập tên đăng nhập và mật khẩu");
        signIn(r.username().trim(), r.password(), "shipper".equals(r.portal()) ? "ROLE_SHIPPER" : null, req, res);
        return Map.of("ok", true);
    }

    @PostMapping("/signup")
    public Map<String, Object> signup(@RequestBody AccountService.SignupReq r, HttpServletRequest req, HttpServletResponse res) {
        accountService.signup(r);
        signIn(r.username().trim(), r.password(), null, req, res);
        return Map.of("ok", true);
    }

    /** @param requiredRole nếu khác null, chỉ cho đăng nhập khi tài khoản có quyền này */
    private void signIn(String username, String password, String requiredRole, HttpServletRequest req, HttpServletResponse res) {
        Authentication auth;
        try {
            auth = authManager.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(username, password));
        } catch (DisabledException e) {
            throw new ApiException("Tài khoản đã bị khoá");
        } catch (AuthenticationException e) {
            throw new ApiException("Sai tên đăng nhập hoặc mật khẩu");
        }
        if (requiredRole != null && auth.getAuthorities().stream().noneMatch(a -> requiredRole.equals(a.getAuthority()))) {
            throw new ApiException("Tài khoản này không phải tài khoản shipper");
        }
        req.getSession(true);
        req.changeSessionId(); // chống session fixation
        SecurityContext ctx = SecurityContextHolder.createEmptyContext();
        ctx.setAuthentication(auth);
        SecurityContextHolder.setContext(ctx);
        contextRepository.saveContext(ctx, req, res);
    }
}
