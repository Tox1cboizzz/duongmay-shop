package com.duongmay.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Dòng hàng: lưu lại tên/giá tại thời điểm mua để đơn cũ không đổi khi sửa sản phẩm. */
@Entity
@Table(name = "order_items")
@Getter @Setter @NoArgsConstructor
public class OrderItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "order_id")
    private ShopOrder order;

    private Integer productId;
    private Integer variantId;
    private String name;
    @Column(name = "color_id", length = 50)
    private String color;
    @Column(name = "size_label", length = 20)
    private String size;
    private long price;
    private int qty;
    @Column(length = 300)
    private String img;
    private boolean reviewed;
}
