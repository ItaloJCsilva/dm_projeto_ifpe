export type QuizVisibility = 'PUBLIC' | 'PRIVATE';

export type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE';

export type QuizSortField = 'createdAt' | 'updatedAt' | 'title';

export type SortDirection = 'asc' | 'desc';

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

export interface QuizSummary {
  id: number;
  title: string;
  description: string | null;
  visibility: QuizVisibility;
  ownerId: number;
  ownerUsername: string;
  questionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AnswerOption {
  id: number;
  text: string;
  correct?: boolean;
  position: number;
}

export interface Question {
  id: number;
  text: string;
  type: QuestionType;
  timeLimitSeconds: number;
  points: number;
  position: number;
  options: AnswerOption[];
  createdAt: string;
  updatedAt: string;
}

export interface QuizDetail {
  id: number;
  title: string;
  description: string | null;
  visibility: QuizVisibility;
  ownerId: number;
  ownerUsername: string;
  questionCount: number;
  totalPoints: number;
  questions: Question[];
  createdAt: string;
  updatedAt: string;
}

export interface QuizPayload {
  title: string;
  description?: string | null;
  visibility?: QuizVisibility;
}

export interface AnswerOptionPayload {
  text: string;
  correct: boolean;
}

export interface QuestionPayload {
  text: string;
  type: QuestionType;
  timeLimitSeconds: number;
  points: number;
  options: AnswerOptionPayload[];
}

export interface ListQuizzesParams {
  search?: string;
  page?: number;
  size?: number;
  sort?: QuizSortField;
  direction?: SortDirection;
}

export interface ListMyQuizzesParams extends ListQuizzesParams {
  visibility?: QuizVisibility;
}
