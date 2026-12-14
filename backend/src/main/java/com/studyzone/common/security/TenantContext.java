package com.studyzone.common.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.UUID;

public final class TenantContext {
    private TenantContext() {}

    public static TenantPrincipal current() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof TenantPrincipal principal) {
            return principal;
        }
        throw new IllegalStateException("No authenticated tenant principal in context");
    }

    public static UUID tenantId() {
        return current().tenantId();
    }

    public static UUID userId() {
        return current().userId();
    }

    public static UUID branchId() {
        return current().branchId();
    }
}
