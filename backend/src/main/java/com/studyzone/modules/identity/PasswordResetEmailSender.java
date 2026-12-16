package com.studyzone.modules.identity;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class PasswordResetEmailSender {
    private static final Logger log = LoggerFactory.getLogger(PasswordResetEmailSender.class);

    private final JavaMailSender mailSender;
    private final String mailHost;
    private final String fromAddress;
    private final String providerMode;

    public PasswordResetEmailSender(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${studyzone.mail.from:noreply@studyzone.app}") String fromAddress,
            @Value("${studyzone.notifications.provider:MOCK}") String providerMode) {
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.mailHost = mailHost;
        this.fromAddress = fromAddress;
        this.providerMode = providerMode;
    }

    public void sendResetCode(String toEmail, String fullName, String code) {
        if (mailSender == null || mailHost == null || mailHost.isBlank() || "MOCK".equalsIgnoreCase(providerMode)) {
            // Never transmit real emails in MOCK/dev/test mode or without SMTP configured
            log.info("Password reset verification code generated for {} (delivery skipped: provider={}, smtpConfigured={})",
                    toEmail, providerMode, mailHost != null && !mailHost.isBlank());
            return;
        }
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
    }
}
