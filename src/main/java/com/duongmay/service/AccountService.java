package com.duongmay.service;

import com.duongmay.config.ApiException;
import com.duongmay.entity.Account;
import com.duongmay.repository.AccountRepository;
import com.duongmay.repository.VoucherRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/** Đăng ký, hồ sơ, đổi mật khẩu, VIP, kho voucher của khách. */
@Service
public class AccountService {
    public record SignupReq(String fullname, String username, String email, String phone, String password) {
    }

    public record ProfileReq(String fullname, String email, String phone, String province, String address) {
    }

    public record PasswordReq(String oldPassword, String newPassword) {
    }

    private final AccountRepository accounts;
    private final VoucherRepository vouchers;
    private final PasswordEncoder encoder;

    public AccountService(AccountRepository accounts, VoucherRepository vouchers, PasswordEncoder encoder) {
        this.accounts = accounts;
        this.vouchers = vouchers;
        this.encoder = encoder;
    }

    private static String trim(String s) {
        return s == null ? "" : s.trim();
    }

    @Transactional
    public Account signup(SignupReq r) {
        String u = trim(r.username());
        if (!u.matches("[a-zA-Z0-9_]{3,20}")) throw new ApiException("Tên đăng nhập 3–20 ký tự chữ, số hoặc gạch dưới");
        if (trim(r.fullname()).isEmpty()) throw new ApiException("Vui lòng nhập họ tên");
        if (!trim(r.email()).matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")) throw new ApiException("Email không hợp lệ");
        if (r.password() == null || r.password().length() < 6) throw new ApiException("Mật khẩu tối thiểu 6 ký tự");
        if (!trim(r.phone()).isEmpty() && !trim(r.phone()).matches("0\\d{9}")) throw new ApiException("Số điện thoại phải gồm 10 số");
        if (accounts.existsById(u)) throw new ApiException("Tên đăng nhập đã tồn tại");
        if (accounts.existsByEmailIgnoreCase(trim(r.email()))) throw new ApiException("Email đã được dùng");
        Account a = new Account();
        a.setUsername(u);
        a.setPassword(encoder.encode(r.password()));
        a.setFullname(trim(r.fullname()));
        a.setEmail(trim(r.email()));
        a.setPhone(trim(r.phone()));
        a.setProvince("Hà Nội");
        a.setAddress("");
        a.setRole("CUST");
        a.setCreated(LocalDate.now());
        if (vouchers.existsById("CHAOBAN")) a.getWallet().add("CHAOBAN");
        return accounts.save(a);
    }

    @Transactional
    public void updateProfile(String username, ProfileReq r) {
        Account a = accounts.findById(username).orElseThrow();
        String email = trim(r.email());
        if (!email.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")) throw new ApiException("Email không hợp lệ");
        if (!email.equalsIgnoreCase(a.getEmail()) && accounts.existsByEmailIgnoreCase(email)) throw new ApiException("Email đã được dùng");
        if (trim(r.fullname()).isEmpty()) throw new ApiException("Vui lòng nhập họ tên");
        a.setFullname(trim(r.fullname()));
        a.setEmail(email);
        a.setPhone(trim(r.phone()));
        a.setProvince(trim(r.province()));
        a.setAddress(trim(r.address()));
    }

    @Transactional
    public void changePassword(String username, PasswordReq r) {
        Account a = accounts.findById(username).orElseThrow();
        if (r.oldPassword() == null || !encoder.matches(r.oldPassword(), a.getPassword())) throw new ApiException("Mật khẩu hiện tại không đúng");
        if (r.newPassword() == null || r.newPassword().length() < 6) throw new ApiException("Mật khẩu mới tối thiểu 6 ký tự");
        a.setPassword(encoder.encode(r.newPassword()));
    }

    @Transactional
    public void becomeVip(String username) {
        Account a = accounts.findById(username).orElseThrow();
        if (!"CUST".equals(a.getRole())) throw new ApiException("Chỉ tài khoản khách hàng mới đăng ký VIP");
        a.setVip(true);
    }

    @Transactional
    public void saveVoucher(String username, String code) {
        Account a = accounts.findById(username).orElseThrow();
        if (!"CUST".equals(a.getRole())) throw new ApiException("Chỉ tài khoản khách hàng mới lưu voucher");
        String c = trim(code).toUpperCase();
        if (!vouchers.existsById(c)) throw new ApiException("Mã không tồn tại");
        if (!a.getWallet().contains(c)) a.getWallet().add(c);
    }
}
