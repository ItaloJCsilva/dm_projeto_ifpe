# QuizArena

Quiz multiplayer em tempo real inspirado no Kahoot. O host cria um quiz, abre uma sala com PIN e os jogadores respondem às perguntas ao vivo, com pontuação por acerto e velocidade, ranking e relatórios.

**Aluno:** Italo José Cavalcante da Silva
**Instituição:** IFPE — Campus Paulista
**Disciplina:** Programação para Dispositivos Móveis

## Tecnologias

- **Mobile:** React Native + Expo (SDK 58) + TypeScript + Expo Router
- **Estado e dados:** TanStack Query, Zustand, Axios, React Hook Form + Zod, STOMP
- **Backend:** Spring Boot 3.5 + Java 21 + Maven
- **Segurança:** Spring Security + JWT (access/refresh) + BCrypt
- **Tempo real:** WebSocket + STOMP (`/ws`)
- **Banco:** MySQL 8
- **Infra:** Docker + Docker Compose, Swagger/OpenAPI

## Estrutura

```text
backend/quizarena-api/   # API Spring Boot (REST + WebSocket)
front/quiz/              # App Expo/React Native
```

## Pré-requisitos

- Docker Desktop instalado e em execução
- Node.js 22.13+ e npm
- Android Studio com um emulador **ou** Expo Go no celular

## Como executar

### 1. Clone o projeto

```bash
git clone https://github.com/ItaloJCsilva/dm_projeto_ifpe.git
cd dm_projeto_ifpe
```

### 2. Suba o backend e o banco

```bash
cd backend/quizarena-api
docker compose up --build
```

- API: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- WebSocket: `ws://localhost:8080/ws`
- MySQL no host: `localhost:3307` (banco `quizarena`, usuário `quizarena`, senha `quizarena123`)

> A porta `3307` evita conflito com um MySQL local. Para usar outra, rode `MYSQL_HOST_PORT=3306 docker compose up --build`.
> Para parar: `docker compose down` (use `down -v` para apagar os dados do banco).

### 3. Rode o app

```bash
cd front/quiz
npm install
npx expo start
```

- **Emulador Android:** crie `front/quiz/.env.local` com:
  ```env
  EXPO_PUBLIC_API_URL=http://10.0.2.2:8080
  ```
  (`10.0.2.2` é o `localhost` do PC visto de dentro do emulador). Com o emulador aberto, pressione `a` no terminal do Expo.
- **Celular físico:** mesma rede Wi-Fi do PC; rode `npx expo start --lan` e escaneie o QR code com o Expo Go.
- Depois de alterar `.env.local`, reinicie com `npx expo start -c`.

> **Android 17 (API 37):** o sistema bloqueia acesso à rede local. Se aparecer "Não foi possível conectar à API", conceda a permissão ao Expo Go:
> ```bash
> adb shell pm grant host.exp.exponent android.permission.ACCESS_LOCAL_NETWORK
> ```

### 4. Entre e teste

Usuários de teste criados automaticamente:

| Usuário | E-mail | Senha | Uso |
|---|---|---|---|
| host | `host@quizarena.com` | `host123` | criar quiz e hospedar a sala |
| player | `player@quizarena.com` | `player123` | entrar na partida |

Fluxo rápido:

1. Entre como `host`, crie um quiz com perguntas em **Meus quizzes** e toque em **Hospedar partida**; anote o PIN.
2. Em outra sessão (segundo emulador ou outro celular), entre como `player` ou use **Entrar com PIN** como convidado.
3. Inicie a partida pelo host e responda no jogador: perguntas, cronômetro, ranking e resultados atualizam em tempo real.

## Verificações

```bash
# App
cd front/quiz
npm run typecheck
npm run lint

# Backend (testes de integração com H2)
cd backend/quizarena-api
./mvnw test
```

## Execução local sem Docker (opcional)

Requer Java 21 e MySQL 8 em `localhost:3306`:

```bash
cd backend/quizarena-api
./mvnw spring-boot:run        # Linux/macOS
mvnw.cmd spring-boot:run      # Windows
```
