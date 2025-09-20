// Types aligned with qa_agent/schemas.py and prompts schema

export type AutomationType = "Automated" | "Escalated";
export type ResolutionStatus = "Successful" | "Partially Successful" | "Unsuccessful";

export type Turn = {
  idx: number;
  speaker: string;
  text: string;
  timestamp_ms?: number | null;
};

export type Category = {
  label: string;
  confidence: number;
};

export type Classification = {
  automation_type: AutomationType;
  resolution_status: ResolutionStatus;
  intent: string;
  escalate_reason?: string | null;
};

export type QAScores = {
  understanding: number;
  resolution: number;
  policy_adherence: number;
  escalation_quality: number;
  empathy: number;
  guidance_provided: number;
};

export type ConversationMetrics = {
  num_turns: number;
  customer_talk_ratio: number;
  interruptions: number;
  silence_duration_sec: number;
  time_to_first_resolution_attempt_turn_idx?: number | null;
};

export type Citation = {
  type: string;
  turn_indices: number[];
  rationale: string;
};

export type RedFlag = {
  category: string;
  message: string;
  severity: string;
};

export type ProviderInfo = {
  provider: string;
  model: string;
  runtime_ms?: number | null;
  input_tokens?: number | null;
  output_tokens?: number | null;
  cost_usd?: number | null;
};

export type PostCallAnalytics = {
  call_id: string;
  transcript_id?: string;
  brand?: string;
  classification: Classification;
  categories: Category[];
  qa_scores: QAScores;
  metrics: ConversationMetrics;
  summary_short: string;
  summary_better?: string | null;
  reason?: string | null;
  summary_detailed: string;
  customer_sentiment?: {
    start: "Negative" | "Neutral" | "Positive";
    end: "Negative" | "Neutral" | "Positive";
    trend: "up" | "down" | "flat";
    delta: number;
  } | null;
  next_actions: string[];
  citations: Citation[];
  red_flags: RedFlag[];
  sanitized_turns: Turn[];
  provider_info: ProviderInfo;
};
