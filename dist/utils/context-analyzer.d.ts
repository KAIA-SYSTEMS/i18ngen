export interface TranslationKey {
    key: string;
    namespace: string;
    value: string;
    context: ContextInfo;
}
export interface ContextInfo {
    type: ContextType;
    usage: string[];
    component?: string;
    description: string;
}
export type ContextType = 'ui_button' | 'ui_label' | 'ui_placeholder' | 'error_message' | 'success_message' | 'navigation' | 'tooltip' | 'dialog' | 'notification' | 'content' | 'action' | 'title' | 'time' | 'status' | 'accessibility';
/**
 * Analyze code context to determine translation key usage
 */
export declare class ContextAnalyzer {
    private static readonly UI_BUTTON_PATTERNS;
    private static readonly UI_LABEL_PATTERNS;
    private static readonly UI_PLACEHOLDER_PATTERNS;
    private static readonly ERROR_PATTERNS;
    private static readonly SUCCESS_PATTERNS;
    private static readonly NAVIGATION_PATTERNS;
    private static readonly TOOLTIP_PATTERNS;
    private static readonly DIALOG_PATTERNS;
    private static readonly TIME_PATTERNS;
    private static readonly ACCESSIBILITY_PATTERNS;
    /**
     * Analyze context for a translation key usage
     */
    static analyzeContext(key: string, sourceCode: string, componentName?: string): ContextInfo;
    /**
     * Find all usage patterns for a translation key
     */
    private static findUsagePatterns;
    /**
     * Determine the most likely context type for a translation key
     */
    private static determineContextType;
    /**
     * Check if text matches any of the given patterns
     */
    private static matchesPatterns;
    /**
     * Generate a description for the translation context
     */
    private static generateDescription;
    /**
     * Extract component name from file path or content
     */
    static extractComponentName(filePath: string, content: string): string | undefined;
}
