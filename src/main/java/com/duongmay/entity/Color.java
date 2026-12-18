package com.duongmay.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "colors")
@Getter @Setter @NoArgsConstructor
public class Color {
    @Id
    @Column(length = 50)
    private String id;

    private String name;

    @Column(length = 20)
    private String hex;
}
