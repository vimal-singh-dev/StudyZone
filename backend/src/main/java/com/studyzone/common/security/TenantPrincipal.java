package com.studyzone.common.security;

import java.util.UUID;

public record TenantPrincipal(
        UUID userId,
        UUID tenantId,
        UUID branchId,
        String email,
        String role
) {}
