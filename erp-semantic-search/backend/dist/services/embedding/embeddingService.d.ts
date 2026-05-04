export type EmbeddingVector = number[];
declare class EmbeddingService {
    private provider;
    constructor();
    get dimension(): number;
    embed(texts: string[]): Promise<EmbeddingVector[]>;
    embedOne(text: string): Promise<EmbeddingVector>;
}
export declare const embeddingService: EmbeddingService;
export {};
//# sourceMappingURL=embeddingService.d.ts.map