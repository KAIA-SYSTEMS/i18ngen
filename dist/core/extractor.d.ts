import { type TranslationKey } from '../utils/context-analyzer.js';
export interface ExtractionResult {
    keys: TranslationKey[];
    namespaces: string[];
    totalKeys: number;
}
export interface ExtractionOptions {
    sourceDir: string;
    localesDir: string;
    sourceLanguage: string;
    excludePatterns?: string[];
}
/**
 * Extracts translation keys with their usage context from source code
 */
export declare class KeyExtractor {
    private readonly options;
    constructor(options: ExtractionOptions);
    /**
     * Extract all translation keys from source files and existing translations
     */
    extract(): Promise<ExtractionResult>;
    /**
     * Load source language translations from locale files
     */
    private loadSourceTranslations;
    /**
     * Find usage context for a specific translation key
     */
    private findKeyContext;
    /**
     * Get pattern specificity score (higher = more specific)
     */
    private getPatternScore;
    /**
     * Extract context around a found pattern
     */
    private extractContextAroundPattern;
    /**
     * Get nested value from object using dot notation
     */
    private getNestedValue;
}
