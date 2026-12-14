package com.studyzone.modules.notifications;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {
    List<Notification> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);
    List<Notification> findByTenantIdAndMemberIdAndStatus(UUID tenantId, UUID memberId, String status);
}
