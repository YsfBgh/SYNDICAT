package com.syndicpro.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.syndicpro.config.Database;
import com.syndicpro.config.Env;
import com.syndicpro.dto.StripeCheckoutRequest;
import com.syndicpro.exception.ApiException;
import com.syndicpro.model.User;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

public class StripePaymentService {
    private final ObjectMapper mapper = new ObjectMapper();
    private final HttpClient http = HttpClient.newHttpClient();

    public Map<String, Object> createCheckoutSession(StripeCheckoutRequest request, User actor) {
        if (actor == null) throw new ApiException(401, "Token manquant");
        if (request.montant <= 0) throw new ApiException(400, "Montant invalide");
        if (isBlank(request.residence) || isBlank(request.appel) || isBlank(request.coproprietaire)) {
            throw new ApiException(400, "Residence, appel et coproprietaire sont requis");
        }

        String secret = Env.get("STRIPE_SECRET_KEY");
        if (isBlank(secret)) throw new ApiException(503, "STRIPE_SECRET_KEY non configure");

        try {
            String frontendUrl = Env.get("FRONTEND_URL", "http://localhost:5173");
            long amountCents = Math.round(request.montant * 100);
            Map<String, String> params = new LinkedHashMap<>();
            params.put("mode", "payment");
            params.put("success_url", frontendUrl + "/paiements?stripe=success");
            params.put("cancel_url", frontendUrl + "/paiements?stripe=cancel");
            params.put("line_items[0][quantity]", "1");
            params.put("line_items[0][price_data][currency]", "mad");
            params.put("line_items[0][price_data][unit_amount]", String.valueOf(amountCents));
            params.put("line_items[0][price_data][product_data][name]", "Appel de fonds - " + request.appel);
            params.put("metadata[organization_id]", String.valueOf(actor.organizationId));
            params.put("metadata[coproprietaire]", request.coproprietaire);
            params.put("metadata[residence]", request.residence);
            params.put("metadata[appel]", request.appel);
            params.put("metadata[montant]", String.valueOf(request.montant));

            HttpRequest httpRequest = HttpRequest.newBuilder()
                .uri(URI.create("https://api.stripe.com/v1/checkout/sessions"))
                .header("Authorization", "Bearer " + secret)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(formEncode(params)))
                .build();
            HttpResponse<String> response = http.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 400) {
                throw new ApiException(502, "Stripe checkout error: " + response.body());
            }
            JsonNode json = mapper.readTree(response.body());
            return Map.of("id", json.path("id").asText(), "url", json.path("url").asText());
        } catch (ApiException error) {
            throw error;
        } catch (Exception error) {
            throw new IllegalStateException("Cannot create Stripe checkout session", error);
        }
    }

    public Map<String, Object> handleWebhook(String payload, String signature) {
        String endpointSecret = Env.get("STRIPE_WEBHOOK_SECRET");
        if (isBlank(endpointSecret)) throw new ApiException(503, "STRIPE_WEBHOOK_SECRET non configure");
        if (!isValidSignature(payload, signature, endpointSecret)) throw new ApiException(400, "Signature Stripe invalide");

        try {
            JsonNode event = mapper.readTree(payload);
            String type = event.path("type").asText();
            if ("checkout.session.completed".equals(type)) {
                JsonNode session = event.path("data").path("object");
                recordStripePayment(session);
            }
            return Map.of("received", true);
        } catch (Exception error) {
            throw new IllegalStateException("Cannot handle Stripe webhook", error);
        }
    }

    private void recordStripePayment(JsonNode session) throws Exception {
        JsonNode metadata = session.path("metadata");
        String sessionId = session.path("id").asText();
        long organizationId = Long.parseLong(metadata.path("organization_id").asText("0"));
        double montant = Double.parseDouble(metadata.path("montant").asText("0"));
        if (organizationId <= 0 || montant <= 0 || isBlank(sessionId)) return;

        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement("""
                INSERT INTO paiements(organization_id, coproprietaire, residence, appel, montant, mode, date_paiement, statut, stripe_session_id)
                VALUES (?, ?, ?, ?, ?, 'Stripe', ?, 'VALIDE', ?)
                ON CONFLICT (stripe_session_id) DO NOTHING
             """)) {
            statement.setLong(1, organizationId);
            statement.setString(2, metadata.path("coproprietaire").asText());
            statement.setString(3, metadata.path("residence").asText());
            statement.setString(4, metadata.path("appel").asText());
            statement.setDouble(5, montant);
            statement.setString(6, LocalDate.now().toString());
            statement.setString(7, sessionId);
            statement.executeUpdate();
        }
    }

    private boolean isValidSignature(String payload, String signature, String secret) {
        if (isBlank(signature)) return false;
        String timestamp = null;
        String expected = null;
        for (String part : signature.split(",")) {
            String[] item = part.split("=", 2);
            if (item.length != 2) continue;
            if ("t".equals(item[0])) timestamp = item[1];
            if ("v1".equals(item[0])) expected = item[1];
        }
        if (timestamp == null || expected == null) return false;
        String signedPayload = timestamp + "." + payload;
        String actual = hmacSha256(secret, signedPayload);
        return constantTimeEquals(actual, expected);
    }

    private String hmacSha256(String secret, String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] bytes = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte item : bytes) hex.append(String.format("%02x", item));
            return hex.toString();
        } catch (Exception error) {
            throw new IllegalStateException("Cannot verify Stripe signature", error);
        }
    }

    private boolean constantTimeEquals(String left, String right) {
        if (left == null || right == null || left.length() != right.length()) return false;
        int result = 0;
        for (int i = 0; i < left.length(); i++) {
            result |= left.charAt(i) ^ right.charAt(i);
        }
        return result == 0;
    }

    private String formEncode(Map<String, String> params) {
        StringBuilder body = new StringBuilder();
        for (Map.Entry<String, String> entry : params.entrySet()) {
            if (body.length() > 0) body.append('&');
            body.append(URLEncoder.encode(entry.getKey(), StandardCharsets.UTF_8));
            body.append('=');
            body.append(URLEncoder.encode(entry.getValue(), StandardCharsets.UTF_8));
        }
        return body.toString();
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}
