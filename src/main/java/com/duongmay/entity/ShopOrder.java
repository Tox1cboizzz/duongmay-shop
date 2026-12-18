package com.duongmay.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** Đơn hàng (online hoặc bán tại quầy). */
@Entity
@Table(name = "orders")
@Getter @Setter @NoArgsConstructor
public class ShopOrder {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** username khách (null nếu khách vãng lai / bán tại quầy) */
    @Column(name = "account_username", length = 50)
    private String account;

    private String name;
    private String phone;
    private String email;
    @Column(length = 500)
    private String address;
    private String province;
    @Column(length = 500)
    private String note;

    private long subtotal;
    private long discount;
    private String voucher;
    @Column(name = "ship_fee")
    private long shipFee;
    private long total;

    /** COD | VNPAY | BANK | CASH */
    @Column(name = "pay_method", length = 10)
    private String payMethod;
    private boolean paid;

    /** PENDING, CONFIRMED, WAIT_PICKUP, PICKED, RECEIVED, SHIPPING, DONE, FAILED, RETURNED, CANCELLED */
    @Column(length = 20)
    private String status;

    /** ONLINE | POS */
    @Column(name = "order_type", length = 10)
    private String type;

    private LocalDateTime created;

    @ManyToOne
    @JoinColumn(name = "shipper_id")
    private Shipper shipper;

    private String failReason;
    private boolean codSettled;
    private LocalDateTime codSettledAt;
    private String staff;
    private String bank;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<OrderItem> items = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("loggedAt, id")
    private List<OrderLog> logs = new ArrayList<>();

    public void addLog(String status, String actor, String note) {
        OrderLog l = new OrderLog();
        l.setOrder(this);
        l.setStatus(status);
        l.setActor(actor);
        l.setNote(note == null ? "" : note);
        l.setLoggedAt(LocalDateTime.now());
        logs.add(l);
    }
}
