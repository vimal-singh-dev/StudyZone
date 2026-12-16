package com.studyzone.modules.identity;

import com.studyzone.common.exception.BusinessRuleException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class PasswordResetEmailSender {
    private static final Logger log = LoggerFactory.getLogger(PasswordResetEmailSender.class);

    private final JavaMailSender mailSender;
    private final String mailHost;
    private final String fromAddress;
    private final boolean mockEnabled;

    public PasswordResetEmailSender(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${studyzone.mail.from:noreply@studyzone.app}") String fromAddress,
            @Value("${studyzone.mail.mock-enabled:false}") boolean mockEnabled) {
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.mailHost = mailHost;
        this.fromAddress = fromAddress;
        this.mockEnabled = mockEnabled;
    }

    public void sendResetCode(String toEmail, String fullName, String code) {
        boolean smtpConfigured = mailSender != null && mailHost != null && !mailHost.isBlank();
        if (!smtpConfigured) {
            if (mockEnabled) {
                log.info("Mock email mode active: verification code generated for {}", toEmail);
                return;
            }
            throw new BusinessRuleException(
                    "Email verification service is not configured on the server (missing SPRING_MAIL_HOST / SMTP credentials)."
            );
        }

        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(fromAddress);
            msg.setTo(toEmail);
            msg.setSubject("StudyZone Password Reset Verification Code");
            msg.setText("""
                    Hello %s,

                    Use the verification code below to reset your StudyZone Management System password:

                    Verification Code: %s

                    This code expires in 15 minutes. If you did not request a password reset, you can safely ignore this email.
                    """.formatted(fullName, code));
            mailSender.send(msg);
            log.info("Sent password reset verification email to {}", toEmail);
        } catch (MailException ex) {
            log.error("Failed to send password reset email to {}: {}", toEmail, ex.getMessage());
            throw new BusinessRuleException("Failed to send verification email. Please verify server SMTP credentials.");
        }
    }
}
