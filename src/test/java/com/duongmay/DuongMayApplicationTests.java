package com.duongmay;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.greaterThan;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Chạy với H2 trong bộ nhớ, dữ liệu mẫu được nạp tự động. */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:testdb;MODE=MSSQLServer;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class DuongMayApplicationTests {

    @Autowired
    private MockMvc mvc;

    @Test
    void bootstrapTraVeSanPham() throws Exception {
        mvc.perform(get("/api/bootstrap"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.products.length()", greaterThan(0)))
                .andExpect(jsonPath("$.me").doesNotExist());
    }

    @Test
    void khachChuaDangNhapKhongVaoDuocAdmin() throws Exception {
        mvc.perform(post("/api/admin/delivery/auto").with(csrf()))
                .andExpect(status().isUnauthorized());
    }
}
