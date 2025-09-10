import type { TranslationKey } from '../utils/context-analyzer.js';
export interface BatchTranslationRequest {
    keys: TranslationKey[];
    targetLanguage: string;
    sourceLanguage: string;
}
export interface BatchTranslationResult {
    translations: Record<string, string>;
    batchId: string;
    completedAt: Date;
    totalKeys: number;
    successfulKeys: number;
    failedKeys: string[];
}
export interface BatchJobStatus {
    id: string;
    status: 'validating' | 'in_progress' | 'completed' | 'expired' | 'cancelled';
    createdAt: number;
    completedAt?: number | undefined;
    requestCounts: {
        total: number;
        completed: number;
        failed: number;
    };
}
/**
 * Groq Batch API client for cost-effective translations
 */
export declare class GroqBatchClient {
    private readonly client;
    private readonly batchDir;
    constructor(apiKey: string, batchDir: string);
    /**
     * Create a batch translation job
     */
    createBatchJob(request: BatchTranslationRequest): Promise<string>;
    /**
     * Check batch job status
     */
    getBatchStatus(batchId: string): Promise<BatchJobStatus>;
    /**
     * Retrieve completed batch results
     */
    getBatchResults(batchId: string): Promise<BatchTranslationResult>;
    /**
     * Prepare JSONL batch file for Groq API
     */
    private prepareBatchFile;
    /**
     * Create context-aware translation prompt
     */
    private createTranslationPrompt;
    /**
     * Get human-readable context description
     */
    private getContextDescription;
    /**
     * Create file stream for Groq API upload
     */
    private createFileStream;
    /**
     * Save batch job metadata
     */
    private saveBatchMetadata;
    /**
     * Load batch job metadata
     */
    private loadBatchMetadata;
    /**
     * List all batch jobs
     */
    listBatchJobs(): Promise<BatchJobStatus[]>;
    /**
     * Cancel a batch job
     */
    cancelBatch(batchId: string): Promise<void>;
}
