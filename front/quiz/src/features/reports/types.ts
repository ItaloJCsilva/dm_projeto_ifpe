export interface TeacherReportOption {
  optionId: number;
  text: string;
  position: number;
  correct: boolean;
  answerCount: number;
}

export interface TeacherReportQuestion {
  questionId: number;
  position: number;
  text: string;
  timeLimitSeconds: number;
  totalAnswered: number;
  correctAnswers: number;
  accuracyPercent: number;
  averageResponseTimeMs: number;
  options: TeacherReportOption[];
}

export interface TeacherReportPlayer {
  participantId: number;
  displayName: string;
  guest: boolean;
  rank: number;
  score: number;
  correctAnswers: number;
  totalResponseTimeMs: number;
  answeredQuestions: number;
}

export interface TeacherReportMatch {
  pin: string;
  quizTitle: string;
  finishedAt: string;
  participantCount: number;
  averageScore: number;
  players: TeacherReportPlayer[];
  questions: TeacherReportQuestion[];
}

export interface TeacherReport {
  quizId: number;
  quizTitle: string;
  generatedAt: string;
  completedMatches: number;
  participantCount: number;
  averageScore: number;
  matches: TeacherReportMatch[];
}
