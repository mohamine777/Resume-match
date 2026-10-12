export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type PlanTier = "free" | "pro";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  plan: PlanTier;
  created_at: string;
  updated_at: string;
}

export interface Plan {
  tier: PlanTier;
  monthly_analysis_limit: number;
  price_usd: number;
  is_active: boolean;
  features: Json;
}

export interface Resume {
  id: string;
  user_id: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  storage_path: string;
  extracted_text: string;
  created_at: string;
  updated_at: string;
}

export interface MissingSkill {
  name: string;
  absent: boolean;
  not_evidenced: boolean;
  note?: string;
}

export interface ExperienceAlignment {
  role: string;
  alignment: "strong" | "partial" | "weak";
  evidence?: string | null;
}

export interface EducationAlignment {
  requirement: string;
  status: "met" | "not_evidenced" | "missing";
  note?: string;
}

export interface BulletSuggestion {
  original?: string | null;
  suggestion: string;
  reason: string;
}

export interface JobAnalysis {
  id: string;
  user_id: string;
  resume_id: string;
  job_company: string | null;
  job_title: string | null;
  job_url: string | null;
  match_score: number;
  score_explanation: string;
  matching_skills: string[];
  missing_skills: MissingSkill[];
  matched_keywords: string[];
  missing_keywords: string[];
  experience_alignment: ExperienceAlignment[];
  education_alignment: EducationAlignment | null;
  strengths: string[];
  recommendations: string[];
  bullet_suggestions: BulletSuggestion[];
  summary: string;
  model: string;
  created_at: string;
}

export interface UsageRecord {
  id: string;
  user_id: string;
  analysis_id: string | null;
  created_at: string;
}

export type ResumeInsert = {
  user_id: string;
  file_name: string;
  file_size: number;
  mime_type?: string;
  storage_path: string;
  extracted_text?: string;
};

export type JobAnalysisInsert = {
  user_id: string;
  resume_id: string;
  job_company?: string | null;
  job_title?: string | null;
  job_url?: string | null;
  match_score: number;
  score_explanation: string;
  matching_skills: string[];
  missing_skills: MissingSkill[];
  matched_keywords: string[];
  missing_keywords: string[];
  experience_alignment: ExperienceAlignment[];
  education_alignment?: EducationAlignment | null;
  strengths: string[];
  recommendations: string[];
  bullet_suggestions: BulletSuggestion[];
  summary: string;
  model: string;
};

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: { id: string; email: string; full_name?: string | null; plan?: PlanTier };
        Update: { full_name?: string | null; plan?: PlanTier };
        Relationships: [];
      };
      plans: {
        Row: Plan;
        Insert: Plan;
        Update: never;
        Relationships: [];
      };
      resumes: {
        Row: Resume;
        Insert: ResumeInsert;
        Update: { extracted_text?: string; file_name?: string };
        Relationships: [];
      };
      job_analyses: {
        Row: JobAnalysis;
        Insert: JobAnalysisInsert;
        Update: never;
        Relationships: [];
      };
      usage_records: {
        Row: UsageRecord;
        Insert: { user_id: string; analysis_id?: string | null };
        Update: never;
        Relationships: [];
      };
    };
    Functions: {
      consume_analysis_credits: { Args: Record<string, never>; Returns: number };
    };
    Enums: {
      plan_tier: PlanTier;
    };
    CompositeTypes: Record<string, never>;
    Views: Record<string, never>;
  };
}
