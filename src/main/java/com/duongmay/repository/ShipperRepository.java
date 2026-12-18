package com.duongmay.repository;

import com.duongmay.entity.Shipper;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ShipperRepository extends JpaRepository<Shipper, Integer> {
    Optional<Shipper> findByUsername(String username);
    List<Shipper> findAllByOrderByIdAsc();
}
