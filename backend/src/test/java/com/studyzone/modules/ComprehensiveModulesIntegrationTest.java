package com.studyzone.modules;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ComprehensiveModulesIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullOperationalLifecycleAcrossAllCoreAndP1Modules() throws Exception {
        // 1. Register tenant & inspect /me + security headers
        MvcResult reg = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "businessName": "Takshila Study Hub",
                                  "fullName": "Owner Demo",
                                  "email": "owner@takshila.test",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andReturn();

        JsonNode regJson = objectMapper.readTree(reg.getResponse().getContentAsString());
        String token = regJson.get("accessToken").asText();
        String defaultBranchId = regJson.get("user").get("branchId").asText();
        Cookie refreshCookie = reg.getResponse().getCookie("studyzone_refresh");

        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("owner@takshila.test"));

        // Refresh token & change password + staff invite
        if (refreshCookie != null) {
            mockMvc.perform(post("/api/v1/auth/refresh").cookie(refreshCookie))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.accessToken").isNotEmpty());
        }

        MvcResult inviteRes = mockMvc.perform(post("/api/v1/users/invite")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Front Desk Staff",
                                  "email": "desk@takshila.test",
                                  "temporaryPassword": "Password123!",
                                  "role": "RECEPTIONIST",
                                  "branchId": "%s"
                                }
                                """.formatted(defaultBranchId)))
                .andExpect(status().isOk())
                .andReturn();
        String staffId = objectMapper.readTree(inviteRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(put("/api/v1/users/" + staffId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Front Desk Lead\",\"role\":\"BRANCH_MANAGER\",\"status\":\"ACTIVE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Front Desk Lead"));

        mockMvc.perform(post("/api/v1/users/" + staffId + "/reset-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"newPassword\":\"StaffReset123!\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/users/" + staffId + "/unlock")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        MvcResult sessionsRes = mockMvc.perform(get("/api/v1/users/sessions").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").isNotEmpty())
                .andReturn();
        String firstSessionId = objectMapper.readTree(sessionsRes.getResponse().getContentAsString()).get(0).get("id").asText();
        mockMvc.perform(post("/api/v1/users/sessions/" + firstSessionId + "/revoke")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/users").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").isNotEmpty());

        // 2. Branch creation, update & duplicate conflict
        MvcResult brRes = mockMvc.perform(post("/api/v1/branches")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "North Wing",
                                  "code": "NW01",
                                  "address": "Sector 18",
                                  "phone": "9876543210",
                                  "email": "north@takshila.test"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn();
        String branch2Id = objectMapper.readTree(brRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(put("/api/v1/branches/" + branch2Id)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"North Wing Updated\",\"status\":\"ACTIVE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("North Wing Updated"));

        mockMvc.perform(post("/api/v1/branches")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Dup\",\"code\":\"NW01\"}"))
                .andExpect(status().isConflict());

        mockMvc.perform(get("/api/v1/branches").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // 3. Workspace + FloorPlan draft, publish, history, restore + seat status
        String bldId = idOf(mockMvc.perform(post("/api/v1/workspace/buildings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + defaultBranchId + "\",\"name\":\"Main Block\"}")).andExpect(status().isOk()).andReturn());
        String flrId = idOf(mockMvc.perform(post("/api/v1/workspace/floors")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"buildingId\":\"" + bldId + "\",\"name\":\"Ground\",\"levelNumber\":0}")).andExpect(status().isOk()).andReturn());
        String roomId = idOf(mockMvc.perform(post("/api/v1/workspace/rooms")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"floorId\":\"" + flrId + "\",\"name\":\"Silent Hall\"}")).andExpect(status().isOk()).andReturn());

        mockMvc.perform(get("/api/v1/workspace/tree?branchId=" + defaultBranchId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        String elements = "[{\\\"id\\\":\\\"s1\\\",\\\"type\\\":\\\"DESK\\\",\\\"label\\\":\\\"S-01\\\",\\\"x\\\":40,\\\"y\\\":40,\\\"width\\\":60,\\\"height\\\":48,\\\"rotation\\\":0},{\\\"id\\\":\\\"s2\\\",\\\"type\\\":\\\"DESK\\\",\\\"label\\\":\\\"S-02\\\",\\\"x\\\":140,\\\"y\\\":40,\\\"width\\\":60,\\\"height\\\":48,\\\"rotation\\\":0}]";
        String fpId = idOf(mockMvc.perform(post("/api/v1/floor-plans/draft")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"roomId\":\"" + roomId + "\",\"elementsJson\":\"" + elements + "\"}")).andExpect(status().isOk()).andReturn());

        mockMvc.perform(post("/api/v1/floor-plans/" + fpId + "/publish").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/floor-plans/room/" + roomId).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/floor-plans/room/" + roomId + "/history").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/floor-plans/" + fpId + "/restore").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        JsonNode seats = objectMapper.readTree(mockMvc.perform(get("/api/v1/seats?roomId=" + roomId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        String seat1Id = seats.get(0).get("id").asText();
        String seat2Id = seats.get(1).get("id").asText();

        mockMvc.perform(patch("/api/v1/seats/" + seat2Id + "/status")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"physicalStatus\":\"MAINTENANCE\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(patch("/api/v1/seats/" + seat2Id + "/status")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"physicalStatus\":\"AVAILABLE\"}"))
                .andExpect(status().isOk());

        // 4. Member, Plan update, Membership freeze/reactivate/change-plan
        String memberId = idOf(mockMvc.perform(post("/api/v1/members")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + defaultBranchId + "\",\"fullName\":\"Rohan Sharma\",\"mobile\":\"9811122233\",\"email\":\"rohan@test.in\"}"))
                .andExpect(status().isOk()).andReturn());

        mockMvc.perform(patch("/api/v1/members/" + memberId + "/status")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ACTIVE\"}"))
                .andExpect(status().isOk());

        String plan1Id = idOf(mockMvc.perform(post("/api/v1/membership-plans")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + defaultBranchId + "\",\"name\":\"Monthly AC\",\"durationUnit\":\"MONTHLY\",\"durationValue\":1,\"seatMode\":\"FIXED\",\"seatTier\":\"AC\",\"price\":1500,\"joiningFee\":200,\"securityDeposit\":500}"))
                .andExpect(status().isOk()).andReturn());
        String plan2Id = idOf(mockMvc.perform(post("/api/v1/membership-plans")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + defaultBranchId + "\",\"name\":\"Quarterly AC\",\"durationUnit\":\"QUARTERLY\",\"durationValue\":1,\"seatMode\":\"FIXED\",\"seatTier\":\"AC\",\"price\":4000,\"joiningFee\":0,\"securityDeposit\":500}"))
                .andExpect(status().isOk()).andReturn());

        mockMvc.perform(put("/api/v1/membership-plans/" + plan1Id)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Monthly AC Plus\",\"durationUnit\":\"MONTHLY\",\"durationValue\":1,\"seatMode\":\"FIXED\",\"seatTier\":\"AC\",\"price\":1600,\"joiningFee\":200,\"securityDeposit\":500,\"active\":true}"))
                .andExpect(status().isOk());

        String membershipId = idOf(mockMvc.perform(post("/api/v1/memberships")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberId\":\"" + memberId + "\",\"planId\":\"" + plan1Id + "\"}"))
                .andExpect(status().isOk()).andReturn());

        mockMvc.perform(post("/api/v1/memberships/" + membershipId + "/freeze").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/memberships/" + membershipId + "/reactivate").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/memberships/change-plan")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberId\":\"" + memberId + "\",\"planId\":\"" + plan2Id + "\"}"))
                .andExpect(status().isOk());

        // 5. Shift, Allocation, Transfer, Live Floor, Release
        String shiftId = idOf(mockMvc.perform(post("/api/v1/shifts")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + defaultBranchId + "\",\"name\":\"Full Day\",\"startTime\":\"07:00:00\",\"endTime\":\"21:00:00\"}"))
                .andExpect(status().isOk()).andReturn());

        String allocId = idOf(mockMvc.perform(post("/api/v1/allocations")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + defaultBranchId + "\",\"seatId\":\"" + seat1Id + "\",\"memberId\":\"" + memberId + "\",\"shiftId\":\"" + shiftId + "\",\"startAt\":\"2027-06-01T01:30:00Z\",\"endAt\":\"2027-07-01T15:30:00Z\"}"))
                .andExpect(status().isOk()).andReturn());

        mockMvc.perform(get("/api/v1/live-floor?branchId=" + defaultBranchId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        String transferredAllocId = idOf(mockMvc.perform(post("/api/v1/allocations/transfer")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"allocationId\":\"" + allocId + "\",\"targetSeatId\":\"" + seat2Id + "\",\"reason\":\"Closer to window\"}"))
                .andExpect(status().isOk()).andReturn());

        mockMvc.perform(post("/api/v1/allocations/" + transferredAllocId + "/release")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // 6. Reservations, Expenses, Notifications, Analytics, Audit Logs
        String resId = idOf(mockMvc.perform(post("/api/v1/reservations")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + defaultBranchId + "\",\"seatId\":\"" + seat1Id + "\",\"shiftId\":\"" + shiftId + "\",\"applicantName\":\"Meera Nair\",\"applicantMobile\":\"9822233344\"}"))
                .andExpect(status().isOk()).andReturn());
        mockMvc.perform(patch("/api/v1/reservations/" + resId + "/status")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CONFIRMED\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/reservations?branchId=" + defaultBranchId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/expenses")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + defaultBranchId + "\",\"category\":\"ELECTRICITY\",\"amount\":3200.50,\"vendorName\":\"DISCOM\",\"notes\":\"May bill\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/expenses?branchId=" + defaultBranchId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/notifications/send")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberId\":\"" + memberId + "\",\"channel\":\"IN_APP\",\"title\":\"Welcome\",\"body\":\"Seat ready\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/notifications").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/analytics/overview?branchId=" + defaultBranchId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/analytics/dashboard?branchId=" + defaultBranchId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/analytics/export.csv?branchId=" + defaultBranchId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("metric")));

        mockMvc.perform(get("/api/v1/audit-logs").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // 7. Change password, re-login, and logout
        mockMvc.perform(post("/api/v1/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"Password123!\",\"newPassword\":\"Password456!\"}"))
                .andExpect(status().isOk());

        MvcResult reLogin = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"owner@takshila.test\",\"password\":\"Password456!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String newToken = objectMapper.readTree(reLogin.getResponse().getContentAsString()).get("accessToken").asText();

        mockMvc.perform(post("/api/v1/auth/logout").header("Authorization", "Bearer " + newToken))
                .andExpect(status().isOk());
    }

    private String idOf(MvcResult res) throws Exception {
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asText();
    }
}
