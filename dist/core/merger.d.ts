import { type JSONTranslations } from '../utils/file-utils.js';
export interface MergerOptions {
    localesDir: string;
    targetLanguage: string;
    createBackups?: boolean;
}
export interface MergeResult {
    addedKeys: number;
    updatedKeys: number;
    skippedKeys: number;
    namespaces: string[];
    backupFiles?: string[];
}
/**
 * Merges translated content into existing locale files
 */
export declare class TranslationMerger {
    private readonly options;
    constructor(options: MergerOptions);
    /**
     * Merge translations into target locale files
     */
    mergeTranslations(translations: Record<string, string>, namespaces: string[]): Promise<MergeResult>;
    /**
     * Load existing translations for target language
     */
    loadExistingTranslations(): Promise<Record<string, JSONTranslations>>;
    /**
     * Merge translations for a single namespace
     */
    private mergeNamespace;
    /**
     * Group translations by namespace
     */
    private groupByNamespace;
    /**
     * Validate merged translations
     */
    validateTranslations(namespaces: string[]): Promise<{
        valid: boolean;
        errors: string[];
        warnings: string[];
    }>;
    /**
     * Get flat keys from nested object
     */
    private getFlatKeys;
}
