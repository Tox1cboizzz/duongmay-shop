package com.duongmay.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Biến thể sản phẩm: màu + size, có giá và tồn kho riêng. */
@Entity
@Table(name = "variants")
@Getter @Setter @NoArgsConstructor
public class Variant {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id")
    private Product product;

    /** id của Color */
    @Column(name = "color_id", length = 50)
    private String color;

    @Column(name = "size_label", length = 20)
    private String size;

    private long price;
    private int stock;
}
