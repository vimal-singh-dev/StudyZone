package com.studyzone.modules.notifications;

import com.studyzone.common.security.TenantContext;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class NotificationService {
    private static final int[] DEFAULT_OFFSET_DAYS = {-7, -3, -1, 0, 1, 3, 7};
    private final NotificationRepository notificationRepository;
    private final String providerMode;

    public NotificationService(NotificationRepository notificationRepository,
                               @Value("${studyzone.notifications.provider:MOCK}") String providerMode) {
        this.notificationRepository = notificationRepository;
        this.providerMode = providerMode;
    }

    public List<Notification> list() {
        return notificationRepository.findByTenantIdOrderByCreatedAtDesc(TenantContext.tenantId());
    }

    @Transactional
    public Notification sendImmediate(UUID memberId, String channel, String title, String body) {
        Notification n = new Notification();
        n.setTenantId(TenantContext.tenantId());
        n.setMemberId(memberId);
        n.setChannel(channel != null ? channel : "IN_APP");
        n.setTitle(title);
        n.setBody(body);
        n.setScheduledFor(Instant.now());
        // Never send real external messages in MOCK/dev mode
        n.setStatus("MOCK".equalsIgnoreCase(providerMode) ? "SENT_MOCK" : "SENT");
        n.setSentAt(Instant.now());
        return notificationRepository.save(n);
    }

    @Transactional
    public List<Notification> scheduleFeeReminders(UUID memberId, Instant dueAt, String memberName) {
        UUID tenantId = TenantContext.tenantId();
        return java.util.Arrays.stream(DEFAULT_OFFSET_DAYS).mapToObj(offset -> {
            Notification n = new Notification();
            n.setTenantId(tenantId);
            n.setMemberId(memberId);
            n.setChannel("IN_APP");
            n.setTitle("Fee Reminder");
            n.setBody("Dear " + memberName + ", your study space fee is due on " + dueAt.toString().substring(0, 10));
            n.setScheduledFor(dueAt.plus(offset, ChronoUnit.DAYS));
            n.setStatus("PENDING");
            return notificationRepository.save(n);
        }).toList();
    }

    @Transactional
    public int cancelPendingForMember(UUID memberId) {
        var pending = notificationRepository.findByTenantIdAndMemberIdAndStatus(TenantContext.tenantId(), memberId, "PENDING");
        pending.forEach(n -> n.setStatus("CANCELLED"));
        notificationRepository.saveAll(pending);
        return pending.size();
    }
}

@RestController
@RequestMapping("/api/v1/notifications")
class NotificationController {
    private final NotificationService notificationService;

    NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<Notification> list() {
        return notificationService.list();
    }

    @PostMapping("/send")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','RECEPTIONIST')")
    public Notification send(@RequestBody SendReq req) {
        return notificationService.sendImmediate(req.memberId(), req.channel(), req.title(), req.body());
    }

    record SendReq(UUID memberId, String channel, String title, String body) {}
}
