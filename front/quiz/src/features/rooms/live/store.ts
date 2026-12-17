import { create } from 'zustand';

import type {
  AnswerAcceptedData,
  GameQuestion,
  PlayerAnswer,
  QuestionResult,
  RankingEntry,
  RoomEvent,
  RoomParticipant,
  RoomStatus,
  StateSyncData,
  WsErrorData,
} from '../types';

export type RoomRole = 'host' | 'player';

export type ConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected';

const ANSWER_ERROR_CODES = new Set([
  'ANSWER_TOO_LATE',
  'ALREADY_ANSWERED',
  'INVALID_OPTION',
  'INVALID_QUESTION',
  'INVALID_PAYLOAD',
  'QUESTION_NOT_ACTIVE',
  'PLAYER_NOT_FOUND',
]);

export interface LiveRoomState {
  pin: string | null;
  role: RoomRole | null;
  connection: ConnectionStatus;
  connectionError: string | null;

  status: RoomStatus | null;
  quizTitle: string | null;
  hostUsername: string | null;
  totalQuestions: number;
  currentQuestionIndex: number;
  participantCount: number;
  players: RoomParticipant[];

  question: GameQuestion | null;
  questionStartedAt: string | null;
  questionEndsAt: string | null;
  serverOffsetMs: number;
  remainingMs: number | null;
  answeredCount: number;

  yourAnswer: PlayerAnswer | null;
  pendingOptionId: number | null;
  lastResult: QuestionResult | null;
  ranking: RankingEntry[];
  yourParticipantId: number | null;

  finishedAt: string | null;
  cancelledAt: string | null;

  error: WsErrorData | null;
  errorSeq: number;

  begin: (pin: string, role: RoomRole) => void;
  reset: () => void;
  setConnection: (status: ConnectionStatus, error?: string | null) => void;
  handleEvent: (event: RoomEvent) => void;
  selectOption: (optionId: number | null) => void;
  clearError: () => void;
}

type LiveRoomData = Omit<
  LiveRoomState,
  | 'begin'
  | 'reset'
  | 'setConnection'
  | 'handleEvent'
  | 'selectOption'
  | 'clearError'
>;

const initialState: LiveRoomData = {
  pin: null,
  role: null,
  connection: 'idle',
  connectionError: null,
  status: null,
  quizTitle: null,
  hostUsername: null,
  totalQuestions: 0,
  currentQuestionIndex: -1,
  participantCount: 0,
  players: [],
  question: null,
  questionStartedAt: null,
  questionEndsAt: null,
  serverOffsetMs: 0,
  remainingMs: null,
  answeredCount: 0,
  yourAnswer: null,
  pendingOptionId: null,
  lastResult: null,
  ranking: [],
  yourParticipantId: null,
  finishedAt: null,
  cancelledAt: null,
  error: null,
  errorSeq: 0,
};

function syncState(data: StateSyncData): Partial<LiveRoomData> {
  const serverOffsetMs = Date.parse(data.serverTime) - Date.now();

  return {
    pin: data.pin,
    status: data.status,
    quizTitle: data.quizTitle,
    hostUsername: data.hostUsername,
    totalQuestions: data.totalQuestions,
    currentQuestionIndex: data.currentQuestionIndex,
    participantCount: data.participantCount,
    players: data.players,
    question: data.question,
    questionStartedAt: data.questionStartedAt,
    questionEndsAt: data.questionEndsAt,
    serverOffsetMs,
    remainingMs: data.remainingMs,
    answeredCount: data.answeredCount,
    yourAnswer: data.yourAnswer,
    pendingOptionId: data.yourAnswer?.selectedOptionId ?? null,
    lastResult: data.lastResult,
    ranking: data.ranking,
    yourParticipantId: data.yourParticipantId,
    finishedAt: null,
    cancelledAt: null,
    error: null,
  };
}

function applyAnswerAccepted(
  state: LiveRoomState,
  data: AnswerAcceptedData,
): Partial<LiveRoomData> {
  if (state.question && state.question.id !== data.questionId) {
    return {};
  }

  return {
    answeredCount: data.answeredCount,
    pendingOptionId: data.optionId,
    yourAnswer: {
      questionId: data.questionId,
      selectedOptionId: data.optionId,
      answeredAt: data.answeredAt,
      responseTimeMs: null,
    },
  };
}

export const useLiveRoomStore = create<LiveRoomState>((set) => ({
  ...initialState,

  begin: (pin, role) => {
    set({
      ...initialState,
      pin,
      role,
      connection: 'connecting',
    });
  },

  reset: () => {
    set({ ...initialState });
  },

  setConnection: (status, error = null) => {
    set({
      connection: status,
      connectionError: status === 'connected' ? null : error,
    });
  },

  selectOption: (optionId) => {
    set({ pendingOptionId: optionId });
  },

  clearError: () => {
    set({ error: null });
  },

  handleEvent: (event) => {
    switch (event.type) {
      case 'STATE_SYNC':
        set(syncState(event.data));
        break;

      case 'LOBBY_UPDATED':
        set({
          status: event.data.status,
          participantCount: event.data.participantCount,
          players: event.data.players,
          error: null,
        });
        break;

      case 'GAME_STARTED':
        set({
          quizTitle: event.data.quizTitle,
          totalQuestions: event.data.totalQuestions,
          error: null,
        });
        break;

      case 'QUESTION_STARTED': {
        const { data } = event;
        const serverOffsetMs = Date.parse(data.serverTime) - Date.now();

        set({
          status: 'QUESTION_ACTIVE',
          question: data.question,
          questionStartedAt: data.startedAt,
          questionEndsAt: data.endsAt,
          serverOffsetMs,
          remainingMs: data.remainingMs,
          currentQuestionIndex: data.question.index,
          totalQuestions: data.question.totalQuestions,
          answeredCount: 0,
          yourAnswer: null,
          pendingOptionId: null,
          lastResult: null,
          error: null,
        });
        break;
      }

      case 'ANSWER_COUNT_UPDATED':
        set((state) => {
          if (state.question && state.question.id !== event.data.questionId) {
            return {};
          }

          return {
            answeredCount: event.data.answeredCount,
            participantCount: event.data.totalPlayers,
          };
        });
        break;

      case 'QUESTION_ENDED':
        set((state) => ({
          status: 'QUESTION_RESULT',
          lastResult: event.data,
          currentQuestionIndex: event.data.questionIndex,
          answeredCount: event.data.totalAnswered,
          participantCount: event.data.totalPlayers,
          remainingMs: null,
          pendingOptionId:
            state.yourAnswer?.questionId === event.data.questionId
              ? state.yourAnswer.selectedOptionId
              : state.pendingOptionId,
        }));
        break;

      case 'RANKING_UPDATED':
        set({
          ranking: event.data.entries,
          status: event.data.status,
        });
        break;

      case 'GAME_FINISHED':
        set({
          status: 'FINISHED',
          quizTitle: event.data.quizTitle,
          ranking: event.data.ranking,
          totalQuestions: event.data.totalQuestions,
          finishedAt: event.data.finishedAt,
          questionEndsAt: null,
          remainingMs: 0,
          pendingOptionId: null,
        });
        break;

      case 'ROOM_CANCELLED':
        set({
          status: 'CANCELLED',
          cancelledAt: event.data.cancelledAt,
          questionEndsAt: null,
          remainingMs: 0,
          pendingOptionId: null,
        });
        break;

      case 'PLAYER_CONNECTION_UPDATED':
        set((state) => ({
          players: state.players.map((player) =>
            player.id === event.data.participantId
              ? { ...player, connected: event.data.connected }
              : player,
          ),
          ranking: state.ranking.map((entry) =>
            entry.participantId === event.data.participantId
              ? { ...entry, connected: event.data.connected }
              : entry,
          ),
        }));
        break;

      case 'ANSWER_ACCEPTED':
        set((state) => applyAnswerAccepted(state, event.data));
        break;

      case 'ERROR':
        set((state) => ({
          error: event.data,
          errorSeq: state.errorSeq + 1,
          pendingOptionId: ANSWER_ERROR_CODES.has(event.data.code)
            ? null
            : state.pendingOptionId,
        }));
        break;
    }
  },
}));
