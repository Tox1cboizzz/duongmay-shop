package com.duongmay.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "categories")
@Getter @Setter @NoArgsConstructor
public class Category {
    @Id
    @Column(length = 50)
    private String id;

    private String name;

    /** nam / nu / unisex */
    @Column(name = "grp", length = 20)
    private String groupName;
}
