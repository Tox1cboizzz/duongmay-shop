package com.duongmay.service;

import com.duongmay.config.ApiException;
import com.duongmay.entity.*;
import com.duongmay.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/** Nghiệp vụ trang quản trị: sản phẩm, danh mục, voucher, phí ship, tài khoản, shipper. */
@Service
public class AdminService {

    public record VariantReq(Integer id, String color, String size, Long price, Integer stock) {
    }

    public record ProductReq(Integer id, String name, String cat, String brand, Integer discount, String tag,
                             String desc, String material, Boolean active,
                             Map<String, List<String>> images, List<VariantReq> variants) {
    }

    /** Dùng chung cho danh mục / thương hiệu / màu / voucher / phí ship. orig = khoá cũ khi sửa, null khi thêm. */
    public record CatalogReq(String orig, Map<String, Object> data) {
    }

    public record AccountPatch(Boolean vip, Boolean locked, String role) {
    }

    public record ShipperReq(Integer id, String name, String phone, String vehicle, String plate,
                             List<String> areas, String username, String password) {
    }

    private final ProductRepository products;
    private final CategoryRepository categories;
    private final BrandRepository brands;
    private final ColorRepository colors;
    private final VariantRepository variants;
    private final VoucherRepository vouchers;
    private final ShippingFeeRepository shipping;
    private final AccountRepository accounts;
    private final ShipperRepository shippers;
    private final OrderRepository orders;
    private final OrderService orderService;
    private final PasswordEncoder encoder;

    @Value("${app.upload-dir:./uploads}")
    private String uploadDir;

    public AdminService(ProductRepository products, CategoryRepository categories, BrandRepository brands,
                        ColorRepository colors, VariantRepository variants, VoucherRepository vouchers,
                        ShippingFeeRepository shipping, AccountRepository accounts, ShipperRepository shippers,
                        OrderRepository orders, OrderService orderService, PasswordEncoder encoder) {
        this.products = products;
        this.categories = categories;
        this.brands = brands;
        this.colors = colors;
        this.variants = variants;
        this.vouchers = vouchers;
        this.shipping = shipping;
        this.accounts = accounts;
        this.shippers = shippers;
        this.orders = orders;
        this.orderService = orderService;
        this.encoder = encoder;
    }

    // ---------------------------------------------------------------- tiện ích đọc map
    private static String str(Map<String, Object> m, String k) {
        Object v = m.get(k);
        return v == null ? "" : String.valueOf(v).trim();
    }

    private static long num(Map<String, Object> m, String k) {
        Object v = m.get(k);
        if (v instanceof Number n) return n.longValue();
        try {
            return Long.parseLong(str(m, k));
        } catch (NumberFormatException e) {
            throw new ApiException("Giá trị \"" + k + "\" phải là số");
        }
    }

    private static boolean bool(Map<String, Object> m, String k) {
        Object v = m.get(k);
        return v instanceof Boolean b ? b : "true".equalsIgnoreCase(String.valueOf(v));
    }

    private static void requireKey(String key) {
        if (!key.matches("[a-z0-9-]{1,50}")) throw new ApiException("Mã chỉ gồm chữ thường không dấu, số, gạch nối");
    }

    private static void sameKey(String orig, String key) {
        if (orig != null && !orig.equals(key)) throw new ApiException("Không đổi được mã của mục đã có");
    }

    // ---------------------------------------------------------------- sản phẩm
    @Transactional
    public Integer saveProduct(ProductReq r) {
        if (r.name() == null || r.name().isBlank()) throw new ApiException("Nhập tên sản phẩm");
        if (r.variants() == null || r.variants().isEmpty()) throw new ApiException("Cần ít nhất một biến thể");
        Category cat = categories.findById(r.cat() == null ? "" : r.cat()).orElseThrow(() -> new ApiException("Danh mục không hợp lệ"));
        Brand brand = brands.findById(r.brand() == null ? "" : r.brand()).orElseThrow(() -> new ApiException("Thương hiệu không hợp lệ"));
        Set<String> keys = new HashSet<>();
        for (VariantReq v : r.variants()) {
            if (v.color() == null || !colors.existsById(v.color())) throw new ApiException("Màu không hợp lệ");
            if (v.size() == null || v.size().isBlank()) throw new ApiException("Nhập size cho mọi biến thể");
            if (v.price() == null || v.price() < 0 || v.stock() == null || v.stock() < 0) throw new ApiException("Giá và tồn kho phải >= 0");
            if (!keys.add(v.color() + "|" + v.size().trim())) throw new ApiException("Có biến thể trùng màu và size");
        }
        Map<String, List<String>> images = r.images() == null ? Map.of() : r.images();
        for (VariantReq v : r.variants()) {
            List<String> im = images.get(v.color());
            if (im == null || im.isEmpty()) throw new ApiException("Mỗi màu cần ít nhất một ảnh");
        }

        Product p = r.id() == null ? new Product() : products.findById(r.id()).orElseThrow(() -> ApiException.notFound("sản phẩm"));
        if (p.getId() == null) {
            p.setCreated(LocalDate.now());
            p.setActive(true);
        }
        p.setName(r.name().trim());
        p.setCategory(cat);
        p.setBrand(brand);
        p.setDiscount(Math.max(0, Math.min(90, r.discount() == null ? 0 : r.discount())));
        p.setTag(r.tag() == null ? "" : r.tag());
        p.setDescription(r.desc() == null ? "" : r.desc().trim());
        p.setMaterial(r.material() == null ? "" : r.material().trim());
        if (r.active() != null) p.setActive(r.active());

        // biến thể: giữ id cũ để đơn hàng/giỏ hàng vẫn tham chiếu được
        Map<Integer, Variant> old = new HashMap<>();
        for (Variant v : p.getVariants()) old.put(v.getId(), v);
        List<Variant> next = new ArrayList<>();
        for (VariantReq vr : r.variants()) {
            Variant v = vr.id() != null && old.containsKey(vr.id()) ? old.get(vr.id()) : new Variant();
            v.setProduct(p);
            v.setColor(vr.color());
            v.setSize(vr.size().trim());
            v.setPrice(vr.price());
            v.setStock(vr.stock());
            next.add(v);
        }
        p.getVariants().clear();
        p.getVariants().addAll(next);

        Set<String> usedColors = new LinkedHashSet<>();
        for (VariantReq vr : r.variants()) usedColors.add(vr.color());
        p.getImages().clear();
        int order = 0;
        for (String c : usedColors) {
            for (String url : images.get(c)) {
                ProductImage im = new ProductImage();
                im.setProduct(p);
                im.setColor(c);
                im.setUrl(url);
                im.setSortOrder(order++);
                p.getImages().add(im);
            }
        }
        return products.save(p).getId();
    }

    @Transactional
    public void toggleProduct(Integer id) {
        Product p = products.findById(id).orElseThrow(() -> ApiException.notFound("sản phẩm"));
        p.setActive(!p.isActive());
    }

    @Transactional
    public void deleteProduct(Integer id) {
        products.delete(products.findById(id).orElseThrow(() -> ApiException.notFound("sản phẩm")));
    }

    /** Lưu ảnh dạng data URL (đã được trình duyệt nén) vào thư mục upload. */
    public String upload(String dataUrl) {
        if (dataUrl == null || !dataUrl.matches("^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=\\r\\n]+$")) throw new ApiException("Ảnh không hợp lệ");
        String ext = dataUrl.startsWith("data:image/png") ? "png" : dataUrl.startsWith("data:image/webp") ? "webp" : "jpg";
        byte[] bytes = Base64.getMimeDecoder().decode(dataUrl.substring(dataUrl.indexOf(',') + 1));
        if (bytes.length > 5 * 1024 * 1024) throw new ApiException("Ảnh tối đa 5MB");
        try {
            Path dir = Path.of(uploadDir).toAbsolutePath().normalize();
            Files.createDirectories(dir);
            String name = UUID.randomUUID().toString().replace("-", "").substring(0, 16) + "." + ext;
            Files.write(dir.resolve(name), bytes);
            return "/uploads/" + name;
        } catch (IOException e) {
            throw new ApiException("Không lưu được ảnh");
        }
    }

    // ---------------------------------------------------------------- danh mục / thương hiệu / màu
    @Transactional
    public void saveCategory(CatalogReq r) {
        Map<String, Object> d = r.data();
        String id = str(d, "id");
        requireKey(id);
        sameKey(r.orig(), id);
        if (r.orig() == null && categories.existsById(id)) throw new ApiException("Mã đã tồn tại");
        String group = str(d, "group");
        if (!List.of("nam", "nu", "unisex").contains(group)) throw new ApiException("Nhóm phải là nam, nu hoặc unisex");
        Category c = categories.findById(id).orElseGet(Category::new);
        c.setId(id);
        c.setName(str(d, "name"));
        c.setGroupName(group);
        categories.save(c);
    }

    @Transactional
    public void deleteCategory(String id) {
        if (products.existsByCategoryId(id)) throw new ApiException("Không thể xoá: đang có sản phẩm sử dụng");
        categories.deleteById(id);
    }

    @Transactional
    public void saveBrand(CatalogReq r) {
        String id = str(r.data(), "id");
        requireKey(id);
        sameKey(r.orig(), id);
        if (r.orig() == null && brands.existsById(id)) throw new ApiException("Mã đã tồn tại");
        Brand b = brands.findById(id).orElseGet(Brand::new);
        b.setId(id);
        b.setName(str(r.data(), "name"));
        brands.save(b);
    }

    @Transactional
    public void deleteBrand(String id) {
        if (products.existsByBrandId(id)) throw new ApiException("Không thể xoá: đang có sản phẩm sử dụng");
        brands.deleteById(id);
    }

    @Transactional
    public void saveColor(CatalogReq r) {
        String id = str(r.data(), "id");
        requireKey(id);
        sameKey(r.orig(), id);
        if (r.orig() == null && colors.existsById(id)) throw new ApiException("Mã đã tồn tại");
        String hex = str(r.data(), "hex");
        if (!hex.matches("#[0-9a-fA-F]{6}")) throw new ApiException("Mã màu dạng #RRGGBB");
        Color c = colors.findById(id).orElseGet(Color::new);
        c.setId(id);
        c.setName(str(r.data(), "name"));
        c.setHex(hex);
        colors.save(c);
    }

    @Transactional
    public void deleteColor(String id) {
        if (variants.existsByColor(id)) throw new ApiException("Không thể xoá: đang có sản phẩm sử dụng");
        colors.deleteById(id);
    }

    // ---------------------------------------------------------------- voucher & phí ship
    @Transactional
    public void saveVoucher(CatalogReq r) {
        Map<String, Object> d = r.data();
        String code = str(d, "code").toUpperCase();
        if (!code.matches("[A-Z0-9]{3,30}")) throw new ApiException("Mã voucher 3–30 ký tự chữ hoa, số");
        sameKey(r.orig(), code);
        if (r.orig() == null && vouchers.existsById(code)) throw new ApiException("Mã đã tồn tại");
        String type = str(d, "type");
        if (!List.of("percent", "fixed").contains(type)) throw new ApiException("Loại phải là percent hoặc fixed");
        long value = num(d, "value");
        if (value <= 0 || ("percent".equals(type) && value > 100)) throw new ApiException("Giá trị giảm không hợp lệ");
        Voucher v = vouchers.findById(code).orElseGet(Voucher::new);
        v.setCode(code);
        v.setDescription(str(d, "desc"));
        v.setType(type);
        v.setValue(value);
        v.setMinOrder(Math.max(0, num(d, "min")));
        v.setMaxDiscount(Math.max(0, num(d, "max")));
        v.setQty((int) Math.max(0, num(d, "qty")));
        try {
            v.setExpires(LocalDate.parse(str(d, "expires")));
        } catch (Exception e) {
            throw new ApiException("Hạn dùng không hợp lệ");
        }
        v.setVip(bool(d, "vip"));
        vouchers.save(v);
    }

    @Transactional
    public void deleteVoucher(String code) {
        vouchers.deleteById(code);
    }

    @Transactional
    public void saveShipping(CatalogReq r) {
        Map<String, Object> d = r.data();
        String province = str(d, "province");
        if (province.isEmpty()) throw new ApiException("Nhập tỉnh/thành");
        ShippingFee s = r.orig() == null ? new ShippingFee()
                : shipping.findById(Long.valueOf(r.orig())).orElseThrow(() -> ApiException.notFound("khu vực"));
        shipping.findByProvince(province).ifPresent(other -> {
            if (!other.getId().equals(s.getId())) throw new ApiException("Tỉnh/thành đã có");
        });
        s.setProvince(province);
        s.setFee(Math.max(0, num(d, "fee")));
        s.setFreeFrom(Math.max(0, num(d, "freeFrom")));
        shipping.save(s);
    }

    @Transactional
    public void deleteShipping(Long id) {
        shipping.deleteById(id);
    }

    // ---------------------------------------------------------------- tài khoản
    @Transactional
    public void patchAccount(String username, AccountPatch r, String actor, boolean actorIsAdmin) {
        Account a = accounts.findById(username).orElseThrow(() -> ApiException.notFound("tài khoản"));
        if ("SHIPPER".equals(a.getRole())) throw new ApiException("Quản lý tài khoản shipper ở trang Shipper");
        if (r.vip() != null) a.setVip(r.vip());
        if (r.locked() != null) {
            if (username.equals(actor)) throw new ApiException("Không thể tự khoá tài khoản của mình");
            if (!actorIsAdmin && !"CUST".equals(a.getRole())) throw ApiException.forbidden();
            a.setLocked(r.locked());
        }
        if (r.role() != null) {
            if (!actorIsAdmin) throw ApiException.forbidden();
            if (username.equals(actor)) throw new ApiException("Không thể tự đổi quyền của mình");
            if (!List.of("CUST", "STAFF", "ADMIN").contains(r.role())) throw new ApiException("Quyền không hợp lệ");
            a.setRole(r.role());
        }
    }

    @Transactional
    public void setPaid(Long orderId, boolean paid) {
        ShopOrder o = orders.findById(orderId).orElseThrow(() -> ApiException.notFound("đơn hàng"));
        o.setPaid(paid);
    }

    // ---------------------------------------------------------------- shipper
    @Transactional
    public void saveShipper(ShipperReq r) {
        if (r.name() == null || r.name().isBlank()) throw new ApiException("Nhập họ tên shipper");
        if (r.phone() == null || !r.phone().trim().matches("0\\d{9}")) throw new ApiException("Số điện thoại phải gồm 10 số");
        if (r.areas() == null || r.areas().isEmpty()) throw new ApiException("Chọn ít nhất một khu vực");
        Shipper s;
        if (r.id() == null) {
            String u = r.username() == null ? "" : r.username().trim();
            if (!u.matches("[a-zA-Z0-9_]{3,20}")) throw new ApiException("Tên đăng nhập 3–20 ký tự chữ, số, gạch dưới");
            if (accounts.existsById(u)) throw new ApiException("Tên đăng nhập đã tồn tại");
            if (r.password() == null || r.password().length() < 6) throw new ApiException("Mật khẩu tối thiểu 6 ký tự");
            Account a = new Account();
            a.setUsername(u);
            a.setPassword(encoder.encode(r.password()));
            a.setEmail(u + "@duongmay.vn");
            a.setRole("SHIPPER");
            a.setCreated(LocalDate.now());
            a.setAddress("");
            accounts.save(a);
            s = new Shipper();
            s.setUsername(u);
            s.setActive(true);
            s.setJoined(LocalDate.now());
        } else {
            s = shippers.findById(r.id()).orElseThrow(() -> ApiException.notFound("shipper"));
        }
        s.setName(r.name().trim());
        s.setPhone(r.phone().trim());
        s.setVehicle(r.vehicle() == null ? "Xe máy" : r.vehicle());
        s.setPlate(r.plate() == null ? "" : r.plate().trim());
        s.getAreas().clear();
        s.getAreas().addAll(new LinkedHashSet<>(r.areas()));
        final Shipper saved = shippers.save(s);
        accounts.findById(saved.getUsername()).ifPresent(a -> {
            a.setFullname(saved.getName());
            a.setPhone(saved.getPhone());
            a.setProvince(saved.getAreas().get(0));
        });
    }

    @Transactional
    public void toggleShipper(Integer id) {
        Shipper s = shippers.findById(id).orElseThrow(() -> ApiException.notFound("shipper"));
        long load = orderService.load(id);
        if (s.isActive() && load > 0) throw new ApiException("Shipper đang giữ " + load + " đơn, hãy chuyển đơn trước khi tạm ngưng");
        s.setActive(!s.isActive());
        accounts.findById(s.getUsername()).ifPresent(a -> a.setLocked(!s.isActive()));
    }

    @Transactional
    public void deleteShipper(Integer id) {
        Shipper s = shippers.findById(id).orElseThrow(() -> ApiException.notFound("shipper"));
        if (orders.existsByShipperId(id)) throw new ApiException("Shipper đã có lịch sử đơn, chỉ có thể tạm ngưng");
        shippers.delete(s);
        accounts.deleteById(s.getUsername());
    }

    /** Admin xác nhận đã thu tiền COD shipper đang giữ */
    @Transactional
    public long settleCod(Integer shipperId) {
        long sum = 0;
        for (ShopOrder o : orders.findByShipperIdAndStatusAndPayMethodAndCodSettledFalse(shipperId, "DONE", "COD")) {
            o.setCodSettled(true);
            o.setCodSettledAt(LocalDateTime.now());
            sum += o.getTotal();
        }
        return sum;
    }

    /** Shipper tự sửa số điện thoại, phương tiện, biển số */
    @Transactional
    public void updateShipperProfile(String username, Map<String, Object> d) {
        Shipper s = shippers.findByUsername(username).orElseThrow(() -> ApiException.notFound("shipper"));
        String phone = str(d, "phone");
        if (!phone.matches("0\\d{9}")) throw new ApiException("Số điện thoại phải gồm 10 số");
        s.setPhone(phone);
        s.setPlate(str(d, "plate"));
        String vehicle = str(d, "vehicle");
        if (!vehicle.isEmpty()) s.setVehicle(vehicle);
        accounts.findById(username).ifPresent(a -> a.setPhone(phone));
    }
}
