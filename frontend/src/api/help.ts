import { apiGet } from "./client";

export interface GuideSummary {
  slug: string;
  title: string;
  summary: string;
}

export interface Guide extends GuideSummary {
  markdown: string;
}

export function fetchGuides(): Promise<GuideSummary[]> {
  return apiGet<GuideSummary[]>("/help/guides");
}

export function fetchGuide(slug: string): Promise<Guide> {
  return apiGet<Guide>(`/help/guides/${encodeURIComponent(slug)}`);
}
