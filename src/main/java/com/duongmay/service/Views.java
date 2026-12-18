package com.duongmay.service;

import com.duongmay.entity.*;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.function.Function;

/**
 * Chuyển entity sang JSON đúng cấu trúc mà frontend (js/app.js, admin.js, shipper.js) đang dùng.
 */
public final class Views {
    private Views() {
    }

    public static String iso(LocalDateTime t) {
        return t == null ? null : t.atZone(ZoneId.systemDefault()).toInstant().toString();
    }

    public static Map<String, Object> color(Color c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("name", c.getName());
        m.put("hex", c.getHex());
        return m;
    }

    public static Map<String, Object> category(Category c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("name", c.getName());
        m.put("group", c.getGroupName());
        return m;
    }

    public static Map<String, Object> brand(Brand b) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", b.getId());
        m.put("name", b.getName());
        return m;
    }

    public static Map<String, Object> product(Product p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("name", p.getName());
        m.put("cat", p.getCategory().getId());
        m.put("brand", p.getBrand().getId());
        m.put("discount", p.getDiscount());
        m.put("desc", p.getDescription());
        m.put("material", p.getMaterial());
        m.put("sold", p.getSold());
        m.put("active", p.isActive());
        m.put("tag", p.getTag() == null ? "" : p.getTag());
        m.put("created", String.valueOf(p.getCreated()));
        Map<String, List<String>> images = new LinkedHashMap<>();
        for (ProductImage im : p.getImages()) images.computeIfAbsent(im.getColor(), k -> new ArrayList<>()).add(im.getUrl());
        m.put("images", images);
        List<Map<String, Object>> vs = new ArrayList<>();
        for (Variant v : p.getVariants()) {
            Map<String, Object> vm = new LinkedHashMap<>();
            vm.put("id", v.getId());
            vm.put("color", v.getColor());
            vm.put("size", v.getSize());
            vm.put("price", v.getPrice());
            vm.put("stock", v.getStock());
            vs.add(vm);
        }
        m.put("variants", vs);
        return m;
    }

    public static Map<String, Object> voucher(Voucher v) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("code", v.getCode());
        m.put("desc", v.getDescription());
        m.put("type", v.getType());
        m.put("value", v.getValue());
        m.put("min", v.getMinOrder());
        m.put("max", v.getMaxDiscount());
        m.put("qty", v.getQty());
        m.put("expires", String.valueOf(v.getExpires()));
        m.put("vip", v.isVip());
        return m;
    }

    public static Map<String, Object> shipping(ShippingFee s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("province", s.getProvince());
        m.put("fee", s.getFee());
        m.put("freeFrom", s.getFreeFrom());
        return m;
    }

    /** Không bao giờ trả về mật khẩu */
    public static Map<String, Object> account(Account a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("username", a.getUsername());
        m.put("fullname", a.getFullname());
        m.put("email", a.getEmail());
        m.put("phone", a.getPhone());
        m.put("address", a.getAddress());
        m.put("province", a.getProvince());
        m.put("roles", List.of(a.getRole()));
        m.put("vip", a.isVip());
        m.put("locked", a.isLocked());
        m.put("created", String.valueOf(a.getCreated()));
        m.put("wallet", new ArrayList<>(a.getWallet()));
        return m;
    }

    public static Map<String, Object> shipper(Shipper s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("username", s.getUsername());
        m.put("name", s.getName());
        m.put("phone", s.getPhone());
        m.put("areas", new ArrayList<>(s.getAreas()));
        m.put("vehicle", s.getVehicle());
        m.put("plate", s.getPlate());
        m.put("active", s.isActive());
        m.put("joined", String.valueOf(s.getJoined()));
        return m;
    }

    public static Map<String, Object> review(Review r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("pid", r.getProductId());
        m.put("user", r.getUsername());
        m.put("name", r.getName());
        m.put("star", r.getStar());
        m.put("text", r.getContent());
        m.put("variant", r.getVariantLabel());
        m.put("date", String.valueOf(r.getReviewDate()));
        return m;
    }

    /** @param whoName đổi username trong lịch sử thành tên hiển thị */
    public static Map<String, Object> order(ShopOrder o, Function<String, String> whoName) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", o.getId());
        m.put("user", o.getAccount());
        m.put("name", o.getName());
        m.put("phone", o.getPhone());
        m.put("email", o.getEmail());
        m.put("address", o.getAddress());
        m.put("province", o.getProvince());
        m.put("note", o.getNote());
        List<Map<String, Object>> items = new ArrayList<>();
        List<Integer> reviewed = new ArrayList<>();
        for (OrderItem i : o.getItems()) {
            Map<String, Object> im = new LinkedHashMap<>();
            im.put("pid", i.getProductId());
            im.put("vid", i.getVariantId());
            im.put("name", i.getName());
            im.put("color", i.getColor());
            im.put("size", i.getSize());
            im.put("price", i.getPrice());
            im.put("qty", i.getQty());
            im.put("img", i.getImg());
            items.add(im);
            if (i.isReviewed()) reviewed.add(i.getVariantId());
        }
        m.put("items", items);
        m.put("reviewed", reviewed);
        m.put("subtotal", o.getSubtotal());
        m.put("discount", o.getDiscount());
        m.put("voucher", o.getVoucher());
        m.put("ship", o.getShipFee());
        m.put("total", o.getTotal());
        m.put("pay", o.getPayMethod());
        m.put("paid", o.isPaid());
        m.put("status", o.getStatus());
        m.put("type", o.getType());
        m.put("created", iso(o.getCreated()));
        m.put("shipper", o.getShipper() == null ? null : o.getShipper().getId());
        m.put("failReason", o.getFailReason());
        m.put("codSettled", o.isCodSettled());
        List<Map<String, Object>> log = new ArrayList<>();
        for (OrderLog l : o.getLogs()) {
            Map<String, Object> lm = new LinkedHashMap<>();
            lm.put("s", l.getStatus());
            lm.put("at", iso(l.getLoggedAt()));
            lm.put("by", l.getActor());
            lm.put("byName", whoName.apply(l.getActor()));
            lm.put("note", l.getNote());
            log.add(lm);
        }
        m.put("log", log);
        return m;
    }
}
