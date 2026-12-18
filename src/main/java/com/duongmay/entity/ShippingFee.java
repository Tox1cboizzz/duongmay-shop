package com.duongmay.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "shipping_fees")
@Getter @Setter @NoArgsConstructor
public class ShippingFee {
    public static final String OTHER = "Tỉnh thành khác";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String province;

    private long fee;
    /** Miễn phí khi tạm tính >= giá trị này (0 = không áp dụng) */
    private long freeFrom;
}
