package com.duongmay.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** Tài khoản: khách hàng (CUST), nhân viên (STAFF), quản trị (ADMIN), shipper (SHIPPER). */
@Entity
@Table(name = "accounts")
@Getter @Setter @NoArgsConstructor
public class Account {
    @Id
    @Column(length = 50)
    private String username;

    @Column(nullable = false)
    private String password; // BCrypt

    private String fullname;

    @Column(unique = true)
    private String email;

    private String phone;
    private String address;
    private String province;

    @Column(nullable = false, length = 20)
    private String role = "CUST";

    private boolean vip;
    private boolean locked;
    private LocalDate created;

    /** Mã voucher khách đã lưu */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "account_wallet", joinColumns = @JoinColumn(name = "username"))
    @Column(name = "code")
    private List<String> wallet = new ArrayList<>();
}
