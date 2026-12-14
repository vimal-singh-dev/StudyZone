package com.studyzone.modules.billing;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BillingCardsAttendanceIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void billingIdempotencyQrCardsAndAttendanceFlow() throws Exception {
        MvcResult reg = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "businessName": "Bodhi Study Room",
                                  "fullName": "Owner Bodhi",
                                  "email": "owner@bodhi.test",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode regJson = objectMapper.readTree(reg.getResponse().getContentAsString());
        String token = regJson.get("accessToken").asText();
        String branchId = regJson.get("user").get("branchId").asText();

        // Register member
        MvcResult memRes = mockMvc.perform(post("/api/v1/members")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + branchId + "\",\"fullName\":\"Riya Sen\",\"mobile\":\"9111111111\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String memberId = objectMapper.readTree(memRes.getResponse().getContentAsString()).get("id").asText();

        // Create invoice with Idempotency-Key
        String invBody = "{\"memberId\":\"" + memberId + "\",\"subtotal\":1500.00}";
        MvcResult inv1 = mockMvc.perform(post("/api/v1/invoices")
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", "inv-key-001")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UNPAID"))
                .andReturn();
        String invoiceId = objectMapper.readTree(inv1.getResponse().getContentAsString()).get("id").asText();

        // Duplicate idempotency key returns same invoice
        mockMvc.perform(post("/api/v1/invoices")
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", "inv-key-001")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(invoiceId));

        // Partial payment 500
        mockMvc.perform(post("/api/v1/payments")
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", "pay-key-001")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberId\":\"" + memberId + "\",\"invoiceId\":\"" + invoiceId + "\",\"amount\":500.00,\"method\":\"UPI\"}"))
                .andExpect(status().isOk());

        // Remaining payment 1000 + PDF receipt
        MvcResult pay2 = mockMvc.perform(post("/api/v1/payments")
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", "pay-key-002")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberId\":\"" + memberId + "\",\"invoiceId\":\"" + invoiceId + "\",\"amount\":1000.00,\"method\":\"CASH\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String paymentId = objectMapper.readTree(pay2.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(get("/api/v1/payments/" + paymentId + "/receipt.pdf")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));

        // Issue QR Card
        MvcResult cardRes = mockMvc.perform(post("/api/v1/cards/issue")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberId\":\"" + memberId + "\",\"validDays\":30}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode cardJson = objectMapper.readTree(cardRes.getResponse().getContentAsString());
        String cardId = cardJson.get("cardId").asText();
        String qrToken = cardJson.get("qrToken").asText();

        // Download CR80 PDF
        mockMvc.perform(get("/api/v1/cards/" + cardId + "/pdf?token=" + qrToken)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));

        // Scan QR to check in
        mockMvc.perform(post("/api/v1/attendance/scan-qr")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + qrToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checkOutAt").doesNotExist());

        // Duplicate manual check-in must fail with 409 Conflict
        mockMvc.perform(post("/api/v1/attendance/check-in")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberId\":\"" + memberId + "\"}"))
                .andExpect(status().isConflict());

        // Scan QR again to check out
        mockMvc.perform(post("/api/v1/attendance/scan-qr")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + qrToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checkOutAt").exists());

        // Revoke card -> scanning revoked card must fail
        mockMvc.perform(post("/api/v1/cards/" + cardId + "/revoke")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/attendance/scan-qr")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + qrToken + "\"}"))
                .andExpect(status().isUnprocessableEntity());
    }
}
