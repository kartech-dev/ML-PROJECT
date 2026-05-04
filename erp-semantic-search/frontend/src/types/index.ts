// ─── API Response Types ──────────────────────────────────────────
export type EntityType = 'invoice' | 'customer' | 'order';

export interface SearchResult {
  erpId: string;
  type: EntityType;
  title: string;
  text: string;
  metadata: Record<string, unknown>;
  score: number;
  semanticScore: number;
  keywordScore: number;
  roles: string[];
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  page: number;
  pageSize: number;
  query: string;
  cached: boolean;
  durationMs: number;
}

export interface SyncState {
  entityType: EntityType;
  lastSyncedAt: string;
  lastModifiedSince: string;
  totalSynced: number;
  lastError?: string;
  status: 'idle' | 'running' | 'failed';
}

export interface DocCount {
  _id: EntityType;
  count: number;
  pending: number;
  indexed: number;
}

export interface SyncStatusResponse {
  syncStates: SyncState[];
  documentCounts: DocCount[];
  vectorCount: number;
  queue: {
    waiting: number;
    active: number;
    failed: number;
  };
}

export interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  environment: string;
  mockMode: boolean;
  embeddingProvider: string;
  vectorStore: string;
  services: {
    mongodb: 'ok' | 'error';
    redis: 'ok' | 'error' | 'disabled';
  };
  timestamp: string;
}

// ─── Filter Types ────────────────────────────────────────────────
export type SortOption = 'relevance' | 'date' | 'amount';

export interface SearchFilters {
  type?: EntityType;
  sort: SortOption;
  page: number;
  pageSize: number;
}
