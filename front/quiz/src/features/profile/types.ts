export type AchievementCode =
  | 'FIRST_MATCH'
  | 'TEN_MATCHES'
  | 'FIFTY_CORRECT'
  | 'FIRST_WIN'
  | 'PERFECT_GAME';

export interface Achievement {
  code: AchievementCode;
  name: string;
  description: string;
  earnedAt: string;
}

export interface ProfileProgress {
  experiencePoints: number;
  completedMatches: number;
  totalCorrectAnswers: number;
  achievements: Achievement[];
}

export interface PlayerHistoryEntry {
  pin: string;
  quizId: number;
  quizTitle: string;
  finishedAt: string;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  rank: number;
  participantCount: number;
  experiencePointsEarned: number;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}
