package com.duongmay.repository;

import com.duongmay.entity.Variant;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VariantRepository extends JpaRepository<Variant, Integer> {
    boolean existsByColor(String color);
}
