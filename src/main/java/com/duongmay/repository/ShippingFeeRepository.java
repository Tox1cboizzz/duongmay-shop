package com.duongmay.repository;

import com.duongmay.entity.ShippingFee;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ShippingFeeRepository extends JpaRepository<ShippingFee, Long> {
    Optional<ShippingFee> findByProvince(String province);
}
