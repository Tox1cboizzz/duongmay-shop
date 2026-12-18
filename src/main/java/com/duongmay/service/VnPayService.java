package com.duongmay.service;

import com.duongmay.entity.ShopOrder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.StringJoiner;
import java.util.TreeMap;

/** Tạo URL thanh toán và kiểm tra chữ ký trả về của VNPay (API 2.1.0). */
@Service
public class VnPayService {
    @Value("${vnpay.tmn-code:}")
    private String tmnCode;
    @Value("${vnpay.hash-secret:}")
    private String hashSecret;
    @Value("${vnpay.pay-url:https://sandbox.vnpayment.vn/paymentv2/vpcpay.html}")
    private String payUrl;
    @Value("${vnpay.return-url:http://localhost:8080/api/pay/vnpay-return}")
    private String returnUrl;

    public boolean configured() {
        return !tmnCode.isBlank() && !hashSecret.isBlank();
    }

    public String createPaymentUrl(ShopOrder o, String clientIp) {
        DateTimeFormatter f = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
        ZonedDateTime now = ZonedDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        Map<String, String> p = new TreeMap<>();
        p.put("vnp_Version", "2.1.0");
        p.put("vnp_Command", "pay");
        p.put("vnp_TmnCode", tmnCode);
        p.put("vnp_Amount", String.valueOf(o.getTotal() * 100));
        p.put("vnp_CurrCode", "VND");
        p.put("vnp_TxnRef", o.getId() + "-" + (System.currentTimeMillis() % 1_000_000));
        p.put("vnp_OrderInfo", "Thanh toan don hang " + o.getId());
        p.put("vnp_OrderType", "other");
        p.put("vnp_Locale", "vn");
        p.put("vnp_ReturnUrl", returnUrl);
        p.put("vnp_IpAddr", clientIp == null ? "127.0.0.1" : clientIp);
        p.put("vnp_CreateDate", now.format(f));
        p.put("vnp_ExpireDate", now.plusMinutes(15).format(f));
        String query = build(p);
        return payUrl + "?" + query + "&vnp_SecureHash=" + hmacSha512(hashSecret, query);
    }

    /** Kiểm tra chữ ký các tham số VNPay gửi về */
    public boolean verify(Map<String, String> params) {
        String received = params.get("vnp_SecureHash");
        if (received == null) return false;
        Map<String, String> p = new TreeMap<>();
        params.forEach((k, v) -> {
            if (k.startsWith("vnp_") && !k.equals("vnp_SecureHash") && !k.equals("vnp_SecureHashType") && v != null && !v.isEmpty()) p.put(k, v);
        });
        return hmacSha512(hashSecret, build(p)).equalsIgnoreCase(received);
    }

    public static Long orderIdFromTxnRef(String txnRef) {
        try {
            return Long.parseLong(txnRef.split("-")[0]);
        } catch (Exception e) {
            return null;
        }
    }

    private static String build(Map<String, String> sorted) {
        StringJoiner j = new StringJoiner("&");
        sorted.forEach((k, v) -> j.add(URLEncoder.encode(k, StandardCharsets.US_ASCII) + "=" + URLEncoder.encode(v, StandardCharsets.US_ASCII)));
        return j.toString();
    }

    private static String hmacSha512(String key, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
            byte[] h = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(h.length * 2);
            for (byte b : h) sb.append(String.format("%02x", b & 0xff));
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Không tạo được chữ ký VNPay", e);
        }
    }
}
