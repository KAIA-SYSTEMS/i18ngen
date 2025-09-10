import { readFileContent, writeFileContent, fileExists, parseJSON, stringifyJSON, createBackup, setNestedValue, getNestedValue } from '../utils/file-utils.js';
import { join, dirname } from 'path';
import { mkdir } from 'fs/promises';
/**
 * Merges translated content into existing locale files
 */
export class TranslationMerger {
    options;
    constructor(options) {
        this.options = options;
    }
    /**
     * Merge translations into target locale files
     */
    async mergeTranslations(translations, namespaces) {
        console.log(`🔄 Merging ${Object.keys(translations).length} translations into ${this.options.targetLanguage}`);
        const result = {
            addedKeys: 0,
            updatedKeys: 0,
            skippedKeys: 0,
            namespaces: [],
            backupFiles: []
        };
        // Group translations by namespace
        const translationsByNamespace = this.groupByNamespace(translations);
        // Load existing translations
        const existingTranslations = await this.loadExistingTranslations();
        for (const namespace of namespaces) {
            const namespaceTranslations = translationsByNamespace[namespace] || {};
            if (Object.keys(namespaceTranslations).length === 0) {
                console.log(`📄 No translations for namespace '${namespace}', skipping`);
                continue;
            }
            console.log(`📝 Processing namespace '${namespace}' with ${Object.keys(namespaceTranslations).length} translations`);
            // Merge namespace translations
            const namespaceResult = await this.mergeNamespace(namespace, namespaceTranslations, existingTranslations[namespace] || {});
            result.addedKeys += namespaceResult.addedKeys;
            result.updatedKeys += namespaceResult.updatedKeys;
            result.skippedKeys += namespaceResult.skippedKeys;
            result.namespaces.push(namespace);
            if (namespaceResult.backupFile) {
                result.backupFiles = result.backupFiles || [];
                result.backupFiles.push(namespaceResult.backupFile);
            }
        }
        console.log(`✅ Merge completed:`);
        console.log(`   📈 Added: ${result.addedKeys} keys`);
        console.log(`   🔄 Updated: ${result.updatedKeys} keys`);
        console.log(`   ⏭️  Skipped: ${result.skippedKeys} keys`);
        console.log(`   📁 Namespaces: ${result.namespaces.join(', ')}`);
        return result;
    }
    /**
     * Load existing translations for target language
     */
    async loadExistingTranslations() {
        const targetDir = join(this.options.localesDir, this.options.targetLanguage);
        const translations = {};
        try {
            const { findTranslationFiles } = await import('../utils/file-utils.js');
            const files = await findTranslationFiles(targetDir);
            for (const file of files) {
                const namespace = file.relativePath.replace('.json', '');
                const content = parseJSON(file.content, file.path);
                translations[namespace] = content;
            }
            console.log(`📂 Loaded existing translations for: ${Object.keys(translations).join(', ')}`);
        }
        catch (error) {
            console.log(`📂 No existing translations found for ${this.options.targetLanguage} (this is normal for new languages)`);
        }
        return translations;
    }
    /**
     * Merge translations for a single namespace
     */
    async mergeNamespace(namespace, newTranslations, existingTranslations) {
        const targetFile = join(this.options.localesDir, this.options.targetLanguage, `${namespace}.json`);
        // Create backup if file exists and backup is enabled
        let backupFile;
        if (this.options.createBackups && await fileExists(targetFile)) {
            try {
                backupFile = await createBackup(targetFile);
                console.log(`💾 Created backup: ${backupFile}`);
            }
            catch (error) {
                console.warn(`⚠️  Failed to create backup for ${targetFile}: ${error}`);
            }
        }
        // Start with existing translations or empty object
        const merged = JSON.parse(JSON.stringify(existingTranslations));
        let addedKeys = 0;
        let updatedKeys = 0;
        let skippedKeys = 0;
        for (const [fullKey, translatedValue] of Object.entries(newTranslations)) {
            // Extract key without namespace prefix
            const key = fullKey.startsWith(`${namespace}.`)
                ? fullKey.substring(`${namespace}.`.length)
                : fullKey;
            const existingValue = getNestedValue(merged, key);
            if (!existingValue) {
                // Add new key
                setNestedValue(merged, key, translatedValue);
                addedKeys++;
                console.log(`  ➕ Added: ${key} = "${translatedValue}"`);
            }
            else if (existingValue !== translatedValue) {
                // Update existing key (optional - you might want to skip updates to preserve manual changes)
                setNestedValue(merged, key, translatedValue);
                updatedKeys++;
                console.log(`  🔄 Updated: ${key} = "${translatedValue}" (was: "${existingValue}")`);
            }
            else {
                // Skip identical values
                skippedKeys++;
                console.log(`  ⏭️  Skipped: ${key} (already exists with same value)`);
            }
        }
        // Ensure target directory exists
        await mkdir(dirname(targetFile), { recursive: true });
        // Write merged translations
        const content = stringifyJSON(merged);
        await writeFileContent(targetFile, content);
        console.log(`💾 Saved ${namespace}.json with ${Object.keys(newTranslations).length} processed translations`);
        return {
            addedKeys,
            updatedKeys,
            skippedKeys,
            backupFile: backupFile || undefined
        };
    }
    /**
     * Group translations by namespace
     */
    groupByNamespace(translations) {
        const grouped = {};
        for (const [fullKey, value] of Object.entries(translations)) {
            // fullKey format: "namespace.key" or "namespace.nested.key"
            const dotIndex = fullKey.indexOf('.');
            if (dotIndex === -1) {
                console.warn(`⚠️  Invalid key format (no namespace): ${fullKey}`);
                continue;
            }
            const namespace = fullKey.substring(0, dotIndex);
            if (!grouped[namespace]) {
                grouped[namespace] = {};
            }
            grouped[namespace][fullKey] = value;
        }
        return grouped;
    }
    /**
     * Validate merged translations
     */
    async validateTranslations(namespaces) {
        const errors = [];
        const warnings = [];
        for (const namespace of namespaces) {
            const targetFile = join(this.options.localesDir, this.options.targetLanguage, `${namespace}.json`);
            if (!(await fileExists(targetFile))) {
                errors.push(`Missing translation file: ${targetFile}`);
                continue;
            }
            try {
                const content = await readFileContent(targetFile);
                parseJSON(content, targetFile);
            }
            catch (error) {
                errors.push(`Invalid JSON in ${targetFile}: ${error}`);
            }
        }
        // Check for common issues
        const existingTranslations = await this.loadExistingTranslations();
        for (const [namespace, translations] of Object.entries(existingTranslations)) {
            const flatKeys = this.getFlatKeys(translations);
            // Check for empty values
            const emptyKeys = flatKeys.filter(key => {
                const value = getNestedValue(translations, key);
                return !value || value.trim() === '';
            });
            if (emptyKeys.length > 0) {
                warnings.push(`Namespace '${namespace}' has ${emptyKeys.length} empty translations`);
            }
            // Check for untranslated placeholders (common issue)
            const suspiciousKeys = flatKeys.filter(key => {
                const value = getNestedValue(translations, key);
                return value && /^(TODO|TRANSLATE|FIX|undefined|null)$/i.test(value.trim());
            });
            if (suspiciousKeys.length > 0) {
                warnings.push(`Namespace '${namespace}' has ${suspiciousKeys.length} potentially untranslated keys`);
            }
        }
        return {
            valid: errors.length === 0,
            errors,
            warnings
        };
    }
    /**
     * Get flat keys from nested object
     */
    getFlatKeys(obj, prefix = '') {
        const keys = [];
        for (const [key, value] of Object.entries(obj)) {
            const fullKey = prefix ? `${prefix}.${key}` : key;
            if (typeof value === 'object' && value !== null) {
                keys.push(...this.getFlatKeys(value, fullKey));
            }
            else {
                keys.push(fullKey);
            }
        }
        return keys;
    }
}
