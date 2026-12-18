package com.duongmay.repository;

import com.duongmay.entity.Account;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AccountRepository extends JpaRepository<Account, String> {
    boolean existsByEmailIgnoreCase(String email);
    List<Account> findAllByOrderByCreatedAsc();
}
