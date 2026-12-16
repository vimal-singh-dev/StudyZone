package com.studyzone.modules.identity;

import com.studyzone.common.exception.BusinessRuleException;
import com.studyzone.common.exception.ConflictException;
import com.studyzone.common.exception.ResourceNotFoundException;
import com.studyzone.common.security.TenantContext;
import com.studyzone.common.security.TenantPrincipal;
import com.studyzone.modules.branches.Branch;
import com.studyzone.modules.branches.BranchRepository;
import com.studyzone.modules.tenancy.Tenant;
import com.studyzone.modules.tenancy.TenantRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
public class AuthService {

    public static final String REFRESH_COOKIE = "sz_refresh";
    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int MAX_RESET_ATTEMPTS = 5;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final TenantRepository tenantRepository;
    private final BranchRepository branchRepository;
    private final UserRepository userRepository;
    private final UserSessionRepository sessionRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final PasswordResetEmailSender resetEmailSender;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final boolean cookieSecure;
    private final String cookieSameSite;

    public AuthService(
            TenantRepository tenantRepository,
            BranchRepository branchRepository,
            UserRepository userRepository,
            UserSessionRepository sessionRepository,
            PasswordResetTokenRepository resetTokenRepository,
            PasswordResetEmailSender resetEmailSender,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            @Value("${studyzone.security.cookie-secure:false}") boolean cookieSecure,
            @Value("${studyzone.security.cookie-same-site:Lax}") String cookieSameSite) {
        this.tenantRepository = tenantRepository;
        this.branchRepository = branchRepository;
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.resetEmailSender = resetEmailSender;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.cookieSecure = cookieSecure;
        this.cookieSameSite = cookieSameSite;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req, HttpServletRequest httpReq, HttpServletResponse httpRes) {
        String normalizedEmail = req.email().trim().toLowerCase();
        if (!userRepository.findByEmailIgnoreCase(normalizedEmail).isEmpty()) {
            throw new ConflictException("An account with email " + normalizedEmail + " already exists");
        }
        String slug = req.businessName().toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        if (slug.isBlank()) slug = "library-" + UUID.randomUUID().toString().substring(0, 6);
        if (tenantRepository.existsBySlug(slug)) {
            slug = slug + "-" + UUID.randomUUID().toString().substring(0, 4);
        }

        Tenant tenant = new Tenant();
        tenant.setName(req.businessName().trim());
        tenant.setSlug(slug);
        tenant.setContactEmail(req.email().trim().toLowerCase());
        tenant.setContactPhone(req.phone());
        tenant = tenantRepository.save(tenant);

        Branch branch = new Branch();
        branch.setTenantId(tenant.getId());
        branch.setName(req.branchName() != null && !req.branchName().isBlank() ? req.branchName().trim() : "Main Branch");
        branch.setCode("MAIN");
        branch.setEmail(tenant.getContactEmail());
        branch.setPhone(req.phone());
        branch = branchRepository.save(branch);

        User owner = new User();
        owner.setTenantId(tenant.getId());
        owner.setBranchId(branch.getId());
        owner.setFullName(req.fullName().trim());
        owner.setEmail(req.email().trim().toLowerCase());
        owner.setPhone(req.phone());
        owner.setPasswordHash(passwordEncoder.encode(req.password()));
        owner.setRole(Role.BUSINESS_OWNER);
        owner.setEmailVerified(true);
        owner = userRepository.save(owner);

        return issueTokens(owner, tenant, httpReq, httpRes);
    }

    @Transactional(noRollbackFor = BadCredentialsException.class)
    public AuthResponse login(LoginRequest req, HttpServletRequest httpReq, HttpServletResponse httpRes) {
        List<User> candidates = userRepository.findByEmailIgnoreCase(req.email().trim());
        User user = candidates.stream().findFirst()
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

        if (!"ACTIVE".equals(user.getStatus())) {
            throw new BadCredentialsException("Account is not active");
        }
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(Instant.now())) {
            throw new BadCredentialsException("Account temporarily locked due to repeated failed attempts");
        }
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            int attempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(attempts);
            if (attempts >= MAX_FAILED_ATTEMPTS) {
                user.setLockedUntil(Instant.now().plus(15, ChronoUnit.MINUTES));
            }
            userRepository.save(user);
            throw new BadCredentialsException("Invalid email or password");
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        Tenant tenant = tenantRepository.findById(user.getTenantId())
                .orElseThrow(() -> new ResourceNotFoundException("Tenant not found"));
        return issueTokens(user, tenant, httpReq, httpRes);
    }

    @Transactional
    public AuthResponse refresh(String rawRefreshToken, HttpServletRequest httpReq, HttpServletResponse httpRes) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new BadCredentialsException("Missing refresh token");
        }
        UserSession session = sessionRepository.findByRefreshTokenHashAndRevokedFalse(sha256(rawRefreshToken))
                .orElseThrow(() -> new BadCredentialsException("Invalid or revoked refresh token"));
        if (session.getExpiresAt().isBefore(Instant.now())) {
            session.setRevoked(true);
            sessionRepository.save(session);
            throw new BadCredentialsException("Refresh token expired");
        }
        session.setRevoked(true);
        sessionRepository.save(session);

        User user = userRepository.findById(session.getUserId())
                .orElseThrow(() -> new BadCredentialsException("User not found"));
        Tenant tenant = tenantRepository.findById(user.getTenantId())
                .orElseThrow(() -> new ResourceNotFoundException("Tenant not found"));
        return issueTokens(user, tenant, httpReq, httpRes);
    }

    @Transactional
    public void logout(String rawRefreshToken, HttpServletResponse httpRes) {
        if (rawRefreshToken != null && !rawRefreshToken.isBlank()) {
            sessionRepository.findByRefreshTokenHashAndRevokedFalse(sha256(rawRefreshToken))
                    .ifPresent(s -> {
                        s.setRevoked(true);
                        sessionRepository.save(s);
                    });
        }
        clearCookie(httpRes, JwtAuthenticationFilter.ACCESS_COOKIE);
        clearCookie(httpRes, REFRESH_COOKIE);
    }

    public UserProfileDto me() {
        TenantPrincipal p = TenantContext.current();
        User u = userRepository.findByIdAndTenantId(p.userId(), p.tenantId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Tenant t = tenantRepository.findById(p.tenantId())
                .orElseThrow(() -> new ResourceNotFoundException("Tenant not found"));
        return new UserProfileDto(u.getId(), u.getTenantId(), u.getBranchId(), u.getFullName(), u.getEmail(),
                u.getRole().name(), t.getName(), t.getCurrency(), t.getTimezone());
    }

    @Transactional
    public void changePassword(ChangePasswordRequest req) {
        TenantPrincipal p = TenantContext.current();
        User u = userRepository.findByIdAndTenantId(p.userId(), p.tenantId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (!passwordEncoder.matches(req.currentPassword(), u.getPasswordHash())) {
            throw new BusinessRuleException("Current password is incorrect");
        }
        u.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(u);
        sessionRepository.deleteByUserId(u.getId());
    }

    @Transactional
    public MessageResponse forgotPassword(ForgotPasswordRequest req) {
        String email = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email).stream()
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("No registered account found with this email address"));
        if (!"ACTIVE".equals(user.getStatus())) {
            throw new BusinessRuleException("Account is not active. Contact your workspace administrator.");
        }

        var existing = resetTokenRepository.findByUserIdAndUsedFalse(user.getId());
        existing.forEach(t -> t.setUsed(true));
        if (!existing.isEmpty()) {
            resetTokenRepository.saveAll(existing);
        }
        String code = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
        PasswordResetToken token = new PasswordResetToken();
        token.setTenantId(user.getTenantId());
        token.setUserId(user.getId());
        token.setCodeHash(sha256(code));
        token.setExpiresAt(Instant.now().plus(15, ChronoUnit.MINUTES));
        resetTokenRepository.save(token);

        resetEmailSender.sendResetCode(user.getEmail(), user.getFullName(), code);
        return new MessageResponse("A 6-digit verification code has been sent to " + user.getEmail() + ".");
    }

    @Transactional(noRollbackFor = BadCredentialsException.class)
    public MessageResponse resetPassword(ResetPasswordRequest req) {
        String email = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email).stream().findFirst()
                .orElseThrow(() -> new BadCredentialsException("Invalid or expired verification code"));
        if (!"ACTIVE".equals(user.getStatus())) {
            throw new BadCredentialsException("Account is not active");
        }

        PasswordResetToken token = resetTokenRepository
                .findFirstByUserIdAndUsedFalseAndExpiresAtAfterOrderByCreatedAtDesc(user.getId(), Instant.now())
                .orElseThrow(() -> new BadCredentialsException("Invalid or expired verification code"));

        if (token.getAttempts() >= MAX_RESET_ATTEMPTS) {
            token.setUsed(true);
            resetTokenRepository.save(token);
            throw new BadCredentialsException("Verification code locked due to too many attempts; request a new code");
        }

        if (!sha256(req.code().trim()).equals(token.getCodeHash())) {
            int nextAttempts = token.getAttempts() + 1;
            token.setAttempts(nextAttempts);
            if (nextAttempts >= MAX_RESET_ATTEMPTS) {
                token.setUsed(true);
            }
            resetTokenRepository.save(token);
            throw new BadCredentialsException("Invalid or expired verification code");
        }

        token.setUsed(true);
        resetTokenRepository.save(token);

        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);
        sessionRepository.deleteByUserId(user.getId());

        return new MessageResponse("Password has been reset successfully. You can now sign in.");
    }

    @Transactional
    public StaffDto inviteStaff(InviteStaffRequest req) {
        UUID tenantId = TenantContext.tenantId();
        if (userRepository.findByTenantIdAndEmailIgnoreCase(tenantId, req.email().trim()).isPresent()) {
            throw new ConflictException("User already exists in this workspace");
        }
        if (req.role() == Role.PLATFORM_SUPER_ADMIN) {
            throw new BusinessRuleException("Cannot invite platform super administrator");
        }
        User u = new User();
        u.setTenantId(tenantId);
        u.setBranchId(req.branchId());
        u.setFullName(req.fullName().trim());
        u.setEmail(req.email().trim().toLowerCase());
        u.setPhone(req.phone());
        u.setPasswordHash(passwordEncoder.encode(req.temporaryPassword()));
        u.setRole(req.role());
        u.setEmailVerified(true);
        u = userRepository.save(u);
        return StaffDto.from(u);
    }

    public List<StaffDto> listStaff() {
        return userRepository.findByTenantIdOrderByCreatedAtDesc(TenantContext.tenantId())
                .stream().map(StaffDto::from).toList();
    }

    private AuthResponse issueTokens(User user, Tenant tenant, HttpServletRequest httpReq, HttpServletResponse httpRes) {
        String accessToken = jwtService.generateAccessToken(user);
        String rawRefresh = UUID.randomUUID() + "-" + UUID.randomUUID();

        UserSession session = new UserSession();
        session.setTenantId(user.getTenantId());
        session.setUserId(user.getId());
        session.setRefreshTokenHash(sha256(rawRefresh));
        session.setIpAddress(httpReq != null ? httpReq.getRemoteAddr() : null);
        session.setUserAgent(httpReq != null ? httpReq.getHeader("User-Agent") : null);
        session.setExpiresAt(Instant.now().plusSeconds(jwtService.getRefreshExpirySeconds()));
        sessionRepository.save(session);

        setCookie(httpRes, JwtAuthenticationFilter.ACCESS_COOKIE, accessToken, jwtService.getAccessExpirySeconds());
        setCookie(httpRes, REFRESH_COOKIE, rawRefresh, jwtService.getRefreshExpirySeconds());

        UserProfileDto profile = new UserProfileDto(user.getId(), user.getTenantId(), user.getBranchId(),
                user.getFullName(), user.getEmail(), user.getRole().name(),
                tenant.getName(), tenant.getCurrency(), tenant.getTimezone());
        return new AuthResponse(accessToken, profile);
    }

    private void setCookie(HttpServletResponse res, String name, String value, long maxAge) {
        ResponseCookie cookie = ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/")
                .maxAge(maxAge)
                .build();
        res.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearCookie(HttpServletResponse res, String name) {
        ResponseCookie cookie = ResponseCookie.from(name, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/")
                .maxAge(0)
                .build();
        res.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private String sha256(String raw) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    public record RegisterRequest(
            @NotBlank String businessName,
            String branchName,
            @NotBlank String fullName,
            @NotBlank @Email @Pattern(regexp = "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$", message = "Enter a valid email address with a domain") String email,
            @Pattern(regexp = "^$|^(\\+91[\\-\\s]?)?[6-9]\\d{9}$|^\\+[1-9]\\d{7,14}$", message = "Enter a valid 10-digit mobile number or +E.164 number") String phone,
            @NotBlank @Size(min = 8, max = 100) String password
    ) {}

    public record LoginRequest(
            @NotBlank @Email @Pattern(regexp = "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$", message = "Enter a valid email address") String email,
            @NotBlank String password
    ) {}

    public record ChangePasswordRequest(@NotBlank String currentPassword, @NotBlank @Size(min = 8) String newPassword) {}

    public record ForgotPasswordRequest(
            @NotBlank @Email @Pattern(regexp = "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$", message = "Enter a valid email address") String email
    ) {}

    public record ResetPasswordRequest(
            @NotBlank @Email @Pattern(regexp = "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$", message = "Enter a valid email address") String email,
            @NotBlank @Pattern(regexp = "^\\d{6}$", message = "Enter the 6-digit verification code") String code,
            @NotBlank @Size(min = 8, max = 100) String newPassword
    ) {}

    public record MessageResponse(String message) {}

    public record InviteStaffRequest(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            String phone,
            UUID branchId,
            Role role,
            @NotBlank @Size(min = 8) String temporaryPassword
    ) {}

    public record UserProfileDto(UUID id, UUID tenantId, UUID branchId, String fullName, String email,
                                 String role, String tenantName, String currency, String timezone) {}

    public record AuthResponse(String accessToken, UserProfileDto user) {}

    public record StaffDto(UUID id, UUID branchId, String fullName, String email, String phone, String role, String status) {
        static StaffDto from(User u) {
            return new StaffDto(u.getId(), u.getBranchId(), u.getFullName(), u.getEmail(), u.getPhone(),
                    u.getRole().name(), u.getStatus());
        }
    }
}

@RestController
@RequestMapping("/api/v1/auth")
class AuthController {
    private final AuthService authService;

    AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public AuthService.AuthResponse register(@Valid @RequestBody AuthService.RegisterRequest req,
                                             HttpServletRequest httpReq, HttpServletResponse httpRes) {
        return authService.register(req, httpReq, httpRes);
    }

    @PostMapping("/login")
    public AuthService.AuthResponse login(@Valid @RequestBody AuthService.LoginRequest req,
                                          HttpServletRequest httpReq, HttpServletResponse httpRes) {
        return authService.login(req, httpReq, httpRes);
    }

    @PostMapping("/refresh")
    public AuthService.AuthResponse refresh(@CookieValue(name = AuthService.REFRESH_COOKIE, required = false) String token,
                                            HttpServletRequest httpReq, HttpServletResponse httpRes) {
        return authService.refresh(token, httpReq, httpRes);
    }

    @PostMapping("/logout")
    public void logout(@CookieValue(name = AuthService.REFRESH_COOKIE, required = false) String token,
                       HttpServletResponse httpRes) {
        authService.logout(token, httpRes);
    }

    @GetMapping("/me")
    public AuthService.UserProfileDto me() {
        return authService.me();
    }

    @PostMapping("/change-password")
    public void changePassword(@Valid @RequestBody AuthService.ChangePasswordRequest req) {
        authService.changePassword(req);
    }

    @PostMapping("/forgot-password")
    public AuthService.MessageResponse forgotPassword(@Valid @RequestBody AuthService.ForgotPasswordRequest req) {
        return authService.forgotPassword(req);
    }

    @PostMapping("/reset-password")
    public AuthService.MessageResponse resetPassword(@Valid @RequestBody AuthService.ResetPasswordRequest req) {
        return authService.resetPassword(req);
    }
}

@RestController
@RequestMapping("/api/v1/users")
class UserController {
    private final AuthService authService;

    UserController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','PLATFORM_SUPER_ADMIN')")
    public List<AuthService.StaffDto> list() {
        return authService.listStaff();
    }

    @PostMapping("/invite")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public AuthService.StaffDto invite(@Valid @RequestBody AuthService.InviteStaffRequest req) {
        return authService.inviteStaff(req);
    }
}
