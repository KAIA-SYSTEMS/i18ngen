// Removed unused import
/**
 * Analyze code context to determine translation key usage
 */
export class ContextAnalyzer {
    static UI_BUTTON_PATTERNS = [
        /Button.*children.*t\(/,
        /<Button[^>]*>.*?t\(/,
        /onClick.*t\(/,
        /button.*text.*t\(/,
        /\bconfirm\b.*t\(/i,
        /\bcancel\b.*t\(/i,
        /\bsubmit\b.*t\(/i,
        /\bcontinue\b.*t\(/i,
        /\bsave\b.*t\(/i,
        /\bdelete\b.*t\(/i,
    ];
    static UI_LABEL_PATTERNS = [
        /label.*t\(/i,
        /<Label[^>]*>.*?t\(/,
        /htmlFor.*t\(/,
        /fieldset.*legend.*t\(/,
        /FormField.*label.*t\(/,
    ];
    static UI_PLACEHOLDER_PATTERNS = [
        /placeholder.*t\(/i,
        /placeholder.*=.*t\(/,
    ];
    static ERROR_PATTERNS = [
        /error.*t\(/i,
        /Error.*t\(/,
        /throw.*t\(/,
        /catch.*t\(/,
        /\.error\b.*t\(/,
        /errorMessage.*t\(/,
        /validation.*t\(/i,
    ];
    static SUCCESS_PATTERNS = [
        /success.*t\(/i,
        /Success.*t\(/,
        /toast.*success.*t\(/,
        /notification.*success.*t\(/,
        /\.success\b.*t\(/,
    ];
    static NAVIGATION_PATTERNS = [
        /nav.*t\(/i,
        /Navigation.*t\(/,
        /MenuItem.*t\(/,
        /Link.*t\(/,
        /href.*t\(/,
        /router.*t\(/,
    ];
    static TOOLTIP_PATTERNS = [
        /tooltip.*t\(/i,
        /Tooltip.*t\(/,
        /title.*t\(/i,
        /aria-label.*t\(/,
        /hint.*t\(/i,
    ];
    static DIALOG_PATTERNS = [
        /dialog.*t\(/i,
        /Dialog.*t\(/,
        /Modal.*t\(/,
        /alert.*t\(/i,
        /confirm.*t\(/i,
    ];
    static TIME_PATTERNS = [
        /time.*t\(/i,
        /date.*t\(/i,
        /ago.*t\(/i,
        /minutes?.*t\(/i,
        /hours?.*t\(/i,
        /days?.*t\(/i,
    ];
    static ACCESSIBILITY_PATTERNS = [
        /aria-.*t\(/,
        /screenReader.*t\(/,
        /sr-only.*t\(/,
        /accessibility.*t\(/i,
    ];
    /**
     * Analyze context for a translation key usage
     */
    static analyzeContext(key, sourceCode, componentName) {
        const usage = this.findUsagePatterns(key, sourceCode);
        const type = this.determineContextType(key, sourceCode, usage);
        const description = this.generateDescription(key, type, componentName);
        return {
            type,
            usage,
            component: componentName || undefined,
            description
        };
    }
    /**
     * Find all usage patterns for a translation key
     */
    static findUsagePatterns(key, sourceCode) {
        const patterns = [];
        const lines = sourceCode.split('\n');
        // Find lines containing the translation key
        const keyPattern = new RegExp(`['"\`]${key.replace('.', '\\.')}['"\`]`, 'g');
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (keyPattern.test(line)) {
                // Include context: previous line, current line, next line
                const context = [
                    lines[i - 1]?.trim(),
                    line.trim(),
                    lines[i + 1]?.trim()
                ].filter(Boolean).join(' ');
                patterns.push(context);
            }
        }
        return patterns;
    }
    /**
     * Determine the most likely context type for a translation key
     */
    static determineContextType(key, sourceCode, usage) {
        const combined = [key, sourceCode, ...usage].join(' ').toLowerCase();
        // Check patterns in order of specificity
        if (this.matchesPatterns(combined, this.UI_BUTTON_PATTERNS)) {
            return 'ui_button';
        }
        if (this.matchesPatterns(combined, this.UI_PLACEHOLDER_PATTERNS)) {
            return 'ui_placeholder';
        }
        if (this.matchesPatterns(combined, this.UI_LABEL_PATTERNS)) {
            return 'ui_label';
        }
        if (this.matchesPatterns(combined, this.ERROR_PATTERNS)) {
            return 'error_message';
        }
        if (this.matchesPatterns(combined, this.SUCCESS_PATTERNS)) {
            return 'success_message';
        }
        if (this.matchesPatterns(combined, this.NAVIGATION_PATTERNS)) {
            return 'navigation';
        }
        if (this.matchesPatterns(combined, this.TOOLTIP_PATTERNS)) {
            return 'tooltip';
        }
        if (this.matchesPatterns(combined, this.DIALOG_PATTERNS)) {
            return 'dialog';
        }
        if (this.matchesPatterns(combined, this.TIME_PATTERNS)) {
            return 'time';
        }
        if (this.matchesPatterns(combined, this.ACCESSIBILITY_PATTERNS)) {
            return 'accessibility';
        }
        // Fallback based on key structure
        if (key.includes('title') || key.includes('heading')) {
            return 'title';
        }
        if (key.includes('action') || key.includes('button') || key.includes('click')) {
            return 'action';
        }
        if (key.includes('status') || key.includes('state')) {
            return 'status';
        }
        if (key.includes('notification') || key.includes('toast') || key.includes('alert')) {
            return 'notification';
        }
        // Default fallback
        return 'content';
    }
    /**
     * Check if text matches any of the given patterns
     */
    static matchesPatterns(text, patterns) {
        return patterns.some(pattern => pattern.test(text));
    }
    /**
     * Generate a description for the translation context
     */
    static generateDescription(key, type, componentName) {
        const keyParts = key.split('.');
        const lastPart = keyParts[keyParts.length - 1] || key;
        const typeDescriptions = {
            ui_button: `Button text for "${lastPart}" action`,
            ui_label: `Label text for "${lastPart}" field`,
            ui_placeholder: `Placeholder text for "${lastPart}" input`,
            error_message: `Error message for "${lastPart}" scenario`,
            success_message: `Success message for "${lastPart}" action`,
            navigation: `Navigation link text for "${lastPart}"`,
            tooltip: `Tooltip text for "${lastPart}" element`,
            dialog: `Dialog content for "${lastPart}"`,
            notification: `Notification message for "${lastPart}"`,
            content: `Content text for "${lastPart}"`,
            action: `Action text for "${lastPart}"`,
            title: `Title or heading text for "${lastPart}"`,
            time: `Time-related text for "${lastPart}"`,
            status: `Status indicator for "${lastPart}"`,
            accessibility: `Screen reader text for "${lastPart}"`
        };
        let description = typeDescriptions[type];
        if (componentName) {
            description += ` (used in ${componentName})`;
        }
        return description;
    }
    /**
     * Extract component name from file path or content
     */
    static extractComponentName(filePath, content) {
        // Try to extract from file name
        const fileName = filePath.split('/').pop()?.replace(/\.(tsx?|jsx?)$/, '');
        if (fileName && fileName !== 'index') {
            return fileName;
        }
        // Try to extract from export statement
        const exportMatch = content.match(/export\s+(?:default\s+)?(?:function\s+|const\s+|class\s+)(\w+)/);
        if (exportMatch?.[1]) {
            return exportMatch[1];
        }
        // Try to extract from function declaration
        const functionMatch = content.match(/(?:function\s+|const\s+)(\w+Component|\w+)\s*[=:]/);
        if (functionMatch?.[1]) {
            return functionMatch[1];
        }
        return undefined;
    }
}
