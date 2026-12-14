package com.studyzone.modules.cards;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.studyzone.common.exception.ResourceNotFoundException;
import com.studyzone.common.security.TenantContext;
import com.studyzone.modules.members.Member;
import com.studyzone.modules.members.MemberRepository;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
public class CardService {
    private final MembershipCardRepository cardRepository;
    private final MemberRepository memberRepository;

    public CardService(MembershipCardRepository cardRepository, MemberRepository memberRepository) {
        this.cardRepository = cardRepository;
        this.memberRepository = memberRepository;
    }

    public List<MembershipCard> listByMember(UUID memberId) {
        return cardRepository.findByTenantIdAndMemberIdOrderByIssuedAtDesc(TenantContext.tenantId(), memberId);
    }

    @Transactional
    public IssuedCardDto issueCard(UUID memberId, Integer validDays) {
        UUID tenantId = TenantContext.tenantId();
        Member member = memberRepository.findByIdAndTenantId(memberId, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));

        // Revoke previous active cards
        cardRepository.findByTenantIdAndMemberIdOrderByIssuedAtDesc(tenantId, memberId).stream()
                .filter(c -> "ACTIVE".equals(c.getStatus()))
                .forEach(c -> {
                    c.setStatus("REVOKED");
                    c.setRevokedAt(Instant.now());
                    cardRepository.save(c);
                });

        String rawToken = "SZCARD:" + UUID.randomUUID() + ":" + UUID.randomUUID().toString().substring(0, 8);
        long seq = cardRepository.countByTenantId(tenantId) + 1;

        MembershipCard card = new MembershipCard();
        card.setTenantId(tenantId);
        card.setMemberId(member.getId());
        card.setCardNumber(String.format("CARD-%05d", seq));
        card.setQrTokenHash(sha256(rawToken));
        card.setStatus("ACTIVE");
        card.setExpiresAt(Instant.now().plus(validDays != null ? validDays : 30, ChronoUnit.DAYS));
        card = cardRepository.save(card);

        return new IssuedCardDto(card.getId(), card.getCardNumber(), rawToken, card.getExpiresAt(), card.getStatus());
    }

    @Transactional
    public MembershipCard revoke(UUID cardId) {
        MembershipCard card = cardRepository.findByIdAndTenantId(cardId, TenantContext.tenantId())
                .orElseThrow(() -> new ResourceNotFoundException("Card not found"));
        card.setStatus("REVOKED");
        card.setRevokedAt(Instant.now());
        return cardRepository.save(card);
    }

    public byte[] renderQrPng(String rawToken) {
        try {
            QRCodeWriter writer = new QRCodeWriter();
            BitMatrix matrix = writer.encode(rawToken, BarcodeFormat.QR_CODE, 220, 220);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(matrix, "PNG", out);
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate QR code", e);
        }
    }

    public byte[] renderCr80Pdf(UUID cardId, String rawToken) {
        UUID tenantId = TenantContext.tenantId();
        MembershipCard card = cardRepository.findByIdAndTenantId(cardId, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Card not found"));
        Member member = memberRepository.findByIdAndTenantId(card.getMemberId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));

        // CR80 dimensions in points: 85.6mm x 53.98mm -> ~242.65 x 153.01 pt
        PDRectangle cr80 = new PDRectangle(242.65f, 153.01f);
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage front = new PDPage(cr80);
            doc.addPage(front);
            try (PDPageContentStream cs = new PDPageContentStream(doc, front)) {
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 11);
                cs.newLineAtOffset(14, 128);
                cs.showText("STUDYZONE MEMBER CARD");
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 9);
                cs.newLineAtOffset(0, -22);
                cs.showText("Name: " + member.getFullName());
                cs.newLineAtOffset(0, -15);
                cs.showText("Member ID: " + member.getMemberCode());
                cs.newLineAtOffset(0, -15);
                cs.showText("Card No: " + card.getCardNumber());
                cs.newLineAtOffset(0, -15);
                cs.showText("Valid Until: " + card.getExpiresAt().toString().substring(0, 10));
                cs.endText();

                if (rawToken != null && !rawToken.isBlank()) {
                    byte[] qrBytes = renderQrPng(rawToken);
                    PDImageXObject qrImg = PDImageXObject.createFromByteArray(doc, qrBytes, "qr");
                    cs.drawImage(qrImg, 165, 22, 64, 64);
                }
            }
            doc.save(out);
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate CR80 PDF", e);
        }
    }

    public static String sha256(String raw) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    public record IssuedCardDto(UUID cardId, String cardNumber, String qrToken, Instant expiresAt, String status) {}
}

@RestController
@RequestMapping("/api/v1/cards")
class CardController {
    private final CardService cardService;

    CardController(CardService cardService) {
        this.cardService = cardService;
    }

    @GetMapping
    public List<MembershipCard> list(@RequestParam UUID memberId) {
        return cardService.listByMember(memberId);
    }

    @PostMapping("/issue")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','RECEPTIONIST')")
    public CardService.IssuedCardDto issue(@RequestBody IssueCardReq req) {
        return cardService.issueCard(req.memberId(), req.validDays());
    }

    @PostMapping("/{id}/revoke")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public MembershipCard revoke(@PathVariable UUID id) {
        return cardService.revoke(id);
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> pdf(@PathVariable UUID id, @RequestParam(required = false) String token) {
        byte[] pdf = cardService.renderCr80Pdf(id, token);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=card-" + id + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    record IssueCardReq(UUID memberId, Integer validDays) {}
}
