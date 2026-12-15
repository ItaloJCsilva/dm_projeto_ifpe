package com.quizarena.quizarena_api;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.quizarena.quizarena_api.entity.Question;
import com.quizarena.quizarena_api.repository.QuestionRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.*;
import org.springframework.messaging.converter.MappingJackson2MessageConverter;
import org.springframework.messaging.simp.stomp.*;
import org.springframework.messaging.converter.DefaultContentTypeResolver;
import org.springframework.util.MimeTypeUtils;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

import java.lang.reflect.Type;
import java.util.*;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class RealtimeGameIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate rest;

    @Autowired
    private QuestionRepository questionRepository;

    private WebSocketStompClient stompClient;
    private ObjectMapper testMapper;
    private final List<StompSession> sessions = new ArrayList<>();

    record TestQuiz(long quizId, long questionId, long correctOptionId, long wrongOptionId) {}

    @BeforeEach
    void setUp() {
        testMapper = new ObjectMapper()
                .registerModule(new JavaTimeModule())
                .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);
        stompClient = new WebSocketStompClient(new StandardWebSocketClient());
        MappingJackson2MessageConverter converter = new MappingJackson2MessageConverter();
        converter.setObjectMapper(testMapper);
        DefaultContentTypeResolver resolver = new DefaultContentTypeResolver();
        resolver.setDefaultMimeType(MimeTypeUtils.APPLICATION_JSON);
        converter.setContentTypeResolver(resolver);
        stompClient.setMessageConverter(converter);
    }

    @AfterEach
    void tearDown() {
        for (StompSession session : sessions) {
            if (session.isConnected()) {
                session.disconnect();
            }
        }
        sessions.clear();
        stompClient.stop();
    }

    private String register(String username) {
        Map<String, Object> body = Map.of(
                "username", username,
                "email", username + "@test.com",
                "password", "Password123!",
                "fullName", "Player " + username);
        ResponseEntity<JsonNode> response = rest.postForEntity("/api/auth/register", body, JsonNode.class);
        assertEquals(HttpStatus.OK, response.getStatusCode(), String.valueOf(response.getBody()));
        return response.getBody().get("accessToken").asText();
    }

    private HttpHeaders authHeaders(String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        headers.setContentType(MediaType.APPLICATION_JSON);
        return headers;
    }

    private TestQuiz createQuizWithQuestion(String token, int timeLimitSeconds, int points) {
        Map<String, Object> quizBody = Map.of(
                "title", "Quiz de teste",
                "description", "Quiz criado no teste de integração",
                "visibility", "PRIVATE");
        ResponseEntity<JsonNode> quizResponse = rest.exchange("/api/quizzes", HttpMethod.POST,
                new HttpEntity<>(quizBody, authHeaders(token)), JsonNode.class);
        assertEquals(HttpStatus.CREATED, quizResponse.getStatusCode(), String.valueOf(quizResponse.getBody()));
        long quizId = quizResponse.getBody().get("id").asLong();

        Map<String, Object> questionBody = Map.of(
                "text", "Qual é a resposta correta?",
                "type", "MULTIPLE_CHOICE",
                "timeLimitSeconds", timeLimitSeconds,
                "points", points,
                "options", List.of(
                        Map.of("text", "Errada A", "correct", false),
                        Map.of("text", "Correta B", "correct", true),
                        Map.of("text", "Errada C", "correct", false)));
        ResponseEntity<JsonNode> questionResponse = rest.exchange(
                "/api/quizzes/" + quizId + "/questions", HttpMethod.POST,
                new HttpEntity<>(questionBody, authHeaders(token)), JsonNode.class);
        assertEquals(HttpStatus.CREATED, questionResponse.getStatusCode(), String.valueOf(questionResponse.getBody()));
        JsonNode question = questionResponse.getBody();
        long correctOptionId = -1;
        long wrongOptionId = -1;
        for (JsonNode option : question.get("options")) {
            if (option.get("correct").asBoolean()) {
                correctOptionId = option.get("id").asLong();
            } else if (wrongOptionId == -1) {
                wrongOptionId = option.get("id").asLong();
            }
        }
        return new TestQuiz(quizId, question.get("id").asLong(), correctOptionId, wrongOptionId);
    }

    private String createRoom(String hostToken, long quizId) {
        ResponseEntity<JsonNode> response = rest.exchange("/api/rooms", HttpMethod.POST,
                new HttpEntity<>(Map.of("quizId", quizId), authHeaders(hostToken)), JsonNode.class);
        assertEquals(HttpStatus.CREATED, response.getStatusCode(), String.valueOf(response.getBody()));
        return response.getBody().get("pin").asText();
    }

    private JsonNode joinGuest(String pin, String displayName) {
        ResponseEntity<JsonNode> response = rest.postForEntity(
                "/api/rooms/" + pin + "/join", Map.of("displayName", displayName), JsonNode.class);
        assertEquals(HttpStatus.OK, response.getStatusCode(), String.valueOf(response.getBody()));
        return response.getBody();
    }

    private StompSession connect(String token) throws Exception {
        StompHeaders connectHeaders = new StompHeaders();
        connectHeaders.add("Authorization", "Bearer " + token);
        StompSession session = stompClient.connectAsync(
                "ws://localhost:" + port + "/ws",
                new WebSocketHttpHeaders(),
                connectHeaders,
                new StompSessionHandlerAdapter() {})
                .get(5, TimeUnit.SECONDS);
        sessions.add(session);
        return session;
    }

    private void send(StompSession session, String destination, Object payload) {
        StompHeaders headers = new StompHeaders();
        headers.setDestination(destination);
        headers.add("content-type", "application/json");
        session.send(headers, payload == null ? Map.of() : payload);
    }

    private static class Collector {
        final BlockingQueue<JsonNode> queue = new LinkedBlockingQueue<>();

        StompSession.Subscription subscribe(StompSession session, String destination) {
            return session.subscribe(destination, new StompFrameHandler() {
                @Override
                public Type getPayloadType(StompHeaders headers) {
                    return JsonNode.class;
                }

                @Override
                public void handleFrame(StompHeaders headers, Object payload) {
                    queue.add((JsonNode) payload);
                }
            });
        }

        JsonNode awaitType(String type, long timeoutMs) throws InterruptedException {
            long deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMs);
            while (true) {
                long remaining = deadline - System.nanoTime();
                if (remaining <= 0) {
                    throw new AssertionError("Timeout aguardando evento " + type + ". Fila restante: " + queue);
                }
                JsonNode message = queue.poll(remaining, TimeUnit.NANOSECONDS);
                if (message != null && type.equals(message.path("type").asText())) {
                    return message;
                }
            }
        }
    }

    @Test
    void fullGameFlowScoresAndRankingForGuest() throws Exception {
        String hostToken = register("host_flow");
        TestQuiz quiz = createQuizWithQuestion(hostToken, 20, 1000);
        String pin = createRoom(hostToken, quiz.quizId());
        JsonNode guest = joinGuest(pin, "Alice");
        long guestId = guest.get("participantId").asLong();
        String guestToken = guest.get("playerToken").asText();
        assertTrue(guest.get("guest").asBoolean());

        StompSession hostSession = connect(hostToken);
        StompSession guestSession = connect(guestToken);

        Collector hostTopic = new Collector();
        Collector guestTopic = new Collector();
        Collector guestPrivate = new Collector();
        Collector guestErrors = new Collector();
        hostTopic.subscribe(hostSession, "/topic/rooms/" + pin);
        guestTopic.subscribe(guestSession, "/topic/rooms/" + pin);
        guestPrivate.subscribe(guestSession, "/user/queue/room");
        guestErrors.subscribe(guestSession, "/user/queue/errors");

        send(guestSession, "/app/rooms/" + pin + "/sync", null);
        JsonNode sync = guestPrivate.awaitType("STATE_SYNC", 3000);
        assertEquals("LOBBY", sync.at("/data/status").asText());
        assertEquals(1, sync.at("/data/participantCount").asInt());
        assertEquals(guestId, sync.at("/data/yourParticipantId").asLong());

        send(hostSession, "/app/rooms/" + pin + "/host/start", null);

        JsonNode startedEvent = hostTopic.awaitType("GAME_STARTED", 3000);
        assertEquals(pin, startedEvent.path("pin").asText());
        JsonNode questionEvent = hostTopic.awaitType("QUESTION_STARTED", 3000);
        JsonNode questionData = questionEvent.path("data");
        assertEquals(quiz.questionId(), questionData.at("/question/id").asLong());
        assertEquals(0, questionData.at("/question/index").asInt());
        assertEquals(20, questionData.at("/question/timeLimitSeconds").asInt());
        assertTrue(questionData.at("/question/options").get(0).path("correct").isMissingNode());
        assertTrue(questionData.path("remainingMs").asLong() > 0);

        send(guestSession, "/app/rooms/" + pin + "/answer",
                Map.of("optionId", quiz.correctOptionId(), "questionId", quiz.questionId()));

        JsonNode accepted = guestPrivate.awaitType("ANSWER_ACCEPTED", 3000);
        assertEquals(1, accepted.at("/data/answeredCount").asInt());
        assertEquals(1, accepted.at("/data/totalPlayers").asInt());
        assertTrue(guestErrors.queue.isEmpty());

        JsonNode ended = guestTopic.awaitType("QUESTION_ENDED", 3000);
        assertEquals(quiz.correctOptionId(), ended.at("/data/correctOptionId").asLong());
        JsonNode result = ended.at("/data/results").get(0);
        assertTrue(result.path("correct").asBoolean());
        assertEquals(guestId, result.path("participantId").asLong());
        int earned = result.path("pointsEarned").asInt();
        assertTrue(earned >= 500 && earned <= 1000, "Pontuação inesperada: " + earned);

        JsonNode rankingEvent = guestTopic.awaitType("RANKING_UPDATED", 3000);
        assertEquals(guestId, rankingEvent.at("/data/entries/0/participantId").asLong());
        assertEquals(earned, rankingEvent.at("/data/entries/0/score").asInt());
        assertEquals(1, rankingEvent.at("/data/entries/0/rank").asInt());

        JsonNode finished = hostTopic.awaitType("GAME_FINISHED", 3000);
        assertEquals(guestId, finished.at("/data/ranking/0/participantId").asLong());
        assertEquals(earned, finished.at("/data/ranking/0/score").asInt());
        assertEquals(1, finished.at("/data/ranking/0/correctAnswers").asInt());
    }

    @Test
    void reconnectionSyncDuplicateAnswerAndRankingWithTwoGuests() throws Exception {
        String hostToken = register("host_reconnect");
        TestQuiz quiz = createQuizWithQuestion(hostToken, 30, 1000);
        String pin = createRoom(hostToken, quiz.quizId());
        JsonNode alice = joinGuest(pin, "Alice");
        JsonNode bob = joinGuest(pin, "Bob");
        long aliceId = alice.get("participantId").asLong();
        long bobId = bob.get("participantId").asLong();
        String aliceToken = alice.get("playerToken").asText();
        String bobToken = bob.get("playerToken").asText();

        StompSession hostSession = connect(hostToken);
        Collector hostTopic = new Collector();
        hostTopic.subscribe(hostSession, "/topic/rooms/" + pin);

        StompSession bobSession = connect(bobToken);
        send(bobSession, "/app/rooms/" + pin + "/sync", null);
        // Reconnect ainda no lobby com o mesmo playerToken.
        StompSession bobLobbySync = connect(bobToken);
        Collector bobLobbyPrivate = new Collector();
        bobLobbyPrivate.subscribe(bobLobbySync, "/user/queue/room");
        send(bobLobbySync, "/app/rooms/" + pin + "/sync", null);
        JsonNode lobbySync = bobLobbyPrivate.awaitType("STATE_SYNC", 3000);
        assertEquals("LOBBY", lobbySync.at("/data/status").asText());
        assertEquals(bobId, lobbySync.at("/data/yourParticipantId").asLong());

        StompSession aliceSession = connect(aliceToken);
        Collector aliceTopic = new Collector();
        Collector alicePrivate = new Collector();
        Collector aliceErrors = new Collector();
        aliceTopic.subscribe(aliceSession, "/topic/rooms/" + pin);
        alicePrivate.subscribe(aliceSession, "/user/queue/room");
        aliceErrors.subscribe(aliceSession, "/user/queue/errors");

        // Jogador não pode executar comando de host.
        send(aliceSession, "/app/rooms/" + pin + "/host/start", null);
        JsonNode forbidden = aliceErrors.awaitType("ERROR", 3000);
        assertEquals("FORBIDDEN", forbidden.at("/data/code").asText());

        send(hostSession, "/app/rooms/" + pin + "/host/start", null);
        JsonNode questionEvent = aliceTopic.awaitType("QUESTION_STARTED", 3000);
        long questionId = questionEvent.at("/data/question/id").asLong();

        send(aliceSession, "/app/rooms/" + pin + "/answer",
                Map.of("optionId", quiz.correctOptionId(), "questionId", questionId));
        JsonNode aliceAccepted = alicePrivate.awaitType("ANSWER_ACCEPTED", 3000);
        assertEquals(1, aliceAccepted.at("/data/answeredCount").asInt());
        assertEquals(2, aliceAccepted.at("/data/totalPlayers").asInt());
        JsonNode countOne = aliceTopic.awaitType("ANSWER_COUNT_UPDATED", 3000);
        assertEquals(1, countOne.at("/data/answeredCount").asInt());

        // Resposta duplicada na mesma pergunta é rejeitada.
        send(aliceSession, "/app/rooms/" + pin + "/answer",
                Map.of("optionId", quiz.correctOptionId(), "questionId", questionId));
        JsonNode duplicate = aliceErrors.awaitType("ERROR", 3000);
        assertEquals("ALREADY_ANSWERED", duplicate.at("/data/code").asText());

        // Bob cai durante a pergunta e reconecta com o mesmo token.
        bobSession.disconnect();
        StompSession bobReconnected = connect(bobToken);
        Collector bobPrivate = new Collector();
        Collector bobTopic = new Collector();
        bobPrivate.subscribe(bobReconnected, "/user/queue/room");
        bobTopic.subscribe(bobReconnected, "/topic/rooms/" + pin);
        send(bobReconnected, "/app/rooms/" + pin + "/sync", null);
        JsonNode midGameSync = bobPrivate.awaitType("STATE_SYNC", 3000);
        assertEquals("QUESTION_ACTIVE", midGameSync.at("/data/status").asText());
        assertEquals(questionId, midGameSync.at("/data/question/id").asLong());
        assertEquals(1, midGameSync.at("/data/answeredCount").asInt());
        assertTrue(midGameSync.at("/data/yourAnswer").isNull());
        assertTrue(midGameSync.at("/data/remainingMs").asLong() > 0);
        assertEquals(bobId, midGameSync.at("/data/yourParticipantId").asLong());

        send(bobReconnected, "/app/rooms/" + pin + "/answer",
                Map.of("optionId", quiz.wrongOptionId(), "questionId", questionId));
        JsonNode bobAccepted = bobPrivate.awaitType("ANSWER_ACCEPTED", 3000);
        assertEquals(2, bobAccepted.at("/data/answeredCount").asInt());

        JsonNode ended = hostTopic.awaitType("QUESTION_ENDED", 3000);
        assertEquals(quiz.correctOptionId(), ended.at("/data/correctOptionId").asLong());
        assertEquals(2, ended.at("/data/totalAnswered").asInt());
        JsonNode results = ended.at("/data/results");
        JsonNode aliceResult = null;
        JsonNode bobResult = null;
        for (JsonNode result : results) {
            if (result.path("participantId").asLong() == aliceId) aliceResult = result;
            if (result.path("participantId").asLong() == bobId) bobResult = result;
        }
        assertNotNull(aliceResult);
        assertNotNull(bobResult);
        assertTrue(aliceResult.path("correct").asBoolean());
        assertFalse(bobResult.path("correct").asBoolean());
        assertEquals(0, bobResult.path("pointsEarned").asInt());
        assertTrue(aliceResult.path("pointsEarned").asInt() >= 500);
        assertEquals(1, aliceResult.path("rank").asInt());
        assertEquals(2, bobResult.path("rank").asInt());

        JsonNode finished = hostTopic.awaitType("GAME_FINISHED", 3000);
        assertEquals(aliceId, finished.at("/data/ranking/0/participantId").asLong());
        assertEquals(bobId, finished.at("/data/ranking/1/participantId").asLong());

        ResponseEntity<JsonNode> rankingResponse = rest.exchange(
                "/api/rooms/" + pin + "/ranking", HttpMethod.GET,
                new HttpEntity<>(authHeaders(hostToken)), JsonNode.class);
        assertEquals(HttpStatus.OK, rankingResponse.getStatusCode());
        assertEquals(aliceId, rankingResponse.getBody().at("/entries/0/participantId").asLong());
        assertEquals(aliceResult.path("pointsEarned").asInt(),
                rankingResponse.getBody().at("/entries/0/score").asInt());

        // Reconexão após o fim recebe o estado final.
        if (bobReconnected.isConnected()) {
            bobReconnected.disconnect();
        }
        StompSession afterFinish = connect(bobToken);
        Collector afterFinishPrivate = new Collector();
        afterFinishPrivate.subscribe(afterFinish, "/user/queue/room");
        send(afterFinish, "/app/rooms/" + pin + "/sync", null);
        JsonNode finishedSync = afterFinishPrivate.awaitType("STATE_SYNC", 3000);
        assertEquals("FINISHED", finishedSync.at("/data/status").asText());
        assertEquals(aliceId, finishedSync.at("/data/ranking/0/participantId").asLong());
        assertEquals(bobId, finishedSync.at("/data/yourParticipantId").asLong());
    }

    @Test
    void serverTimerEndsQuestionAndFinishesGameWithoutAnswers() throws Exception {
        String hostToken = register("host_timer");
        TestQuiz quiz = createQuizWithQuestion(hostToken, 5, 500);
        Question question = questionRepository.findById(quiz.questionId()).orElseThrow();
        question.setTimeLimitSeconds(1);
        question.touch();
        questionRepository.saveAndFlush(question);

        String pin = createRoom(hostToken, quiz.quizId());
        JsonNode guest = joinGuest(pin, "TimerGuest");
        long guestId = guest.get("participantId").asLong();

        StompSession hostSession = connect(hostToken);
        Collector hostTopic = new Collector();
        hostTopic.subscribe(hostSession, "/topic/rooms/" + pin);
        StompSession guestSession = connect(guest.get("playerToken").asText());
        Collector guestTopic = new Collector();
        Collector guestPrivate = new Collector();
        guestTopic.subscribe(guestSession, "/topic/rooms/" + pin);
        guestPrivate.subscribe(guestSession, "/user/queue/room");
        send(guestSession, "/app/rooms/" + pin + "/sync", null);
        guestPrivate.awaitType("STATE_SYNC", 3000);

        send(hostSession, "/app/rooms/" + pin + "/host/start", null);
        hostTopic.awaitType("QUESTION_STARTED", 3000);
        long start = System.currentTimeMillis();
        JsonNode ended = hostTopic.awaitType("QUESTION_ENDED", 4000);
        long elapsed = System.currentTimeMillis() - start;
        assertTrue(elapsed >= 700, "Pergunta encerrou cedo demais: " + elapsed + "ms");
        assertEquals(0, ended.at("/data/totalAnswered").asInt());
        JsonNode result = ended.at("/data/results").get(0);
        assertFalse(result.path("answered").asBoolean());
        assertEquals(0, result.path("pointsEarned").asInt());

        JsonNode finished = guestTopic.awaitType("GAME_FINISHED", 3000);
        assertEquals(guestId, finished.at("/data/ranking/0/participantId").asLong());
        assertEquals(0, finished.at("/data/ranking/0/score").asInt());
    }

    @Test
    void webSocketConnectRequiresValidTokenAndPlayerTokenIsNotApiAccessToken() throws Exception {
        StompHeaders invalidHeaders = new StompHeaders();
        invalidHeaders.add("Authorization", "Bearer token-invalido");
        CompletableFuture<StompSession> invalidFuture = stompClient.connectAsync(
                "ws://localhost:" + port + "/ws", new WebSocketHttpHeaders(),
                invalidHeaders, new StompSessionHandlerAdapter() {});
        assertThrows(ExecutionException.class, () -> invalidFuture.get(5, TimeUnit.SECONDS));

        CompletableFuture<StompSession> noAuthFuture = stompClient.connectAsync(
                "ws://localhost:" + port + "/ws", new WebSocketHttpHeaders(),
                new StompHeaders(), new StompSessionHandlerAdapter() {});
        assertThrows(ExecutionException.class, () -> noAuthFuture.get(5, TimeUnit.SECONDS));

        String hostToken = register("host_auth");
        TestQuiz quiz = createQuizWithQuestion(hostToken, 20, 1000);
        String pin = createRoom(hostToken, quiz.quizId());
        JsonNode guest = joinGuest(pin, "AuthGuest");
        String playerToken = guest.get("playerToken").asText();

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(playerToken);
        ResponseEntity<JsonNode> response = rest.exchange(
                "/api/rooms/mine", HttpMethod.GET, new HttpEntity<>(headers), JsonNode.class);
        assertTrue(response.getStatusCode().is4xxClientError(),
                "playerToken não deveria autenticar na API REST: " + response.getStatusCode());
    }

    @Test
    void autoAdvanceMovesToSecondQuestionAndHostCanFinishEarly() throws Exception {
        String hostToken = register("host_multi");
        TestQuiz quiz = createQuizWithQuestion(hostToken, 20, 1000);
        Map<String, Object> secondBody = Map.of(
                "text", "Segunda pergunta?",
                "type", "TRUE_FALSE",
                "timeLimitSeconds", 20,
                "points", 800,
                "options", List.of(
                        Map.of("text", "Verdadeiro", "correct", true),
                        Map.of("text", "Falso", "correct", false)));
        ResponseEntity<JsonNode> secondResponse = rest.exchange(
                "/api/quizzes/" + quiz.quizId() + "/questions", HttpMethod.POST,
                new HttpEntity<>(secondBody, authHeaders(hostToken)), JsonNode.class);
        assertEquals(HttpStatus.CREATED, secondResponse.getStatusCode(), String.valueOf(secondResponse.getBody()));
        long secondQuestionId = secondResponse.getBody().get("id").asLong();

        String pin = createRoom(hostToken, quiz.quizId());
        JsonNode guest = joinGuest(pin, "MultiGuest");
        long guestId = guest.get("participantId").asLong();

        StompSession hostSession = connect(hostToken);
        Collector hostTopic = new Collector();
        hostTopic.subscribe(hostSession, "/topic/rooms/" + pin);
        StompSession guestSession = connect(guest.get("playerToken").asText());
        Collector guestPrivate = new Collector();
        guestPrivate.subscribe(guestSession, "/user/queue/room");
        send(guestSession, "/app/rooms/" + pin + "/sync", null);
        guestPrivate.awaitType("STATE_SYNC", 3000);

        send(hostSession, "/app/rooms/" + pin + "/host/start", null);
        JsonNode firstQuestion = hostTopic.awaitType("QUESTION_STARTED", 3000);
        assertEquals(0, firstQuestion.at("/data/question/index").asInt());

        send(guestSession, "/app/rooms/" + pin + "/answer",
                Map.of("optionId", quiz.correctOptionId(), "questionId", quiz.questionId()));
        hostTopic.awaitType("QUESTION_ENDED", 3000);

        JsonNode secondQuestion = hostTopic.awaitType("QUESTION_STARTED", 3000);
        assertEquals(1, secondQuestion.at("/data/question/index").asInt());
        assertEquals(secondQuestionId, secondQuestion.at("/data/question/id").asLong());

        send(hostSession, "/app/rooms/" + pin + "/host/finish", null);
        JsonNode finished = hostTopic.awaitType("GAME_FINISHED", 3000);
        assertEquals(2, finished.at("/data/totalQuestions").asInt());
        assertEquals(guestId, finished.at("/data/ranking/0/participantId").asLong());

        ResponseEntity<JsonNode> roomResponse = rest.exchange("/api/rooms/" + pin, HttpMethod.GET,
                new HttpEntity<>(authHeaders(hostToken)), JsonNode.class);
        assertEquals(HttpStatus.OK, roomResponse.getStatusCode());
        assertEquals("FINISHED", roomResponse.getBody().get("status").asText());
    }
}
