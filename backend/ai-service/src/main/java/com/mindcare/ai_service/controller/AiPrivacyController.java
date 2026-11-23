package com.mindcare.ai_service.controller;

import com.mindcare.ai_service.dto.AiConversationResponse;
import com.mindcare.ai_service.dto.ApiResponse;
import com.mindcare.ai_service.security.AuthenticatedUser;
import com.mindcare.ai_service.service.AiConversationService;
import com.mindcare.ai_service.service.AiChatConsentService;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai/privacy")
@RequiredArgsConstructor
public class AiPrivacyController {
    private final AiConversationService conversationService;
    private final AiChatConsentService consentService;

    @GetMapping("/chat-consent")
    public ApiResponse<AiChatConsentService.AiChatConsentStatus> consentStatus(
            @AuthenticationPrincipal AuthenticatedUser user) {
        return ApiResponse.success("Trạng thái đồng ý sử dụng AI", consentService.status(user.userId()));
    }

    @org.springframework.web.bind.annotation.PostMapping("/chat-consent")
    public ApiResponse<AiChatConsentService.AiChatConsentStatus> acceptConsent(
            @AuthenticationPrincipal AuthenticatedUser user) {
        return ApiResponse.success("Đã ghi nhận đồng ý sử dụng AI", consentService.accept(user.userId()));
    }

    @GetMapping("/export")
    public ApiResponse<AiDataExport> export(@AuthenticationPrincipal AuthenticatedUser user) {
        return ApiResponse.success(
                "Dữ liệu AI của bạn",
                new AiDataExport(Instant.now(), conversationService.exportAll(user.userId())));
    }

    @DeleteMapping("/data")
    public ApiResponse<DeleteResult> delete(@AuthenticationPrincipal AuthenticatedUser user) {
        return ApiResponse.success(
                "Đã xóa dữ liệu AI",
                new DeleteResult(conversationService.deleteAll(user.userId())));
    }

    public record AiDataExport(Instant exportedAt, List<AiConversationResponse> conversations) {}
    public record DeleteResult(long deletedConversations) {}
}
