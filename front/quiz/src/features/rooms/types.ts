export type RoomStatus =
  | 'LOBBY'
  | 'QUESTION_ACTIVE'
  | 'QUESTION_RESULT'
  | 'FINISHED'
  | 'CANCELLED';

export type GameQuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE';

export interface RoomParticipant {
  id: number;
  displayName: string;
  guest: boolean;
  connected: boolean;
  score: number;
  correctAnswers: number;
  totalResponseTimeMs: number;
}

export interface GameOption {
  id: number;
  text: string;
  position: number;
}

export interface GameQuestion {
  id: number;
  text: string;
  type: GameQuestionType;
  timeLimitSeconds: number;
  points: number;
  index: number;
  totalQuestions: number;
  options: GameOption[];
}

export interface Room {
  pin: string;
  quizId: number;
  quizTitle: string;
  hostId: number;
  hostUsername: string;
  status: RoomStatus;
  currentQuestionIndex: number;
  totalQuestions: number;
  participantCount: number;
  players: RoomParticipant[];
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface CreateRoomPayload {
  quizId: number;
}

export interface JoinRoomPayload {
  displayName: string;
}

export interface JoinRoomResponse {
  pin: string;
  participantId: number;
  displayName: string;
  guest: boolean;
  playerToken: string;
  tokenType: string;
  /** Validade do token de jogador em milissegundos (backend usa `playerTokenExpirationMs`). */
  expiresIn: number;
  room: Room;
}

export interface RankingEntry {
  rank: number;
  participantId: number;
  displayName: string;
  guest: boolean;
  score: number;
  correctAnswers: number;
  totalResponseTimeMs: number;
  connected: boolean;
}

export interface RankingResponse {
  pin: string;
  status: RoomStatus;
  generatedAt: string;
  entries: RankingEntry[];
}

export interface PlayerAnswer {
  questionId: number;
  selectedOptionId: number;
  answeredAt: string;
  responseTimeMs: number | null;
}

export interface OptionAnswerCount {
  optionId: number;
  position: number;
  correct: boolean;
  count: number;
}

export interface PlayerQuestionResult {
  participantId: number;
  displayName: string;
  guest: boolean;
  answered: boolean;
  selectedOptionId: number | null;
  correct: boolean;
  responseTimeMs: number | null;
  pointsEarned: number;
  totalScore: number;
  rank: number;
}

export interface QuestionResult {
  questionId: number;
  questionIndex: number;
  correctOptionId: number;
  correctOptionPosition: number;
  totalPlayers: number;
  totalAnswered: number;
  answerDistribution: OptionAnswerCount[];
  results: PlayerQuestionResult[];
}

/** Sessão local do jogador, usada para reconectar ao WebSocket. */
export interface PlayerSession {
  pin: string;
  participantId: number;
  displayName: string;
  guest: boolean;
  playerToken: string;
  expiresAt: number;
}

interface RoomEventEnvelope<TType extends string, TData> {
  type: TType;
  pin?: string | null;
  timestamp: string;
  data: TData;
}

export interface LobbyUpdatedData {
  pin: string;
  status: RoomStatus;
  participantCount: number;
  players: RoomParticipant[];
}

export interface GameStartedData {
  pin: string;
  quizTitle: string;
  totalQuestions: number;
  startedAt: string;
}

export interface QuestionStartedData {
  question: GameQuestion;
  startedAt: string;
  endsAt: string;
  serverTime: string;
  remainingMs: number;
}

export interface AnswerCountData {
  questionId: number;
  questionIndex: number;
  answeredCount: number;
  totalPlayers: number;
}

export interface RankingUpdatedData {
  pin: string;
  status: RoomStatus;
  generatedAt: string;
  entries: RankingEntry[];
}

export interface GameFinishedData {
  pin: string;
  quizTitle: string;
  finishedAt: string;
  totalQuestions: number;
  ranking: RankingEntry[];
}

export interface RoomCancelledData {
  pin: string;
  cancelledAt: string;
}

export interface PlayerConnectionData {
  participantId: number;
  displayName: string;
  connected: boolean;
}

export interface StateSyncData {
  pin: string;
  status: RoomStatus;
  quizId: number;
  quizTitle: string;
  hostUsername: string;
  currentQuestionIndex: number;
  totalQuestions: number;
  participantCount: number;
  serverTime: string;
  remainingMs: number | null;
  questionStartedAt: string | null;
  questionEndsAt: string | null;
  players: RoomParticipant[];
  ranking: RankingEntry[];
  question: GameQuestion | null;
  answeredCount: number;
  yourAnswer: PlayerAnswer | null;
  lastResult: QuestionResult | null;
  yourParticipantId: number | null;
}

export interface AnswerAcceptedData {
  questionId: number;
  questionIndex: number;
  optionId: number;
  answeredAt: string;
  answeredCount: number;
  totalPlayers: number;
}

export interface WsErrorData {
  code: string;
  message: string;
}

export type RoomEvent =
  | RoomEventEnvelope<'LOBBY_UPDATED', LobbyUpdatedData>
  | RoomEventEnvelope<'GAME_STARTED', GameStartedData>
  | RoomEventEnvelope<'QUESTION_STARTED', QuestionStartedData>
  | RoomEventEnvelope<'ANSWER_COUNT_UPDATED', AnswerCountData>
  | RoomEventEnvelope<'QUESTION_ENDED', QuestionResult>
  | RoomEventEnvelope<'RANKING_UPDATED', RankingUpdatedData>
  | RoomEventEnvelope<'GAME_FINISHED', GameFinishedData>
  | RoomEventEnvelope<'ROOM_CANCELLED', RoomCancelledData>
  | RoomEventEnvelope<'PLAYER_CONNECTION_UPDATED', PlayerConnectionData>
  | RoomEventEnvelope<'STATE_SYNC', StateSyncData>
  | RoomEventEnvelope<'ANSWER_ACCEPTED', AnswerAcceptedData>
  | RoomEventEnvelope<'ERROR', WsErrorData>;
