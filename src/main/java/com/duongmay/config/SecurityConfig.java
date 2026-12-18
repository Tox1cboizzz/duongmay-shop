package com.duongmay.config;

import com.duongmay.entity.Account;
import com.duongmay.repository.AccountRepository;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;

import static org.springframework.security.web.util.matcher.AntPathRequestMatcher.antMatcher;

import java.io.IOException;

/**
 * Bảo mật: đăng nhập bằng session (cookie JSESSIONID), mật khẩu BCrypt,
 * chống CSRF bằng cookie XSRF-TOKEN (frontend gửi lại qua header X-XSRF-TOKEN).
 */
@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public UserDetailsService userDetailsService(AccountRepository accounts) {
        return username -> {
            Account a = accounts.findById(username)
                    .orElseThrow(() -> new UsernameNotFoundException(username));
            return User.withUsername(a.getUsername())
                    .password(a.getPassword())
                    .roles(a.getRole())
                    .disabled(a.isLocked())
                    .build();
        };
    }

    @Bean
    public AuthenticationManager authenticationManager(UserDetailsService uds, PasswordEncoder encoder) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(uds);
        provider.setPasswordEncoder(encoder);
        return new ProviderManager(provider);
    }

    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, SecurityContextRepository contextRepository) throws Exception {
        CsrfTokenRequestAttributeHandler csrfHandler = new CsrfTokenRequestAttributeHandler();
        csrfHandler.setCsrfRequestAttributeName(null); // luôn phát cookie XSRF-TOKEN

        http
            .csrf(c -> c
                .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                .csrfTokenRequestHandler(csrfHandler)
                .ignoringRequestMatchers(antMatcher("/h2-console/**")))
            .headers(h -> h.frameOptions(f -> f.sameOrigin()))
            .securityContext(s -> s.securityContextRepository(contextRepository))
            .authorizeHttpRequests(a -> a
                .requestMatchers(antMatcher("/api/admin/**")).hasAnyRole("ADMIN", "STAFF")
                .requestMatchers(antMatcher("/api/shipper/**")).hasRole("SHIPPER")
                .requestMatchers(antMatcher("/api/me/**")).authenticated()
                .anyRequest().permitAll())
            .exceptionHandling(e -> e
                .authenticationEntryPoint((req, res, ex) -> json(res, 401, "Vui lòng đăng nhập"))
                .accessDeniedHandler((req, res, ex) -> json(res, 403, "Bạn không có quyền hoặc phiên đã hết hạn, hãy tải lại trang")))
            .formLogin(f -> f.disable())
            .httpBasic(b -> b.disable())
            .logout(l -> l
                .logoutUrl("/api/auth/logout")
                .logoutSuccessHandler((req, res, auth) -> json(res, 200, null)));
        return http.build();
    }

    private static void json(HttpServletResponse res, int status, String error) throws IOException {
        res.setStatus(status);
        res.setContentType("application/json;charset=UTF-8");
        res.getWriter().write(error == null ? "{\"ok\":true}" : "{\"error\":\"" + error + "\"}");
    }
}
