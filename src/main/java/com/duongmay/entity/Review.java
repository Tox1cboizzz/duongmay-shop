package com.duongmay.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "reviews")
@Getter @Setter @NoArgsConstructor
public class Review {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Integer productId;
    @Column(length = 50)
    private String username;
    private String name;
    private int star;
    @Column(length = 1000)
    private String content;
    private String variantLabel;
    private LocalDate reviewDate;
}
