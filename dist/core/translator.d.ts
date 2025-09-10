import { type BatchTranslationResult } from './groq-client.js';
export interface TranslationOptions {
    sourceDir: string;
    localesDir: string;
    sourceLanguage: string;
    targetLanguage: string;
    groqApiKey: string;
    updateMode?: boolean;
    dryRun?: boolean;
}
export interface TranslationProgress {
    phase: 'extracting' | 'preparing' | 'translating' | 'waiting' | 'retrieving' | 'merging' | 'completed';
    message: string;
    progress?: number;
    total?: number;
}
export type ProgressCallback = (progress: TranslationProgress) => void;
/**
 * Main translation orchestrator
 */
export declare class Translator {
    private readonly options;
    private readonly groqClient;
    private readonly extractor;
    private readonly merger;
    constructor(options: TranslationOptions);
    /**
     * Run the complete translation process
     */
    translate(onProgress?: ProgressCallback): Promise<BatchTranslationResult>;
    /**
     * Get keys that need translation (for update mode)
     */
    private getKeysToTranslate;
    /**
     * Wait for batch job completion with polling
     */
    private waitForCompletion;
    /**
     * Get nested value from object using dot notation
     */
    private getNestedValue;
    /**
     * Check batch job status
     */
    getJobStatus(batchId: string): Promise<import("./groq-client.js").BatchJobStatus>;
    /**
     * List all batch jobs
     */
    listJobs(): Promise<import("./groq-client.js").BatchJobStatus[]>;
    /**
     * Cancel a batch job
     */
    cancelJob(batchId: string): Promise<void>;
}
