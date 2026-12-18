package com.duongmay.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Lịch sử trạng thái đơn: ai đổi, lúc nào, ghi chú gì. */
@Entity
@Table(name = "order_logs")
@Getter @Setter @NoArgsConstructor
public class OrderLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "order_id")
    private ShopOrder order;

    @Column(length = 20)
    private String status;

    private LocalDateTime loggedAt;

    /** username người thực hiện */
    @Column(length = 50)
    private String actor;

    @Column(length = 500)
    private String note;
}
