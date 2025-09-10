export { Translator } from './core/translator.js';
export type { TranslationOptions, TranslationProgress, ProgressCallback } from './core/translator.js';
export { KeyExtractor } from './core/extractor.js';
export type { ExtractionOptions, ExtractionResult } from './core/extractor.js';
export { GroqBatchClient } from './core/groq-client.js';
export type { BatchJobStatus, BatchTranslationResult } from './core/groq-client.js';
export { TranslationMerger } from './core/merger.js';
export { readFileContent, writeFileContent } from './utils/file-utils.js';
export { ContextAnalyzer } from './utils/context-analyzer.js';
export declare function getSupportedLanguages(): Promise<any>;
/**
 * Quick setup function for common use cases
 */
export declare function createTranslator(config: {
    sourceDir?: string;
    localesDir?: string;
    sourceLanguage?: string;
    targetLanguage: string;
    groqApiKey: string;
    updateMode?: boolean;
    dryRun?: boolean;
}): Promise<import("./index.js").Translator>;
