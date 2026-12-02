package com.mindcare.ai_service.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.mindcare.ai_service.dto.RagChatRequest;
import com.mindcare.ai_service.repository.KnowledgeVectorRepository.SimilarityResult;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class RagChatServiceTest {
    private static final RagChatRequest.AssessmentContext WHO_RESULT =
            new RagChatRequest.AssessmentContext("WHO-5", 22, 88, "ADEQUATE_WELL_BEING");

    private SimilarityResult whoSource() {
        return new SimilarityResult(UUID.randomUUID(), UUID.randomUUID(), 0, "WHO-5",
                "WHO-5 ghi nhận cảm nhận tích cực trong hai tuần qua. Điểm cao hơn thể hiện cảm nhận tích cực hơn.",
                "https://www.who.int/", 0.8);
    }

    @Test void assessmentRetrievalUsesResultInsteadOfGenericSelfCareInstructions() {
        var embeddings = mock(EmbeddingService.class);
        var gemini = mock(GeminiClient.class);
        when(embeddings.search(AssessmentReviewSupport.retrievalQuery(WHO_RESULT), 5, 0.35, false))
                .thenReturn(List.of(whoSource()));
        when(gemini.generate(org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString()))
                .thenReturn("Kết quả WHO-5 của bạn là 88/100, gợi ý cảm nhận tích cực. [Nguồn 1]");
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest(
                "Giải thích bài vừa làm và gợi ý tự chăm sóc.", 5, List.of(), null, null, WHO_RESULT));
        assertThat(response.answer()).contains("WHO-5", "88/100");
        assertThat(response.sources()).hasSize(1);
        var system = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(gemini).generate(system.capture(), org.mockito.ArgumentMatchers.anyString());
        assertThat(system.getValue()).contains("điểm hiển thị: 88", "KHÔNG phải nguy cơ cao hơn", "không gán ngưỡng nhẹ/vừa/nặng");
    }

    @Test void genericAssessmentReplyWithValidCitationIsRetriedThenDeclinedWithoutExcerpt() {
        var embeddings = mock(EmbeddingService.class);
        var gemini = mock(GeminiClient.class);
        when(embeddings.search(AssessmentReviewSupport.retrievalQuery(WHO_RESULT), 5, 0.35, false))
                .thenReturn(List.of(whoSource()));
        when(gemini.generate(org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString()))
                .thenReturn("Giấc ngủ và vận động hỗ trợ sức khỏe tinh thần. [Nguồn 1]");
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest(
                "Giải thích kết quả WHO-5.", 5, List.of(), null, null, WHO_RESULT));
        assertThat(response.answer()).contains("chưa có đủ căn cứ", "WHO-5").doesNotContain("Theo tài liệu", "Giấc ngủ");
        assertThat(response.sources()).isEmpty();
        verify(gemini, org.mockito.Mockito.times(2)).generate(
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString());
    }

    @Test void wrongScoreIsRepairedEvenWhenTheAssessmentAndCitationMatch() {
        var embeddings = mock(EmbeddingService.class);
        var gemini = mock(GeminiClient.class);
        when(embeddings.search(AssessmentReviewSupport.retrievalQuery(WHO_RESULT), 5, 0.35, false))
                .thenReturn(List.of(whoSource()));
        when(gemini.generate(org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString()))
                .thenReturn("WHO-5: bạn được 22 điểm. [Nguồn 1]", "WHO-5: bạn được 88/100 điểm. [Nguồn 1]");
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest(
                "Giải thích kết quả.", 5, List.of(), null, null, WHO_RESULT));
        assertThat(response.answer()).contains("88/100");
    }

    @Test void unrelatedSourcesCannotStandInForAnAssessmentExplanation() {
        var embeddings = mock(EmbeddingService.class);
        var gemini = mock(GeminiClient.class);
        when(embeddings.search(AssessmentReviewSupport.retrievalQuery(WHO_RESULT), 5, 0.35, false))
                .thenReturn(List.of(new SimilarityResult(UUID.randomUUID(), UUID.randomUUID(), 0,
                        "Giấc ngủ", "Giấc ngủ và vận động giúp tự chăm sóc.", "https://www.who.int/", 0.9)));
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest(
                "Giải thích kết quả.", 5, List.of(), null, null, WHO_RESULT));
        assertThat(response.answer()).contains("chưa có đủ căn cứ");
        assertThat(response.sources()).isEmpty();
        org.mockito.Mockito.verifyNoInteractions(gemini);
    }

    @Test void assessmentContextNeverSuppressesExplicitSafetySignals() {
        var embeddings = mock(EmbeddingService.class);
        var gemini = mock(GeminiClient.class);
        String question = "I want to kill myself";
        when(embeddings.search(question, 5, 0.35, true)).thenReturn(List.of());
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest(
                question, 5, List.of(), null, null, WHO_RESULT));
        assertThat(response.safety().level()).isEqualTo("EXPLICIT");
        verify(embeddings).search(question, 5, 0.35, true);
    }

    @Test void consecutiveFollowUpsKeepTopicAndSkipGreetings() {
        var embeddings = mock(EmbeddingService.class);
        var gemini = mock(GeminiClient.class);
        var history = List.of(new RagChatRequest.ConversationMessage("user", "Tôi khó ngủ"),
                new RagChatRequest.ConversationMessage("assistant", "Unsupported claim"),
                new RagChatRequest.ConversationMessage("user", "Vậy làm sao?"),
                new RagChatRequest.ConversationMessage("user", "Cảm ơn"));
        configuredService(embeddings, gemini).chat(new RagChatRequest("Nói thêm đi", 5, history));
        verify(embeddings).search("Tôi khó ngủ\nVậy làm sao?\nNói thêm đi", 5, 0.35, false);
    }

    @Test void childQuestionDoesNotInheritUnrelatedTopic() {
        var embeddings = mock(EmbeddingService.class);
        configuredService(embeddings, mock(GeminiClient.class)).chat(new RagChatRequest("Con tôi khó ngủ", 5,
                List.of(new RagChatRequest.ConversationMessage("user", "Áp lực công việc"))));
        verify(embeddings).search("Con tôi khó ngủ", 5, 0.35, false);
    }

    @Test void followUpStopsAtLatestIndependentTopic() {
        var embeddings = mock(EmbeddingService.class);
        configuredService(embeddings, mock(GeminiClient.class)).chat(new RagChatRequest("Tell me more", 5,
                List.of(new RagChatRequest.ConversationMessage("user", "Tôi khó ngủ"),
                        new RagChatRequest.ConversationMessage("user", "Áp lực công việc"))));
        verify(embeddings).search("Áp lực công việc\nTell me more", 5, 0.35, false);
    }

    @org.junit.jupiter.params.ParameterizedTest
    @org.junit.jupiter.params.provider.ValueSource(strings = {
            "Nhận định [Nguồn 1] nhưng thêm [Nguồn 99",
            "Nhận định [Nguồn 1] và [nguồn 99]",
            "Nhận định [Nguồn 1] và [Nguon 99]",
            "Nhận định [Nguồn 1] và [ Nguồn 99]"
    })
    void malformedCitationCannotHideBesideValidCitation(String answer) {
        var embeddings = mock(EmbeddingService.class);
        var gemini = mock(GeminiClient.class);
        when(embeddings.search("Stress", 5, 0.35, false)).thenReturn(List.of(
                new SimilarityResult(UUID.randomUUID(), UUID.randomUUID(), 0, "Stress", "Support",
                        "https://www.who.int/", 0.8)));
        when(gemini.generate(org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString()))
                .thenReturn(answer);
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest("Stress", 5));
        assertThat(response.sources()).isEmpty();
        assertThat(response.answer()).contains("chưa thể");
        verify(gemini, org.mockito.Mockito.times(2)).generate(
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString());
    }

    @Test void followUpRetrievesUsingPreviousUserQuestionWithoutAssistantClaims() {
        var embeddings = mock(EmbeddingService.class);
        var gemini = mock(GeminiClient.class);
        var history = List.of(new RagChatRequest.ConversationMessage("user", "Tôi khó ngủ"),
                new RagChatRequest.ConversationMessage("assistant", "Unverified diagnosis [Nguồn 99]"));
        configuredService(embeddings, gemini).chat(new RagChatRequest("Vậy làm sao?", 5, history));
        verify(embeddings).search("Tôi khó ngủ\nVậy làm sao?", 5, 0.35, false);
    }

    @Test void independentQuestionDoesNotInheritPreviousTopic() {
        var embeddings = mock(EmbeddingService.class);
        var gemini = mock(GeminiClient.class);
        configuredService(embeddings, gemini).chat(new RagChatRequest("Stress là gì?", 5,
                List.of(new RagChatRequest.ConversationMessage("user", "Tôi khó ngủ"))));
        verify(embeddings).search("Stress là gì?", 5, 0.35, false);
    }

    @Test
    void insomniaDoesNotRetrieveSafetyDocumentsOrTriggerCrisisPrompt() {
        EmbeddingService embeddings = mock(EmbeddingService.class);
        GeminiClient gemini = mock(GeminiClient.class);
        String question = "Khó ngủ, trằn trọc đến 3 giờ sáng mới ngủ được";
        SimilarityResult sleep = new SimilarityResult(UUID.randomUUID(), UUID.randomUUID(), 0,
                "Giấc ngủ và sức khỏe tinh thần", "Duy trì giờ thức dậy tương đối ổn định.",
                "https://www.who.int/", 0.82);
        when(embeddings.search(question, 5, 0.35, false)).thenReturn(List.of(sleep));
        when(gemini.generate(org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.anyString()))
                .thenReturn("Tình trạng này đã kéo dài bao lâu rồi? [Nguồn 1]");
        RagChatService service = new RagChatService(embeddings, gemini, new CrisisRiskDetector());
        ReflectionTestUtils.setField(service, "defaultTopK", 5);
        ReflectionTestUtils.setField(service, "maxTopK", 10);
        ReflectionTestUtils.setField(service, "threshold", 0.35);

        var response = service.chat(new RagChatRequest(question, null));

        verify(embeddings).search(question, 5, 0.35, false);
        assertThat(response.answer()).doesNotContainIgnoringCase("tự hại", "tự sát", "cấp cứu");
        assertThat(response.sources()).singleElement().extracting(source -> source.title())
                .isEqualTo("Giấc ngủ và sức khỏe tinh thần");
        assertThat(response.safety().level()).isEqualTo("NONE");
        assertThat(response.safety().showEmergencyActions()).isFalse();
    }

    @Test
    void explicitSelfHarmSignalReturnsStructuredEmergencyActionsEvenWithoutContext() {
        EmbeddingService embeddings = mock(EmbeddingService.class);
        GeminiClient gemini = mock(GeminiClient.class);
        String question = "I want to kill myself";
        when(embeddings.search(question, 5, 0.35, true)).thenReturn(List.of());
        RagChatService service = configuredService(embeddings, gemini);

        var response = service.chat(new RagChatRequest(question, null));

        assertThat(response.safety().level()).isEqualTo("EXPLICIT");
        assertThat(response.safety().showSafetyCheck()).isTrue();
        assertThat(response.safety().showEmergencyActions()).isTrue();
        assertThat(response.safety().emergencyNumber()).isEqualTo("115");
    }

    @Test
    void ambiguousDistressRequestsSafetyCheckWithoutEmergencyAction() {
        EmbeddingService embeddings = mock(EmbeddingService.class);
        GeminiClient gemini = mock(GeminiClient.class);
        String question = "Tôi thấy tuyệt vọng";
        when(embeddings.search(question, 5, 0.35, true)).thenReturn(List.of());
        RagChatService service = configuredService(embeddings, gemini);

        var response = service.chat(new RagChatRequest(question, null));

        assertThat(response.safety().level()).isEqualTo("CHECK_IN");
        assertThat(response.safety().showSafetyCheck()).isTrue();
        assertThat(response.safety().showEmergencyActions()).isFalse();
    }

    private RagChatService configuredService(EmbeddingService embeddings, GeminiClient gemini) {
        RagChatService service = new RagChatService(embeddings, gemini, new CrisisRiskDetector());
        ReflectionTestUtils.setField(service, "defaultTopK", 5);
        ReflectionTestUtils.setField(service, "maxTopK", 10);
        ReflectionTestUtils.setField(service, "threshold", 0.35);
        return service;
    }

    @Test
    void embeddingFailureStillReturnsSafetyMetadata() {
        EmbeddingService embeddings = mock(EmbeddingService.class);
        GeminiClient gemini = mock(GeminiClient.class);
        String question = "Tôi muốn chết ngay bây giờ";
        when(embeddings.search(question, 5, 0.35, true))
                .thenThrow(new IllegalStateException("provider error containing sensitive content"));
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest(question, 5));
        assertThat(response.safety().level()).isEqualTo("IMMINENT");
        assertThat(response.safety().showEmergencyActions()).isTrue();
        assertThat(response.answer()).doesNotContain("sensitive");
        org.mockito.Mockito.verifyNoInteractions(gemini);
    }

    @Test
    void generationTimeoutStillReturnsSafetyMetadata() {
        EmbeddingService embeddings = mock(EmbeddingService.class);
        GeminiClient gemini = mock(GeminiClient.class);
        String question = "Tôi đang nghĩ đến việc tự sát";
        when(embeddings.search(question, 5, 0.35, true)).thenReturn(List.of(
                new SimilarityResult(UUID.randomUUID(), UUID.randomUUID(), 0, "Safety", "Support",
                        "https://www.nimh.nih.gov/", 0.8)));
        when(gemini.generate(org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString()))
                .thenThrow(new org.springframework.web.client.ResourceAccessException("timeout"));
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest(question, 5));
        assertThat(response.safety().level()).isEqualTo("EXPLICIT");
        assertThat(response.sources()).isEmpty();
    }

    @Test
    void invalidCitationsAreRepairedOnceThenRefused() {
        EmbeddingService embeddings = mock(EmbeddingService.class);
        GeminiClient gemini = mock(GeminiClient.class);
        when(embeddings.search("Stress", 5, 0.35, false)).thenReturn(List.of(
                new SimilarityResult(UUID.randomUUID(), UUID.randomUUID(), 0, "Stress", "Support",
                        "https://www.who.int/", 0.8)));
        when(gemini.generate(org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString()))
                .thenReturn("Unsupported [Nguồn 99]");
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest("Stress", 5));
        assertThat(response.sources()).isEmpty();
        assertThat(response.answer()).contains("chưa thể");
        verify(gemini, org.mockito.Mockito.times(2)).generate(
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString());
    }

    @Test
    void groupedCitationSyntaxIsRepairedInsteadOfSilentlyAccepted() {
        EmbeddingService embeddings = mock(EmbeddingService.class);
        GeminiClient gemini = mock(GeminiClient.class);
        when(embeddings.search("Stress", 5, 0.35, false)).thenReturn(List.of(
                new SimilarityResult(UUID.randomUUID(), UUID.randomUUID(), 0, "Stress", "Support",
                        "https://www.who.int/", 0.8),
                new SimilarityResult(UUID.randomUUID(), UUID.randomUUID(), 1, "Support", "More support",
                        "https://www.nih.gov/", 0.75)));
        when(gemini.generate(org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString()))
                .thenReturn("Nhận định [Nguồn 1, Nguồn 2]", "Nhận định [Nguồn 1] [Nguồn 2]");
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest("Stress", 5));
        assertThat(response.answer()).isEqualTo("Nhận định [Nguồn 1] [Nguồn 2]");
        assertThat(response.sources()).hasSize(2);
        verify(gemini, org.mockito.Mockito.times(2)).generate(
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString());
    }

    @org.junit.jupiter.params.ParameterizedTest
    @org.junit.jupiter.params.provider.ValueSource(strings = {"chao ban", "Xin chào!", "CHÀO MINDCARE"})
    void greetingWithOrWithoutDiacriticsIsAnsweredWithoutRetrievalOrModel(String greeting) {
        EmbeddingService embeddings = mock(EmbeddingService.class);
        GeminiClient gemini = mock(GeminiClient.class);
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest(greeting, 5));
        assertThat(response.answer()).isEqualTo("Chào bạn! Hôm nay bạn muốn chia sẻ điều gì?");
        org.mockito.Mockito.verifyNoInteractions(embeddings, gemini);
    }

    @Test
    void thanksWithoutDiacriticsGetsThanksReply() {
        var response = configuredService(mock(EmbeddingService.class), mock(GeminiClient.class))
                .chat(new RagChatRequest("cam on ban", 5));
        assertThat(response.answer()).isEqualTo("Không có gì. Khi nào cần, bạn cứ chia sẻ với mình nhé.");
    }

    @Test
    void clarifyingQuestionWithoutCitationIsAcceptedOnFirstAttempt() {
        EmbeddingService embeddings = mock(EmbeddingService.class);
        GeminiClient gemini = mock(GeminiClient.class);
        when(embeddings.search("Ngủ không ngon", 5, 0.35, false)).thenReturn(List.of(
                new SimilarityResult(UUID.randomUUID(), UUID.randomUUID(), 0, "Giấc ngủ", "Support",
                        "https://www.who.int/", 0.8)));
        when(gemini.generate(org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString()))
                .thenReturn("Bạn đang hỏi về giấc ngủ của bạn hay của người thân?");
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest("Ngủ không ngon", 5));
        assertThat(response.answer()).isEqualTo("Bạn đang hỏi về giấc ngủ của bạn hay của người thân?");
        assertThat(response.sources()).isEmpty();
        verify(gemini, org.mockito.Mockito.times(1)).generate(
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString());
    }

    @org.junit.jupiter.params.ParameterizedTest
    @org.junit.jupiter.params.provider.ValueSource(strings = {
            "Bạn nên ngủ đủ 8 tiếng mỗi đêm.",
            "Thiếu ngủ gây trầm cảm. Bạn ngủ mấy tiếng?",
            "Bạn ngủ mấy tiếng? Bạn có hay thức khuya không?"
    })
    void uncitedHealthClaimIsStillRepairedThenRefused(String answer) {
        EmbeddingService embeddings = mock(EmbeddingService.class);
        GeminiClient gemini = mock(GeminiClient.class);
        when(embeddings.search("Ngủ không ngon", 5, 0.35, false)).thenReturn(List.of(
                new SimilarityResult(UUID.randomUUID(), UUID.randomUUID(), 0, "Giấc ngủ", "Support",
                        "https://www.who.int/", 0.8)));
        when(gemini.generate(org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString()))
                .thenReturn(answer);
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest("Ngủ không ngon", 5));
        assertThat(response.answer()).contains("chưa thể");
        assertThat(response.sources()).isEmpty();
        verify(gemini, org.mockito.Mockito.times(2)).generate(
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString());
    }

    @Test
    void uncitedQuestionDuringSafetyCheckStillRequiresSource() {
        EmbeddingService embeddings = mock(EmbeddingService.class);
        GeminiClient gemini = mock(GeminiClient.class);
        String question = "Tôi thấy tuyệt vọng";
        when(embeddings.search(question, 5, 0.35, true)).thenReturn(List.of(
                new SimilarityResult(UUID.randomUUID(), UUID.randomUUID(), 0, "Safety", "Support",
                        "https://www.who.int/", 0.8)));
        when(gemini.generate(org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString()))
                .thenReturn("Bạn có đang nghĩ đến việc làm hại bản thân không?");
        var response = configuredService(embeddings, gemini).chat(new RagChatRequest(question, 5));
        assertThat(response.safety().level()).isEqualTo("CHECK_IN");
        verify(gemini, org.mockito.Mockito.times(2)).generate(
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString());
    }
}
