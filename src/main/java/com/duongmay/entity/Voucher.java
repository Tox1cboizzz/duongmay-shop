package com.duongmay.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "vouchers")
@Getter @Setter @NoArgsConstructor
public class Voucher {
    @Id
    @Column(length = 50)
    private String code;

    private String description;

    /** percent | fixed */
    @Column(name = "voucher_type", length = 10)
    private String type;

    /** % hoặc số tiền */
    @Column(name = "discount_value")
    private long value;

    private long minOrder;
    /** 0 = không giới hạn */
    private long maxDiscount;
    private int qty;
    private LocalDate expires;
    private boolean vip;
}
