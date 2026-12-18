package com.duongmay.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "brands")
@Getter @Setter @NoArgsConstructor
public class Brand {
    @Id
    @Column(length = 50)
    private String id;

    private String name;
}
