export interface HybridSearchOptions {
    query: string;
    userRoles: string[];
    type?: string;
    topK?: number;
    semanticWeight?: number;
}
export interface RankedResult {
    erpId: string;
    type: string;
    title: string;
    text: string;
    metadata: Record<string, unknown>;
    score: number;
    semanticScore: number;
    keywordScore: number;
    roles: string[];
}
export declare function hybridSearch(options: HybridSearchOptions): Promise<RankedResult[]>;
//# sourceMappingURL=hybridSearch.d.ts.map