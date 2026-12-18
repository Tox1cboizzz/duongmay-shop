package com.duongmay.config;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/** Lấy username người đang đăng nhập (null nếu là khách vãng lai). */
public final class CurrentUser {
    private CurrentUser() {
    }

    public static String username() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a == null || !a.isAuthenticated() || a instanceof AnonymousAuthenticationToken) return null;
        return a.getName();
    }

    public static String require() {
        String u = username();
        if (u == null) throw new ApiException(org.springframework.http.HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập");
        return u;
    }
}
