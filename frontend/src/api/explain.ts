import { apiGet, apiGetFile, apiPost } from "./client";

export interface Explanation {
  assessment_id: string;
  paragraphs: string[];
  source: "llm" | "rules";
  model: string | null;
  prompt_version: string;
  generated_at: string;
  notes: string[];
}

export interface AnswerOut {
  question: string;
  answer: string;
  answerable: boolean;
  source: "llm" | "unavailable";
  notes: string[];
}

export function fetchExplanation(id: string): Promise<Explanation | null> {
  return apiGet<Explanation | null>(`/assessments/${encodeURIComponent(id)}/explanation`);
}

export function createExplanation(id: string, refresh: boolean): Promise<Explanation> {
  return apiPost<Explanation>(`/assessments/${encodeURIComponent(id)}/explanation${refresh ? "?refresh=true" : ""}`, {});
}

export function askQuestion(id: string, question: string): Promise<AnswerOut> {
  return apiPost<AnswerOut>(`/assessments/${encodeURIComponent(id)}/ask`, { question });
}

export type ExportFormat = "md" | "pdf";

/** Fetches the design document with the auth header and hands it to the browser as a download. */
export async function downloadDesignDocument(id: string, format: ExportFormat): Promise<void> {
  const { blob, filename } = await apiGetFile(`/assessments/${encodeURIComponent(id)}/export?format=${format}`);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename ?? `dbcompass-design.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
