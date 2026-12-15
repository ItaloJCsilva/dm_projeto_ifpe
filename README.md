# QuizArena — Quiz Multiplayer em Tempo Real

Aplicação mobile de quiz educacional em tempo real inspirada no Kahoot. Usuários criam quizzes, o host abre uma sala com PIN e os jogadores respondem às perguntas ao vivo, com pontuação por acerto e velocidade.

**Disciplina:** Programação para Dispositivos Móveis

## Stack

- **Mobile:** React Native + Expo + TypeScript + Expo Router
- **Backend:** Spring Boot 3.5 + Java 21 + Maven
- **Banco:** MySQL 8
- **Tempo real:** WebSocket + STOMP (broker simples em memória)
- **Segurança:** Spring Security + JWT (access + refresh token) + BCrypt
- **Documentação:** Swagger/OpenAPI com springdoc
- **Infra:** Docker + Docker Compose

## Estrutura do repositório

```text
.
├── backend/
│   └── quizarena-api/       # API Spring Boot
│       ├── src/main/java/
│       ├── src/main/resources/
│       ├── Dockerfile
│       └── docker-compose.yml
├── front/
│   └── quiz/                # App Expo/React Native
└── README.md
```

## Fases do projeto

### Fase 1 — Usuários e autenticação

- Cadastro, login e refresh token
- Senhas com BCrypt
- JWT com access token e refresh token
- Endpoints de usuário autenticado

### Fase 2 — Quizzes e perguntas

- CRUD de quizzes
- CRUD de perguntas e alternativas
- Tipos de pergunta: `MULTIPLE_CHOICE` e `TRUE_FALSE`
- Tempo limite e pontuação por pergunta
- Visibilidade `PUBLIC` / `PRIVATE`
- Busca por título/descrição e paginação
- Autorização por dono (somente o criador altera/exclui)
- Relacionamentos JPA com cascade e orphanRemoval
- Estratégias para evitar N+1 (`EntityGraph` e projeções)

### Fase 3 — Partida em tempo real

- WebSocket nativo + STOMP em `/ws` (sem SockJS)
- Autenticação JWT no frame CONNECT (access token do host ou `playerToken` do jogador)
- Sala com PIN único de 6 dígitos e lobby ao vivo
- Convidados sem conta e jogadores logados (vinculados opcionalmente ao usuário)
- Fluxo do host: iniciar, avançar, finalizar e cancelar
- Cronômetro no servidor com encerramento automático da pergunta e avanço automático
- Respostas com validação de tempo, alternativa, pergunta e resposta duplicada
- Pontuação por acerto + velocidade (estilo Kahoot)
- Ranking ao vivo, ranking final e desempate determinístico
- Reconexão com snapshot completo do estado (`STATE_SYNC`)
- Dockerfile, `.dockerignore`, `.env.example` e Docker Compose com MySQL 8 + API
- Testes de integração (REST + STOMP) com H2 em memória

## Como rodar

### Docker Compose (recomendado)

O Compose sobe o MySQL 8 e a API Spring Boot:

```bash
cd backend/quizarena-api
docker compose up --build
```

- API: `http://localhost:8080`
- WebSocket/STOMP: `ws://localhost:8080/ws`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`
- MySQL: `localhost:3306` (banco `quizarena`, usuário `quizarena`, senha `quizarena123`)

Opcionalmente copie `backend/quizarena-api/.env.example` para `.env` na mesma pasta do Compose para sobrescrever credenciais, segredo JWT e tempos da partida.

Para parar:

```bash
docker compose down
```

Para remover também os dados do banco:

```bash
docker compose down -v
```

### Execução local

Pré-requisitos: Java 21 e MySQL 8 rodando em `localhost:3306` com o banco/usuário configurados em `application.properties`.

```bash
cd backend/quizarena-api

# Linux/macOS
./mvnw spring-boot:run

# Windows
mvnw.cmd spring-boot:run
```

## Autenticação

A API usa JWT no header `Authorization: Bearer <accessToken>`.

1. Crie um usuário em `POST /api/auth/register`.
2. Faça login em `POST /api/auth/login`.
3. Use o `accessToken` retornado nas demais requisições.
4. Use `POST /api/auth/refresh` com o `refreshToken` para renovar o access token.

No Swagger, clique em **Authorize** e informe o token para testar os endpoints protegidos.

## Endpoints

### Autenticação

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/api/auth/register` | Cadastro de usuário |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Renovação do access token |

### Usuários

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/api/users/me` | Dados do usuário autenticado |
| GET | `/api/users/{id}` | Buscar usuário por ID (ADMIN) |

### Quizzes

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/api/quizzes` | Criar quiz |
| GET | `/api/quizzes` | Listar quizzes públicos (busca + paginação) |
| GET | `/api/quizzes/mine` | Listar meus quizzes (busca + visibilidade + paginação) |
| GET | `/api/quizzes/{id}` | Detalhar quiz com perguntas e opções |
| PUT | `/api/quizzes/{id}` | Atualizar quiz (dono) |
| DELETE | `/api/quizzes/{id}` | Excluir quiz (dono) |

Parâmetros de listagem: `search`, `page` (inicia em 0), `size` (1–50), `sort` (`createdAt`, `updatedAt`, `title`) e `direction` (`asc`/`desc`). Em `/mine` também existe `visibility` (`PUBLIC`/`PRIVATE`). Valores de enum são aceitos sem diferenciar maiúsculas de minúsculas.

### Perguntas

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/api/quizzes/{quizId}/questions` | Adicionar pergunta (dono) |
| GET | `/api/quizzes/{quizId}/questions` | Listar perguntas (dono) |
| GET | `/api/quizzes/{quizId}/questions/{questionId}` | Detalhar pergunta (dono) |
| PUT | `/api/quizzes/{quizId}/questions/{questionId}` | Atualizar pergunta (dono) |
| DELETE | `/api/quizzes/{quizId}/questions/{questionId}` | Excluir pergunta (dono) |
| PUT | `/api/quizzes/{quizId}/questions/reorder` | Reordenar perguntas (dono) |

### Partidas (salas)

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/api/rooms` | Criar sala para um quiz (somente o dono do quiz) |
| GET | `/api/rooms/mine` | Listar salas criadas pelo host autenticado |
| GET | `/api/rooms/{pin}` | Detalhar sala, status e jogadores |
| POST | `/api/rooms/{pin}/join` | Entrar na sala como convidado ou usuário logado (público) |
| GET | `/api/rooms/{pin}/ranking` | Ranking atual ou final da sala |

Regras das salas:

- O PIN tem 6 dígitos e é único. A sala nasce em `LOBBY`.
- `POST /api/rooms/{pin}/join` aceita `{ "displayName": "..." }` (2 a 30 caracteres, único na sala sem diferenciar maiúsculas).
- Sem token, o participante é um **convidado** (`guest: true`). Com `Authorization: Bearer <accessToken>` válido, o participante é vinculado ao usuário (e o mesmo usuário reentra na mesma sala com o mesmo participante).
- O join retorna `playerToken` (JWT de jogador), usado **apenas** no CONNECT do WebSocket. Ele não autentica endpoints REST.
- Novos jogadores só entram no lobby; reconexões usam o `playerToken` já emitido (ou novo join autenticado do mesmo usuário).
- Enquanto houver sala ativa para um quiz, alterações/exclusão do quiz e de suas perguntas são bloqueadas.

## Exemplos

### Criar quiz

```json
{
  "title": "Fundamentos de Programação",
  "description": "Quiz de revisão para a turma de ADS",
  "visibility": "PUBLIC"
}
```

### Criar pergunta

```json
{
  "text": "Qual estrutura de dados segue o princípio FIFO?",
  "type": "MULTIPLE_CHOICE",
  "timeLimitSeconds": 20,
  "points": 1000,
  "options": [
    { "text": "Pilha", "correct": false },
    { "text": "Fila", "correct": true },
    { "text": "Árvore", "correct": false },
    { "text": "Grafo", "correct": false }
  ]
}
```

### Reordenar perguntas

```json
{
  "questionIds": [3, 1, 2]
}
```

### Criar sala (host)

`POST /api/rooms` com `Authorization: Bearer <accessToken>`:

```json
{
  "quizId": 1
}
```

Resposta `201 Created`:

```json
{
  "pin": "482910",
  "quizId": 1,
  "quizTitle": "Fundamentos de Programação",
  "hostUsername": "italo",
  "status": "LOBBY",
  "currentQuestionIndex": -1,
  "totalQuestions": 2,
  "participantCount": 0,
  "players": []
}
```

### Entrar na sala como convidado

`POST /api/rooms/482910/join` (sem token):

```json
{
  "displayName": "Maria"
}
```

Resposta `200 OK`:

```json
{
  "pin": "482910",
  "participantId": 7,
  "displayName": "Maria",
  "guest": true,
  "playerToken": "<jwt>",
  "tokenType": "Bearer",
  "expiresIn": 43200000,
  "room": { "pin": "482910", "status": "LOBBY", "participantCount": 1, "players": [] }
}
```

## Regras de negócio

- Todo quiz pertence a um único dono (usuário autenticado que o criou).
- A visibilidade padrão de um novo quiz é `PRIVATE`.
- Somente o dono pode atualizar/excluir o quiz e gerenciar suas perguntas.
- `MULTIPLE_CHOICE`: de 2 a 6 alternativas, exatamente uma correta.
- `TRUE_FALSE`: exatamente 2 alternativas, exatamente uma correta.
- `timeLimitSeconds`: 5 a 120 segundos (padrão 20).
- `points`: 100 a 2000 (padrão 1000).
- Alternativas não podem ter textos duplicados.
- Em quizzes públicos consultados por outros usuários, o campo `correct` das alternativas é omitido.
- Excluir um quiz remove em cascata suas perguntas e alternativas.

## Tempo real — WebSocket + STOMP

### Conexão e autenticação

- Endpoint WebSocket nativo (sem SockJS): `ws://localhost:8080/ws`.
- O frame STOMP `CONNECT` precisa do header nativo `Authorization: Bearer <token>`.
- O **host** (e usuários logados) usam o `accessToken` da API. O **jogador/convidado** usa o `playerToken` retornado por `POST /api/rooms/{pin}/join`.
- Token ausente, inválido, expirado ou de tipo errado (ex.: refresh token) é rejeitado com frame `ERROR` e a conexão é encerrada.
- Token de jogador só é aceito no WebSocket; token de acesso não é aceito como token de jogador e vice-versa.
- Inscrições (`SUBSCRIBE`) são autorizadas por sala: o jogador só assina o tópico da própria sala; o usuário logado precisa ser host ou participante da sala.
- Envios (`SEND`) de clientes só são aceitos para destinos `/app/**`; não é possível publicar diretamente em `/topic/**`.
- Comandos de host (`/host/**`) exigem que o usuário autenticado seja o host da sala.

### Destinos STOMP

**Cliente → servidor** (prefixo `/app`):

| Destino | Quem envia | Payload | Efeito |
|---|---|---|---|
| `/app/rooms/{pin}/sync` | host ou jogador | vazio/`{}` | Envia `STATE_SYNC` para `/user/queue/room` |
| `/app/rooms/{pin}/answer` | jogador | `{ "optionId": 12, "questionId": 3 }` (`questionId` opcional) | Registra resposta na pergunta ativa |
| `/app/rooms/{pin}/host/start` | host | vazio/`{}` | Inicia a partida no lobby |
| `/app/rooms/{pin}/host/next` | host | vazio/`{}` | Encerra a pergunta ativa (skip) ou avança do resultado |
| `/app/rooms/{pin}/host/finish` | host | vazio/`{}` | Finaliza a partida imediatamente |
| `/app/rooms/{pin}/host/cancel` | host | vazio/`{}` | Cancela a sala (somente no lobby) |

**Servidor → clientes**:

| Destino | Conteúdo |
|---|---|
| `/topic/rooms/{pin}` | Eventos públicos da sala (todos os inscritos) |
| `/user/queue/room` | Eventos privados: `STATE_SYNC` e `ANSWER_ACCEPTED` |
| `/user/queue/errors` | Erros de negócio/validação: `{ "type": "ERROR", "data": { "code": "...", "message": "..." } }` |

Todas as mensagens do servidor usam o envelope:

```json
{
  "type": "QUESTION_STARTED",
  "pin": "482910",
  "timestamp": "2026-12-15T18:00:00Z",
  "data": { }
}
```

### Tipos de evento (`type`)

| Evento | Onde | `data` |
|---|---|---|
| `LOBBY_UPDATED` | tópico | `{ pin, status, participantCount, players: [{ id, displayName, guest, connected, score, correctAnswers, totalResponseTimeMs }] }` |
| `GAME_STARTED` | tópico | `{ pin, quizTitle, totalQuestions, startedAt }` |
| `QUESTION_STARTED` | tópico | `{ question: { id, text, type, timeLimitSeconds, points, index, totalQuestions, options: [{ id, text, position }] }, startedAt, endsAt, serverTime, remainingMs }` (sem gabarito) |
| `ANSWER_COUNT_UPDATED` | tópico | `{ questionId, questionIndex, answeredCount, totalPlayers }` |
| `QUESTION_ENDED` | tópico | `{ questionId, questionIndex, correctOptionId, correctOptionPosition, totalPlayers, totalAnswered, answerDistribution: [{ optionId, position, correct, count }], results: [{ participantId, displayName, guest, answered, selectedOptionId, correct, responseTimeMs, pointsEarned, totalScore, rank }] }` |
| `RANKING_UPDATED` | tópico | `{ pin, status, generatedAt, entries: [{ rank, participantId, displayName, guest, score, correctAnswers, totalResponseTimeMs, connected }] }` |
| `GAME_FINISHED` | tópico | `{ pin, quizTitle, finishedAt, totalQuestions, ranking: [...] }` |
| `ROOM_CANCELLED` | tópico | `{ pin, cancelledAt }` |
| `PLAYER_CONNECTION_UPDATED` | tópico | `{ participantId, displayName, connected }` (durante a partida) |
| `STATE_SYNC` | `/user/queue/room` | Snapshot completo: status, quiz, pergunta atual (se houver), `remainingMs`, `answeredCount`, sua resposta, último resultado (`lastResult`), jogadores, ranking e `yourParticipantId` |
| `ANSWER_ACCEPTED` | `/user/queue/room` | `{ questionId, questionIndex, optionId, answeredAt, answeredCount, totalPlayers }` |
| `ERROR` | `/user/queue/errors` | `{ code, message }` (ex.: `ANSWER_TOO_LATE`, `ALREADY_ANSWERED`, `INVALID_OPTION`, `QUESTION_NOT_ACTIVE`, `FORBIDDEN`, `INVALID_STATE`) |

### Fluxo da partida

1. O host cria o quiz/perguntas e abre a sala com `POST /api/rooms`.
2. Os jogadores entram com `POST /api/rooms/{pin}/join` e conectam no WebSocket com o `playerToken`.
3. O host conecta com o `accessToken` e inicia com `/app/rooms/{pin}/host/start`.
4. A cada pergunta o servidor transmite `QUESTION_STARTED` (sem o gabarito) e agenda o fim em `timeLimitSeconds`.
5. Os jogadores enviam respostas em `/app/rooms/{pin}/answer`. A pergunta termina quando todos respondem ou quando o tempo acaba.
6. O servidor publica `QUESTION_ENDED` (com gabarito, distribuição e resultado por jogador) e `RANKING_UPDATED`.
7. Após `reveal-duration-ms` o servidor avança para a próxima pergunta automaticamente (`auto-advance=true`) ou encerra com `GAME_FINISHED`. O host pode antecipar com `/host/next` ou encerrar com `/host/finish`.
8. Em caso de queda, o cliente reconecta com o mesmo `playerToken` e envia `/app/rooms/{pin}/sync` para receber `STATE_SYNC`.

Observações:

- Salas em `LOBBY` podem ser canceladas pelo host com `/host/cancel` (`ROOM_CANCELLED`).
- Jogadores novos só entram enquanto a sala está em `LOBBY`; durante a partida apenas reconexões.
- O status `connected` do participante é atualizado em `LOBBY` (`LOBBY_UPDATED`) e durante a partida (`PLAYER_CONNECTION_UPDATED`).
- Ao subir a aplicação, salas em andamento de uma execução anterior são canceladas (os cronômetros ficam em memória).
- Com `auto-advance=false`, o avanço após o resultado fica exclusivamente a cargo do host via `/host/next`.

### Pontuação e ranking

- Apenas respostas corretas pontuam.
- Pontos = `round(points * (1 - 0.5 * tempoResposta / tempoLimite))`, ou seja, entre 50% e 100% dos pontos da pergunta, proporcionalmente à velocidade (respostas fora do limite são recusadas com `ANSWER_TOO_LATE`).
- Cada jogador responde no máximo uma vez por pergunta (`ALREADY_ANSWERED`).
- Critérios de desempate do ranking: maior `score`, maior `correctAnswers`, menor `totalResponseTimeMs` (soma dos tempos das respostas corretas), menor `joinedAt` e menor `id`.

### Configurações

| Propriedade | Padrão | Descrição |
|---|---|---|
| `quizarena.game.reveal-duration-ms` | `7000` | Tempo de exibição do resultado antes do avanço automático |
| `quizarena.game.auto-advance` | `true` | Avança automaticamente após o resultado |
| `quizarena.game.player-token-expiration-ms` | `43200000` | Validade do `playerToken` (12 horas) |
| `quizarena.websocket.allowed-origins` | `*` | Origens permitidas no handshake WebSocket (separadas por vírgula) |

### Testes

Os testes de integração sobem o contexto com H2 em memória e cobrem REST + STOMP (lobby, início, respostas, pontuação, ranking, reconexão, cronômetro, autenticação e auto-avanço):

```bash
cd backend/quizarena-api
./mvnw test
```

## Decisões de JPA e N+1

- `Quiz.owner` é `LAZY` e carregado com `@EntityGraph` nas consultas de detalhe.
- `Question.options` é `LAZY` e carregado com `@EntityGraph` em queries dedicadas, evitando uma consulta por pergunta.
- A listagem de quizzes usa projeção (`QuizSummaryProjection`) com `COUNT` em subquery, sem carregar a coleção `questions`.
- O detalhe do quiz faz duas consultas: quiz + dono e perguntas + alternativas.
- `spring.jpa.open-in-view=false` evita carregamento lazy acidental na camada web.
- `hibernate.default_batch_fetch_size=50` é uma rede de segurança para coleções lazy.

## Observações

- Os testes de integração usam H2 em modo MySQL; o MySQL 8 real não foi executado no ambiente do agente porque não há daemon Docker disponível.
- O broker STOMP é simples e em memória (adequado para uma instância da API); cronômetros também ficam em memória.
- Salas com PIN, pontuação e ranking são persistidos nas tabelas `game_rooms`, `room_participants` e `player_answers`.
