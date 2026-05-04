import { RankedResult } from '../vector/hybridSearch';
export interface SearchRequest {
    query: string;
    userRoles: string[];
    type?: string;
    page?: number;
    pageSize?: number;
    sortBy?: 'relevance' | 'date' | 'amount';
}
export interface SearchResponse {
    results: RankedResult[];
    total: number;
    page: number;
    pageSize: number;
    query: string;
    cached: boolean;
    durationMs: number;
}
export declare function search(req: SearchRequest): Promise<SearchResponse>;
//# sourceMappingURL=searchService.d.ts.map