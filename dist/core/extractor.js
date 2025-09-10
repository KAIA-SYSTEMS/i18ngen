import { parseJSON, getFlatKeys } from '../utils/file-utils.js';
import { ContextAnalyzer } from '../utils/context-analyzer.js';
/**
 * Extracts translation keys with their usage context from source code
 */
export class KeyExtractor {
    options;
    constructor(options) {
        this.options = options;
    }
    /**
     * Extract all translation keys from source files and existing translations
     */
    async extract() {
        console.log('🔍 Extracting translation keys...');
        // Load existing translations for the source language
        const sourceTranslations = await this.loadSourceTranslations();
        // Find all source files that might contain i18n usage
        const { findSourceFiles } = await import('../utils/file-utils.js');
        const sourceFiles = await findSourceFiles(this.options.sourceDir);
        console.log(`📁 Found ${sourceFiles.length} source files`);
        const extractedKeys = [];
        const namespaces = new Set();
        // Extract keys from each namespace
        for (const [namespace, translations] of Object.entries(sourceTranslations)) {
            namespaces.add(namespace);
            const flatKeys = getFlatKeys(translations);
            console.log(`🗝️  Found ${flatKeys.length} keys in namespace '${namespace}'`);
            for (const key of flatKeys) {
                const value = this.getNestedValue(translations, key);
                if (value) {
                    // Find usage context for this key
                    const context = await this.findKeyContext(key, namespace, sourceFiles);
                    extractedKeys.push({
                        key,
                        namespace,
                        value,
                        context
                    });
                }
            }
        }
        console.log(`✅ Extracted ${extractedKeys.length} translation keys from ${namespaces.size} namespaces`);
        return {
            keys: extractedKeys,
            namespaces: Array.from(namespaces),
            totalKeys: extractedKeys.length
        };
    }
    /**
     * Load source language translations from locale files
     */
    async loadSourceTranslations() {
        const { findTranslationFiles, readFileContent } = await import('../utils/file-utils.js');
        const { join, basename } = await import('path');
        const localesDir = join(this.options.localesDir, this.options.sourceLanguage);
        console.log(`📂 Loading source translations from: ${localesDir}`);
        try {
            const translationFiles = await findTranslationFiles(localesDir);
            const translations = {};
            for (const file of translationFiles) {
                const namespace = basename(file.path, '.json');
                const content = await readFileContent(file.path);
                translations[namespace] = parseJSON(content, file.path);
            }
            console.log(`📋 Loaded translations for namespaces: ${Object.keys(translations).join(', ')}`);
            return translations;
        }
        catch (error) {
            console.error(`❌ Failed to load source translations: ${error}`);
            throw new Error(`Cannot load source language translations: ${error}`);
        }
    }
    /**
     * Find usage context for a specific translation key
     */
    async findKeyContext(key, namespace, sourceFiles) {
        // Look for key usage in source files
        const usagePatterns = [
            `t('${key}')`, // Standard usage
            `t("${key}")`, // Double quotes
            `t(\`${key}\`)`, // Template literals
            `('${namespace}:${key}')`, // With namespace
            `("${namespace}:${key}")`,
            `(\`${namespace}:${key}\`)`,
            `'${key}'`, // Direct key reference
            `"${key}"`,
            `\`${key}\``
        ];
        let bestMatch = null;
        let matchScore = 0;
        for (const file of sourceFiles) {
            for (const pattern of usagePatterns) {
                if (file.content.includes(pattern)) {
                    // Score based on pattern specificity
                    const score = this.getPatternScore(pattern);
                    if (score > matchScore) {
                        matchScore = score;
                        bestMatch = {
                            file,
                            context: this.extractContextAroundPattern(file.content, pattern)
                        };
                    }
                }
            }
        }
        if (bestMatch) {
            const componentName = ContextAnalyzer.extractComponentName(bestMatch.file.path, bestMatch.file.content);
            return ContextAnalyzer.analyzeContext(key, bestMatch.context, componentName);
        }
        // Fallback: analyze key structure
        return ContextAnalyzer.analyzeContext(key, '', undefined);
    }
    /**
     * Get pattern specificity score (higher = more specific)
     */
    getPatternScore(pattern) {
        if (pattern.includes(':'))
            return 10; // With namespace
        if (pattern.includes('t('))
            return 8; // With translation function
        return 5; // Direct key reference
    }
    /**
     * Extract context around a found pattern
     */
    extractContextAroundPattern(content, pattern) {
        const lines = content.split('\n');
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (line.includes(pattern)) {
                // Return 3 lines of context
                const contextLines = [
                    lines[i - 1]?.trim(),
                    line.trim(),
                    lines[i + 1]?.trim()
                ].filter(Boolean);
                return contextLines.join(' ');
            }
        }
        return pattern;
    }
    /**
     * Get nested value from object using dot notation
     */
    getNestedValue(obj, key) {
        const keys = key.split('.');
        let current = obj;
        for (const k of keys) {
            if (typeof current !== 'object' || current === null || !(k in current)) {
                return undefined;
            }
            current = current[k];
        }
        return typeof current === 'string' ? current : undefined;
    }
}
