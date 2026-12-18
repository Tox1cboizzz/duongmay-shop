package com.duongmay.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Ảnh theo màu. url là tên ảnh có sẵn (vd "tay-den-1") hoặc đường dẫn upload "/uploads/xxx.jpg". */
@Entity
@Table(name = "product_images")
@Getter @Setter @NoArgsConstructor
public class ProductImage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id")
    private Product product;

    @Column(name = "color_id", length = 50)
    private String color;

    @Column(length = 300)
    private String url;

    private int sortOrder;
}
