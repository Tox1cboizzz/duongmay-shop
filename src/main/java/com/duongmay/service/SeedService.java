package com.duongmay.service;

import com.duongmay.entity.*;
import com.duongmay.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.io.InputStream;
import java.time.*;
import java.util.*;

/** Nạp dữ liệu mẫu từ resources/seed.json khi database còn trống (hoặc khi admin bấm khôi phục). */
@Service
public class SeedService implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(SeedService.class);

    private final ObjectMapper mapper;
    private final PasswordEncoder encoder;
    private final AccountRepository accounts;
    private final CategoryRepository categories;
    private final BrandRepository brands;
    private final ColorRepository colors;
    private final ProductRepository products;
    private final VoucherRepository vouchers;
    private final ShippingFeeRepository shipping;
    private final ShipperRepository shippers;
    private final OrderRepository orders;
    private final ReviewRepository reviews;
    private final TransactionTemplate tx;

    @Value("${app.seed-on-empty:true}")
    private boolean seedOnEmpty;

    public SeedService(ObjectMapper mapper, PasswordEncoder encoder, AccountRepository accounts, CategoryRepository categories,
                       BrandRepository brands, ColorRepository colors, ProductRepository products, VoucherRepository vouchers,
                       ShippingFeeRepository shipping, ShipperRepository shippers, OrderRepository orders, ReviewRepository reviews,
                       TransactionTemplate tx) {
        this.mapper = mapper;
        this.encoder = encoder;
        this.accounts = accounts;
        this.categories = categories;
        this.brands = brands;
        this.colors = colors;
        this.products = products;
        this.vouchers = vouchers;
        this.shipping = shipping;
        this.shippers = shippers;
        this.orders = orders;
        this.reviews = reviews;
        this.tx = tx;
    }

    @Override
    public void run(String... args) throws Exception {
        if (seedOnEmpty && accounts.count() == 0) {
            tx.executeWithoutResult(status -> {
                try {
                    seed();
                } catch (Exception e) {
                    throw new IllegalStateException("Không nạp được dữ liệu mẫu", e);
                }
            });
            log.info("Đã nạp dữ liệu mẫu. Đăng nhập: admin/123, khach/123, shipper1/123");
        }
    }

    @Transactional
    public void reset() throws Exception {
        orders.deleteAll();
        reviews.deleteAll();
        shippers.deleteAll();
        products.deleteAll();
        vouchers.deleteAll();
        shipping.deleteAll();
        accounts.deleteAll();
        categories.deleteAll();
        brands.deleteAll();
        colors.deleteAll();
        orders.flush();
        seed();
    }

    @Transactional
    public void seed() throws Exception {
        JsonNode root;
        try (InputStream in = new ClassPathResource("seed.json").getInputStream()) {
            root = mapper.readTree(in);
        }

        for (JsonNode n : root.get("colors")) {
            Color c = new Color();
            c.setId(n.get("id").asText());
            c.setName(n.get("name").asText());
            c.setHex(n.get("hex").asText());
            colors.save(c);
        }
        for (JsonNode n : root.get("categories")) {
            Category c = new Category();
            c.setId(n.get("id").asText());
            c.setName(n.get("name").asText());
            c.setGroupName(n.get("group").asText());
            categories.save(c);
        }
        for (JsonNode n : root.get("brands")) {
            Brand b = new Brand();
            b.setId(n.get("id").asText());
            b.setName(n.get("name").asText());
            brands.save(b);
        }

        // sản phẩm: id trong seed được đổi sang id do DB sinh, nên giữ bảng ánh xạ
        Map<Integer, Integer> productIds = new HashMap<>();
        Map<Integer, Integer> variantIds = new HashMap<>();
        for (JsonNode n : root.get("products")) {
            Product p = new Product();
            p.setName(n.get("name").asText());
            p.setCategory(categories.getReferenceById(n.get("cat").asText()));
            p.setBrand(brands.getReferenceById(n.get("brand").asText()));
            p.setDiscount(n.get("discount").asInt());
            p.setDescription(n.get("desc").asText());
            p.setMaterial(n.get("material").asText());
            p.setSold(n.get("sold").asInt());
            p.setActive(n.get("active").asBoolean(true));
            p.setTag(n.path("tag").asText(""));
            p.setCreated(LocalDate.parse(n.get("created").asText()));
            int order = 0;
            Iterator<Map.Entry<String, JsonNode>> it = n.get("images").fields();
            while (it.hasNext()) {
                Map.Entry<String, JsonNode> e = it.next();
                for (JsonNode url : e.getValue()) {
                    ProductImage im = new ProductImage();
                    im.setProduct(p);
                    im.setColor(e.getKey());
                    im.setUrl(url.asText());
                    im.setSortOrder(order++);
                    p.getImages().add(im);
                }
            }
            List<Integer> oldVariantIds = new ArrayList<>();
            for (JsonNode vn : n.get("variants")) {
                Variant v = new Variant();
                v.setProduct(p);
                v.setColor(vn.get("color").asText());
                v.setSize(vn.get("size").asText());
                v.setPrice(vn.get("price").asLong());
                v.setStock(vn.get("stock").asInt());
                p.getVariants().add(v);
                oldVariantIds.add(vn.get("id").asInt());
            }
            Product saved = products.saveAndFlush(p);
            productIds.put(n.get("id").asInt(), saved.getId());
            for (int i = 0; i < oldVariantIds.size(); i++) {
                variantIds.put(oldVariantIds.get(i), saved.getVariants().get(i).getId());
            }
        }

        for (JsonNode n : root.get("vouchers")) {
            Voucher v = new Voucher();
            v.setCode(n.get("code").asText());
            v.setDescription(n.get("desc").asText());
            v.setType(n.get("type").asText());
            v.setValue(n.get("value").asLong());
            v.setMinOrder(n.get("min").asLong());
            v.setMaxDiscount(n.get("max").asLong());
            v.setQty(n.get("qty").asInt());
            v.setExpires(LocalDate.parse(n.get("expires").asText()));
            v.setVip(n.get("vip").asBoolean());
            vouchers.save(v);
        }
        for (JsonNode n : root.get("shipping")) {
            ShippingFee s = new ShippingFee();
            s.setProvince(n.get("province").asText());
            s.setFee(n.get("fee").asLong());
            s.setFreeFrom(n.get("freeFrom").asLong());
            shipping.save(s);
        }
        for (JsonNode n : root.get("accounts")) {
            Account a = new Account();
            a.setUsername(n.get("username").asText());
            a.setPassword(encoder.encode(n.get("password").asText()));
            a.setFullname(n.get("fullname").asText());
            a.setEmail(n.get("email").asText());
            a.setPhone(n.path("phone").asText(""));
            a.setAddress(n.path("address").asText(""));
            a.setProvince(n.path("province").asText(""));
            a.setRole(n.get("roles").get(0).asText());
            a.setVip(n.path("vip").asBoolean());
            a.setCreated(LocalDate.parse(n.get("created").asText()));
            for (JsonNode w : n.path("wallet")) a.getWallet().add(w.asText());
            accounts.save(a);
        }
        Map<Integer, Shipper> shipperIds = new HashMap<>();
        for (JsonNode n : root.get("shippers")) {
            Shipper s = new Shipper();
            s.setUsername(n.get("username").asText());
            s.setName(n.get("name").asText());
            s.setPhone(n.get("phone").asText());
            s.setVehicle(n.get("vehicle").asText());
            s.setPlate(n.get("plate").asText());
            s.setActive(n.get("active").asBoolean(true));
            s.setJoined(LocalDate.parse(n.get("joined").asText()));
            for (JsonNode ar : n.get("areas")) s.getAreas().add(ar.asText());
            shipperIds.put(n.get("id").asInt(), shippers.save(s));
        }

        // đơn mẫu: dời thời gian để đơn mới nhất là "vừa xong"
        LocalDateTime newest = LocalDateTime.MIN;
        for (JsonNode n : root.get("orders")) {
            LocalDateTime t = time(n.get("created").asText());
            for (JsonNode l : n.path("log")) {
                LocalDateTime lt = time(l.get("at").asText());
                if (lt.isAfter(t)) t = lt;
            }
            if (t.isAfter(newest)) newest = t;
        }
        Duration shift = Duration.between(newest, LocalDateTime.now().minusMinutes(20));
        for (JsonNode n : root.get("orders")) {
            ShopOrder o = new ShopOrder();
            o.setAccount(n.get("user").isNull() ? null : n.get("user").asText());
            o.setName(n.get("name").asText());
            o.setPhone(n.path("phone").asText(""));
            o.setAddress(n.path("address").asText(""));
            o.setProvince(n.path("province").asText(""));
            o.setSubtotal(n.get("subtotal").asLong());
            o.setDiscount(n.get("discount").asLong());
            o.setVoucher(n.path("voucher").asText(""));
            o.setShipFee(n.get("ship").asLong());
            o.setTotal(n.get("total").asLong());
            o.setPayMethod(n.get("pay").asText());
            o.setPaid(n.get("paid").asBoolean());
            o.setStatus(n.get("status").asText());
            o.setType(n.get("type").asText());
            o.setCreated(time(n.get("created").asText()).plus(shift));
            if (n.hasNonNull("shipper")) o.setShipper(shipperIds.get(n.get("shipper").asInt()));
            o.setFailReason(n.path("failReason").asText(null));
            o.setCodSettled(n.path("codSettled").asBoolean(false));
            for (JsonNode in : n.get("items")) {
                OrderItem i = new OrderItem();
                i.setOrder(o);
                i.setProductId(productIds.get(in.get("pid").asInt()));
                i.setVariantId(variantIds.get(in.get("vid").asInt()));
                i.setName(in.get("name").asText());
                i.setColor(in.get("color").asText());
                i.setSize(in.get("size").asText());
                i.setPrice(in.get("price").asLong());
                i.setQty(in.get("qty").asInt());
                i.setImg(in.get("img").asText());
                o.getItems().add(i);
            }
            for (JsonNode ln : n.path("log")) {
                OrderLog l = new OrderLog();
                l.setOrder(o);
                l.setStatus(ln.get("s").asText());
                l.setLoggedAt(time(ln.get("at").asText()).plus(shift));
                l.setActor(ln.path("by").asText(""));
                l.setNote(ln.path("note").asText(""));
                o.getLogs().add(l);
            }
            orders.save(o);
        }
        for (JsonNode n : root.get("reviews")) {
            Review r = new Review();
            r.setProductId(productIds.get(n.get("pid").asInt()));
            r.setUsername(n.get("user").asText());
            r.setName(n.get("name").asText());
            r.setStar(n.get("star").asInt());
            r.setContent(n.get("text").asText());
            r.setVariantLabel(n.get("variant").asText());
            r.setReviewDate(LocalDate.parse(n.get("date").asText()));
            reviews.save(r);
        }
    }

    private static LocalDateTime time(String iso) {
        return LocalDateTime.ofInstant(Instant.parse(iso), ZoneId.systemDefault());
    }
}
