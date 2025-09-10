export interface FileInfo {
    path: string;
    content: string;
    relativePath: string;
}
export interface JSONTranslations {
    [key: string]: string | JSONTranslations;
}
/**
 * Read file content safely
 */
export declare function readFileContent(filePath: string): Promise<string>;
/**
 * Write file content safely, creating directories if needed
 */
export declare function writeFileContent(filePath: string, content: string): Promise<void>;
/**
 * Check if file exists
 */
export declare function fileExists(filePath: string): Promise<boolean>;
/**
 * Find all TypeScript/JavaScript files that might contain i18n usage
 */
export declare function findSourceFiles(rootDir: string): Promise<FileInfo[]>;
/**
 * Find all existing translation JSON files
 */
export declare function findTranslationFiles(localesDir: string): Promise<FileInfo[]>;
/**
 * Parse JSON file safely
 */
export declare function parseJSON<T = JSONTranslations>(content: string, filePath?: string): T;
/**
 * Stringify JSON with consistent formatting
 */
export declare function stringifyJSON(obj: any, indent?: number): string;
/**
 * Get all flat keys from nested object
 */
export declare function getFlatKeys(obj: JSONTranslations, prefix?: string): string[];
/**
 * Set nested object value by dot notation key
 */
export declare function setNestedValue(obj: JSONTranslations, key: string, value: string): void;
/**
 * Get nested object value by dot notation key
 */
export declare function getNestedValue(obj: JSONTranslations, key: string): string | undefined;
/**
 * Create backup of file
 */
export declare function createBackup(filePath: string): Promise<string>;
