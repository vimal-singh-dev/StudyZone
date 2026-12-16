package com.studyzone.modules.scheduling;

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
class SchedulingAndAllocationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void shiftSharingOverlapRejectionAndAtomicSwap() throws Exception {
        // 1. Register tenant
        MvcResult reg = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "businessName": "Sankalp Library",
                                  "fullName": "Manager One",
                                  "email": "mgr@sankalp.test",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode regJson = objectMapper.readTree(reg.getResponse().getContentAsString());
        String token = regJson.get("accessToken").asText();
        String branchId = regJson.get("user").get("branchId").asText();

        // 2. Create Building -> Floor -> Room -> Publish FloorPlan with 2 seats (A-01, A-02)
        String bldId = idOf(mockMvc.perform(post("/api/v1/workspace/buildings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + branchId + "\",\"name\":\"Main\"}")).andExpect(status().isOk()).andReturn());
        String flrId = idOf(mockMvc.perform(post("/api/v1/workspace/floors")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"buildingId\":\"" + bldId + "\",\"name\":\"Floor 1\",\"levelNumber\":1}")).andExpect(status().isOk()).andReturn());
        String roomId = idOf(mockMvc.perform(post("/api/v1/workspace/rooms")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"floorId\":\"" + flrId + "\",\"name\":\"Hall A\"}")).andExpect(status().isOk()).andReturn());

        String elements = "[{\\\"id\\\":\\\"1\\\",\\\"type\\\":\\\"DESK\\\",\\\"label\\\":\\\"A-01\\\",\\\"x\\\":40,\\\"y\\\":40,\\\"width\\\":56,\\\"height\\\":48,\\\"rotation\\\":0},{\\\"id\\\":\\\"2\\\",\\\"type\\\":\\\"DESK\\\",\\\"label\\\":\\\"A-02\\\",\\\"x\\\":120,\\\"y\\\":40,\\\"width\\\":56,\\\"height\\\":48,\\\"rotation\\\":0}]";
        String fpId = idOf(mockMvc.perform(post("/api/v1/floor-plans/draft")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"roomId\":\"" + roomId + "\",\"elementsJson\":\"" + elements + "\"}")).andExpect(status().isOk()).andReturn());
        mockMvc.perform(post("/api/v1/floor-plans/" + fpId + "/publish")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        MvcResult seatsRes = mockMvc.perform(get("/api/v1/seats?roomId=" + roomId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode seats = objectMapper.readTree(seatsRes.getResponse().getContentAsString());
        String seat1Id = seats.get(0).get("id").asText();
        String seat2Id = seats.get(1).get("id").asText();

        // 3. Create Morning (06:00-14:00) & Evening (14:00-22:00) shifts
        String morningId = idOf(mockMvc.perform(post("/api/v1/shifts")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + branchId + "\",\"name\":\"Morning\",\"startTime\":\"06:00:00\",\"endTime\":\"14:00:00\"}")).andExpect(status().isOk()).andReturn());
        String eveningId = idOf(mockMvc.perform(post("/api/v1/shifts")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + branchId + "\",\"name\":\"Evening\",\"startTime\":\"14:00:00\",\"endTime\":\"22:00:00\"}")).andExpect(status().isOk()).andReturn());

        // 4. Register 2 members
        String m1Id = idOf(mockMvc.perform(post("/api/v1/members")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + branchId + "\",\"fullName\":\"Kabir\",\"mobile\":\"9000000001\"}")).andExpect(status().isOk()).andReturn());
        String m2Id = idOf(mockMvc.perform(post("/api/v1/members")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"branchId\":\"" + branchId + "\",\"fullName\":\"Ananya\",\"mobile\":\"9000000002\"}")).andExpect(status().isOk()).andReturn());

        // 5. Assign both members to Seat 1 on non-overlapping shifts -> MUST SUCCEED
        String alloc1Id = idOf(mockMvc.perform(post("/api/v1/allocations")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seatId\":\"" + seat1Id + "\",\"memberId\":\"" + m1Id + "\",\"shiftId\":\"" + morningId + "\",\"startAt\":\"2026-12-15T00:00:00Z\",\"endAt\":\"2027-01-15T00:00:00Z\"}")).andExpect(status().isOk()).andReturn());

        mockMvc.perform(post("/api/v1/allocations")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seatId\":\"" + seat1Id + "\",\"memberId\":\"" + m2Id + "\",\"shiftId\":\"" + eveningId + "\",\"startAt\":\"2026-12-15T00:00:00Z\",\"endAt\":\"2027-01-15T00:00:00Z\"}"))
                .andExpect(status().isOk());

        // 6. Overlapping Morning shift on Seat 1 -> MUST FAIL WITH 409 CONFLICT
        mockMvc.perform(post("/api/v1/allocations")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seatId\":\"" + seat1Id + "\",\"memberId\":\"" + m2Id + "\",\"shiftId\":\"" + morningId + "\",\"startAt\":\"2026-12-15T00:00:00Z\",\"endAt\":\"2027-01-15T00:00:00Z\"}"))
                .andExpect(status().isConflict());

        // 7. Transfer Member 1 from Seat 1 to Seat 2 -> MUST SUCCEED
        String transferredId = idOf(mockMvc.perform(post("/api/v1/allocations/transfer")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"allocationId\":\"" + alloc1Id + "\",\"targetSeatId\":\"" + seat2Id + "\",\"reason\":\"Prefers window\"}")).andExpect(status().isOk()).andReturn());

        // Release transferred allocation so Seat 2 is free for time-window sharing test
        mockMvc.perform(post("/api/v1/allocations/" + transferredId + "/release")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // 8. Assign two members to Seat 2 at different non-overlapping times (no shift) -> MUST SUCCEED
        mockMvc.perform(post("/api/v1/allocations")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seatId\":\"" + seat2Id + "\",\"memberId\":\"" + m1Id + "\",\"startAt\":\"2027-02-01T08:00:00Z\",\"endAt\":\"2027-02-01T12:00:00Z\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/allocations")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seatId\":\"" + seat2Id + "\",\"memberId\":\"" + m2Id + "\",\"startAt\":\"2027-02-01T13:00:00Z\",\"endAt\":\"2027-02-01T17:00:00Z\"}"))
                .andExpect(status().isOk());

        // Overlapping custom time window -> MUST FAIL WITH 409 CONFLICT
        mockMvc.perform(post("/api/v1/allocations")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seatId\":\"" + seat2Id + "\",\"memberId\":\"" + m2Id + "\",\"startAt\":\"2027-02-01T11:00:00Z\",\"endAt\":\"2027-02-01T15:00:00Z\"}"))
                .andExpect(status().isConflict());
    }

    private String idOf(MvcResult res) throws Exception {
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asText();
    }
}
