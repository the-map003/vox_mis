export type ApiResponse<T> = {
  success: boolean;
  data: T;
  message: string;
  pagination?: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
};

export type JwtUser = {
  id: string;
  email: string;
  role: SystemRole;
  memberId?: string | null;
  memberName?: string | null;
};

export enum SystemRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  CHOIR_PRESIDENT = 'CHOIR_PRESIDENT',
  TREASURER = 'TREASURER',
  SECRETARY = 'SECRETARY',
  CHOIR_TRAINER = 'CHOIR_TRAINER',
  DEPARTMENT_LEADER = 'DEPARTMENT_LEADER',
  MEMBER = 'MEMBER',
}

export enum ChoirSuggestionType {
  SUGGESTION = 'SUGGESTION',
  RULE = 'RULE',
}

export type ChoirSuggestion = {
  id: string;
  type: ChoirSuggestionType;
  content: string;
  createdAt: string;
};

