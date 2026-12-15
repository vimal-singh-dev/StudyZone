package com.studyzone.modules.identity;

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
class AuthAndTenancyIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void registerLoginAndVerifyTenantIsolation() throws Exception {
        // Register Tenant A
        String regA = """
                {
                  "businessName": "Takshila Study Hall",
                  "branchName": "Rajendra Nagar",
                  "fullName": "Aarav Sharma",
                  "email": "aarav@takshila.test",
                  "phone": "9876543210",
                  "password": "Password123!"
                }
                """;
        MvcResult resA = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(regA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("BUSINESS_OWNER"))
                .andExpect(cookie().exists("sz_access"))
                .andReturn();

        JsonNode jsonA = objectMapper.readTree(resA.getResponse().getContentAsString());
        String tokenA = jsonA.get("accessToken").asText();

        // /me returns authenticated profile
        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("aarav@takshila.test"))
                .andExpect(jsonPath("$.currency").value("INR"));

        // Register Tenant B and grab Tenant B's branch ID
        String regB = """
                {
                  "businessName": "Nalanda Reading Room",
                  "fullName": "Priya Verma",
                  "email": "priya@nalanda.test",
                  "password": "Password123!"
                }
                """;
        MvcResult resB = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(regB))
                .andExpect(status().isOk())
                .andReturn();
        String tokenB = objectMapper.readTree(resB.getResponse().getContentAsString()).get("accessToken").asText();
        String branchBId = objectMapper.readTree(resB.getResponse().getContentAsString()).get("user").get("branchId").asText();

        // Tenant A trying to modify Tenant B's branch must fail with 404 (tenant isolation)
        mockMvc.perform(put("/api/v1/branches/" + branchBId)
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Hijacked\"}"))
                .andExpect(status().isNotFound());

        // Tenant B can list its own branch
        mockMvc.perform(get("/api/v1/branches")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].code").value("MAIN"));
    }

    @Test
    void bruteForceLockoutAfterFiveFailedAttempts() throws Exception {
        String reg = """
                {
                  "businessName": "Lockout Test Library",
                  "fullName": "Test Owner",
                  "email": "lockout@studyzone.test",
                  "password": "ValidPassword123!"
                }
                """;
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reg))
                .andExpect(status().isOk());

        String badLogin = """
                {
                  "email": "lockout@studyzone.test",
                  "password": "WrongPassword!"
                }
                """;
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/v1/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(badLogin))
                    .andExpect(status().isUnauthorized());
        }

        // 6th attempt even with valid password must be locked out
        String goodLogin = """
                {
                  "email": "lockout@studyzone.test",
                  "password": "ValidPassword123!"
                }
                """;
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(goodLogin))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Account temporarily locked due to repeated failed attempts"));
    }

    @Test
    void rejectsInvalidEmailPhoneAndDuplicateRegistration() throws Exception {
        // Invalid email without TLD
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "businessName": "Bad Email Lib",
                                  "fullName": "Test",
                                  "email": "user@gmail",
                                  "phone": "9876543210",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isBadRequest());

        // Invalid phone number
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "businessName": "Bad Phone Lib",
                                  "fullName": "Test",
                                  "email": "valid@gmail.com",
                                  "phone": "12345",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isBadRequest());

        // Valid registration followed by duplicate email
        String validReg = """
                {
                  "businessName": "Unique Lib",
                  "fullName": "Test",
                  "email": "unique@gmail.com",
                  "phone": "9876543210",
                  "password": "Password123!"
                }
                """;
        mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON).content(validReg))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON).content(validReg))
                .andExpect(status().isConflict());
    }
}
