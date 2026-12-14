export type SupportedLanguage =
  | "python"
  | "java"
  | "c"
  | "cpp"
  | "javascript"
  | "typescript"
  | "sql";

export type ThemePreference = "midnight" | "obsidian" | "deep-navy";
export type ProviderPreference = "auto" | "gemini" | "openai" | "anthropic" | "ollama";

export interface User {
  id: number;
  email: string;
  username: string;
  full_name: string;
  role_title: string;
  bio: string;
  theme_preference: ThemePreference;
  preferred_language: SupportedLanguage;
  preferred_ai_provider: ProviderPreference;
  preferred_ai_model?: string | null;
  created_at: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  expires_in_minutes: number;
  user: User;
}

export interface Project {
  id: number;
  name: string;
  description: string;
  primary_language: SupportedLanguage;
  session_count: number;
  latest_quality_score?: number | null;
  created_at: string;
  updated_at: string;
}

export interface DetectedIssue {
  title: string;
  severity: string;
  category: string;
  line_hint?: string | null;
  description: string;
  suggestion: string;
}

export interface CodeSmell {
  smell: string;
  severity: string;
  description: string;
  suggestion: string;
}

export interface PerformanceRecommendation {
  title: string;
  impact: string;
  description: string;
  recommendation: string;
}

export interface SecurityObservation {
  title: string;
  severity: string;
  description: string;
  remediation: string;
}

export interface ChangeExplanation {
  title: string;
  detail: string;
  category: string;
}

export interface DiffHunkLine {
  type: "context" | "added" | "removed";
  old_line?: number | null;
  new_line?: number | null;
  content: string;
}

export interface DiffStats {
  added_lines: number;
  removed_lines: number;
  modified_lines: number;
  unchanged_lines: number;
  total_original_lines: number;
  total_refactored_lines: number;
  unified_diff: string;
  lines: DiffHunkLine[];
}

export interface AnalysisResult {
  id: number;
  session_id: number;
  ai_provider: string;
  ai_model: string;
  quality_score: number;
  readability_score: number;
  complexity_score: number;
  maintainability_score: number;
  summary: string;
  detected_issues: DetectedIssue[];
  code_smells: CodeSmell[];
  performance_recommendations: PerformanceRecommendation[];
  security_observations: SecurityObservation[];
  validation_warnings: string[];
  static_metrics: Record<string, unknown>;
  created_at: string;
}

export interface RefactoringResult {
  id: number;
  session_id: number;
  ai_provider: string;
  ai_model: string;
  refactored_code: string;
  overall_assessment: string;
  quality_score_before?: number | null;
  quality_score_after?: number | null;
  detected_issues: DetectedIssue[];
  code_smells: CodeSmell[];
  performance_recommendations: PerformanceRecommendation[];
  security_observations: SecurityObservation[];
  explanation_of_changes: ChangeExplanation[];
  expected_benefits: string[];
  validation_warnings: string[];
  diff_stats: DiffStats;
  created_at: string;
}

export interface CodeSessionDetail {
  id: number;
  project_id?: number | null;
  project_name?: string | null;
  title: string;
  language: SupportedLanguage;
  original_filename?: string | null;
  original_code: string;
  status: string;
  created_at: string;
  updated_at: string;
  latest_analysis?: AnalysisResult | null;
  latest_refactoring?: RefactoringResult | null;
}

export interface CodeSessionSummary {
  id: number;
  project_id?: number | null;
  project_name?: string | null;
  title: string;
  language: SupportedLanguage;
  original_filename?: string | null;
  status: string;
  quality_score?: number | null;
  quality_score_after?: number | null;
  issues_count: number;
  added_lines?: number | null;
  removed_lines?: number | null;
  modified_lines?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityItem {
  id: number;
  action_type: string;
  description: string;
  project_id?: number | null;
  session_id?: number | null;
  created_at: string;
}

export interface DashboardSummary {
  total_projects: number;
  total_sessions: number;
  total_analyses: number;
  total_refactorings: number;
  average_quality_score?: number | null;
  average_quality_after?: number | null;
  language_breakdown: Record<string, number>;
  recent_projects: Project[];
  recent_sessions: CodeSessionSummary[];
  recent_activity: ActivityItem[];
}

export interface ProviderAvailability {
  id: string;
  label: string;
  configured: boolean;
  model: string;
  masked_key?: string | null;
  detail: string;
}

export interface AIStatus {
  configured: boolean;
  active_provider?: string | null;
  active_model?: string | null;
  providers: ProviderAvailability[];
  setup_instructions: string[];
}

export interface AITestResult {
  success: boolean;
  provider?: string | null;
  model?: string | null;
  latency_ms?: number | null;
  message: string;
}

export interface FileUploadResponse {
  filename: string;
  detected_language: SupportedLanguage;
  size_bytes: number;
  line_count: number;
  code: string;
}
