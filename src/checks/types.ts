export interface ExerciseCheckResult {
  name: string;
  passed: boolean;
  message?: string;
  output?: string;
  error?: string;
  details?: string;
}

export interface ExerciseContent {
  instructions?: string;
  command?: string;
  expectedOutput?: string;
  expectedPattern?: string;
  checks?: Array<{
    type: string;
    [key: string]: any;
  }>;
}

export interface ExerciseCheck {
  name: string;
  run(lessonId: string, content: ExerciseContent): Promise<ExerciseCheckResult>;
}
