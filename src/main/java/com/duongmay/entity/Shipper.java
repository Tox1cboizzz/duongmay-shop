package com.duongmay.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "shippers")
@Getter @Setter @NoArgsConstructor
public class Shipper {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    /** tài khoản đăng nhập (role SHIPPER) */
    @Column(unique = true, nullable = false, length = 50)
    private String username;

    private String name;
    private String phone;
    private String vehicle;
    private String plate;
    private boolean active = true;
    private LocalDate joined;

    /** Tỉnh/thành phụ trách */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "shipper_areas", joinColumns = @JoinColumn(name = "shipper_id"))
    @Column(name = "province")
    private List<String> areas = new ArrayList<>();
}
