export declare const cacheService: {
    get<T>(key: string): Promise<T | null>;
    set(key: string, value: unknown, ttlSeconds?: number): Promise<void>;
    del(key: string): Promise<void>;
    invalidatePattern(pattern: string): Promise<void>;
    buildSearchKey(query: string, type: string | undefined, roles: string[], page: number): string;
};
//# sourceMappingURL=cacheService.d.ts.map