package com.duongmay.repository;

import com.duongmay.entity.ShopOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface OrderRepository extends JpaRepository<ShopOrder, Long> {
    List<ShopOrder> findAllByOrderByIdDesc();
    List<ShopOrder> findByAccountOrderByIdDesc(String account);
    List<ShopOrder> findByShipperIdOrderByIdDesc(Integer shipperId);
    List<ShopOrder> findByTypeAndStatusOrderByIdAsc(String type, String status);
    List<ShopOrder> findByShipperIdAndStatusAndPayMethodAndCodSettledFalse(Integer shipperId, String status, String payMethod);
    long countByShipperIdAndStatusIn(Integer shipperId, Collection<String> statuses);
    boolean existsByShipperId(Integer shipperId);
}
