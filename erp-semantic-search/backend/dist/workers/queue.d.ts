import { Queue } from 'bullmq';
export declare const syncQueue: Queue<any, any, string, any, any, string>;
export declare const embeddingQueue: Queue<any, any, string, any, any, string>;
export interface SyncJobPayload {
    triggeredBy?: string;
    fullSync?: boolean;
}
export interface EmbeddingJobPayload {
    erpId: string;
}
export declare function enqueueEmbeddingJob(erpId: string): Promise<void>;
//# sourceMappingURL=queue.d.ts.map