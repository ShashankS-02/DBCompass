import { apiGet } from "./client";

export interface Sample {
  id: string;
  title: string;
  tagline: string;
  icon: string;
  tags: string[];
  migrating: boolean;
  answers: Record<string, unknown>;
  priorities: Record<string, number>;
}

export interface CatalogStats {
  services: number;
  engines: number;
  clouds: number;
  regions: number;
  rules: number;
  questions: number;
  priced_services: number;
  prices: number;
}

export interface CatalogService {
  id: string;
  csp: "aws" | "azure" | "gcp";
  name: string;
  family: string;
  secondary_families: string[];
  engines: string[];
  deployment: string;
  special_case: string | null;
  max_storage_gb: number | null;
  horizontal_write_scaling: boolean;
  read_replicas_max: number;
  multi_az: boolean;
  multi_region: string;
  best_sla_percent: number | null;
  latency_class: string;
  supports: Record<string, boolean | string | null>;
  compliance: string[];
  proprietary_lock_in: string;
  ops_complexity: string;
  region_count: number;
  good_for: string[];
  avoid_when: string[];
  source_url: string;
  last_verified: string;
}

export interface CatalogResponse {
  stats: CatalogStats;
  services: CatalogService[];
}

export function fetchSamples(): Promise<Sample[]> {
  return apiGet<Sample[]>("/samples");
}

export function fetchCatalog(): Promise<CatalogResponse> {
  return apiGet<CatalogResponse>("/catalog");
}
