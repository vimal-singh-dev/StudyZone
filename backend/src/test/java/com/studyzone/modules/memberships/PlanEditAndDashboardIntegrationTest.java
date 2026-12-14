package com.studyzone.modules.memberships;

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
class PlanEditAndDashboardIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void editPlanChangeMemberPlanAndFetchDashboardHub() throws Exception {
        MvcResult reg = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "businessName": "Cyber Study Hub",
                                  "fullName": "Admin Hub",
                                  "email": "admin@cyberhub.test",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode regJson = objectMapper.readTree(reg.getResponse().getContentAsString());
        String token = regJson.get("accessToken").asText();
        String branchId = regJson.get("user").get("branchId").asText();

        // Create two plans
        String plan1Id = idOf(mockMvc.perform(post("/api/v1/membership-plans")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + branchId + "\",\"name\":\"Standard\",\"price\":1000.00}"))
                .andExpect(status().isOk()).andReturn());

        String plan2Id = idOf(mockMvc.perform(post("/api/v1/membership-plans")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + branchId + "\",\"name\":\"AC Cabin\",\"price\":1800.00}"))
                .andExpect(status().isOk()).andReturn());

        // Edit Plan 1 price -> must succeed
        mockMvc.perform(put("/api/v1/membership-plans/" + plan1Id)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Standard Plus\",\"price\":1150.00}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Standard Plus"))
                .andExpect(jsonPath("$.price").value(1150.0));

        // Register member & subscribe to Plan 1, then change to Plan 2
        String memberId = idOf(mockMvc.perform(post("/api/v1/members")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + branchId + "\",\"fullName\":\"Dev Patel\",\"mobile\":\"9222222222\"}"))
                .andExpect(status().isOk()).andReturn());

        mockMvc.perform(post("/api/v1/memberships")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberId\":\"" + memberId + "\",\"planId\":\"" + plan1Id + "\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/memberships/change-plan")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberId\":\"" + memberId + "\",\"planId\":\"" + plan2Id + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.planId").value(plan2Id))
                .andExpect(jsonPath("$.agreedPrice").value(1800.0));

        // Dashboard hub endpoint returns real metrics
        mockMvc.perform(get("/api/v1/analytics/dashboard?branchId=" + branchId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hourlyWave.length()").value(4))
                .andExpect(jsonPath("$.thirtyDayTrend.length()").value(30));
    }

    private String idOf(MvcResult res) throws Exception {
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asText();
    }
}
