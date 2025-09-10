import Groq from 'groq-sdk';
import { writeFileContent, readFileContent } from '../utils/file-utils.js';
import { join } from 'path';
/**
 * Groq Batch API client for cost-effective translations
 */
export class GroqBatchClient {
    client;
    batchDir;
    constructor(apiKey, batchDir) {
        this.client = new Groq({ apiKey });
        this.batchDir = batchDir;
    }
    /**
     * Create a batch translation job
     */
    async createBatchJob(request) {
        console.log(`🚀 Creating batch job for ${request.keys.length} keys to ${request.targetLanguage}`);
        // Prepare batch file
        const batchFilePath = await this.prepareBatchFile(request);
        // Upload batch file
        console.log('📤 Uploading batch file to Groq...');
        const file = await this.client.files.create({
            file: await this.createFileStream(batchFilePath),
            purpose: 'batch'
        });
        // Create batch job
        console.log('🎯 Creating batch job...');
        console.log(`📋 Batch parameters: file_id=${file.id}, endpoint=/v1/chat/completions, window=24h`);
        let batch;
        try {
            batch = await this.client.batches.create({
                input_file_id: file.id,
                endpoint: '/v1/chat/completions',
                completion_window: '24h' // 24 hours for 50% discount
            });
            console.log(`✅ Batch created successfully: ${JSON.stringify(batch, null, 2)}`);
        }
        catch (error) {
            console.error(`❌ Batch creation failed:`, error);
            throw error;
        }
        console.log(`✅ Batch job created with ID: ${batch.id}`);
        // Save job metadata
        await this.saveBatchMetadata(batch.id, request, file.id);
        return batch.id;
    }
    /**
     * Check batch job status
     */
    async getBatchStatus(batchId) {
        const batch = await this.client.batches.retrieve(batchId);
        return {
            id: batch.id,
            status: batch.status,
            createdAt: batch.created_at,
            completedAt: batch.completed_at || undefined,
            requestCounts: {
                total: batch.request_counts?.total || 0,
                completed: batch.request_counts?.completed || 0,
                failed: batch.request_counts?.failed || 0
            }
        };
    }
    /**
     * Retrieve completed batch results
     */
    async getBatchResults(batchId) {
        console.log(`📥 Retrieving results for batch ${batchId}`);
        const batch = await this.client.batches.retrieve(batchId);
        if (batch.status !== 'completed') {
            throw new Error(`Batch ${batchId} is not completed (status: ${batch.status})`);
        }
        if (!batch.output_file_id) {
            throw new Error(`Batch ${batchId} has no output file`);
        }
        // Download results file
        const outputFile = await this.client.files.content(batch.output_file_id);
        const resultsText = await outputFile.text();
        // Parse results
        const translations = {};
        const failedKeys = [];
        const results = resultsText.trim().split('\n');
        for (const line of results) {
            try {
                const result = JSON.parse(line);
                const customId = result.custom_id;
                if (result.response?.body?.choices?.[0]?.message?.content) {
                    let translatedText = result.response.body.choices[0].message.content.trim();
                    // Try to parse as JSON response format
                    try {
                        const jsonResponse = JSON.parse(translatedText);
                        if (jsonResponse.translation) {
                            translatedText = jsonResponse.translation;
                        }
                        else if (typeof jsonResponse === 'string') {
                            translatedText = jsonResponse;
                        }
                    }
                    catch {
                        // If not JSON, use the raw text (fallback for models that don't support JSON mode)
                        // Remove any surrounding quotes that might have been added
                        if (translatedText.startsWith('"') && translatedText.endsWith('"')) {
                            translatedText = translatedText.slice(1, -1);
                        }
                    }
                    translations[customId] = translatedText;
                }
                else {
                    failedKeys.push(customId);
                }
            }
            catch (error) {
                console.warn(`Failed to parse result line: ${line}`);
            }
        }
        const metadata = await this.loadBatchMetadata(batchId);
        console.log(`✅ Retrieved ${Object.keys(translations).length} successful translations`);
        console.log(`❌ ${failedKeys.length} failed translations`);
        return {
            translations,
            batchId,
            completedAt: new Date(batch.completed_at * 1000),
            totalKeys: metadata?.totalKeys || batch.request_counts?.total || 0,
            successfulKeys: Object.keys(translations).length,
            failedKeys
        };
    }
    /**
     * Prepare JSONL batch file for Groq API
     */
    async prepareBatchFile(request) {
        const batchLines = [];
        for (const key of request.keys) {
            const customId = `${key.namespace}.${key.key}`;
            const prompt = await this.createTranslationPrompt(key, request.targetLanguage, request.sourceLanguage);
            const batchItem = {
                custom_id: customId,
                method: 'POST',
                url: '/v1/chat/completions',
                body: {
                    model: 'meta-llama/llama-4-scout-17b-16e-instruct', // Llama 4 Scout for best translation quality
                    messages: [
                        {
                            role: 'system',
                            content: 'You are a professional translator specializing in UI/UX text. You must respond with valid JSON containing only the translation. Never include quotes around the translated text unless they are part of the actual content.'
                        },
                        {
                            role: 'user',
                            content: prompt
                        }
                    ],
                    max_tokens: 200,
                    temperature: 0.1, // Low temperature for consistent translations
                    response_format: { type: 'json_object' }
                }
            };
            // Ensure proper JSON serialization without embedded newlines
            const jsonLine = JSON.stringify(batchItem).replace(/\n/g, '\\n').replace(/\r/g, '\\r');
            batchLines.push(jsonLine);
        }
        const batchFilePath = join(this.batchDir, `batch-${Date.now()}.jsonl`);
        // Ensure proper JSONL format with newlines between objects and at end
        const content = batchLines.join('\n') + '\n';
        await writeFileContent(batchFilePath, content);
        console.log(`📝 Prepared batch file with ${batchLines.length} requests: ${batchFilePath}`);
        return batchFilePath;
    }
    /**
     * Create context-aware translation prompt
     */
    async createTranslationPrompt(key, targetLanguage, sourceLanguage) {
        const languageConfig = await import('../../config/languages.json', { with: { type: 'json' } });
        const supportedLanguages = languageConfig.default?.supportedLanguages || languageConfig.supportedLanguages;
        const targetLangInfo = supportedLanguages[targetLanguage];
        const sourceLangInfo = supportedLanguages[sourceLanguage];
        const contextDescription = this.getContextDescription(key.context.type);
        return `Translate this ${sourceLanguage} ${key.context.type} text to ${targetLanguage}:

Original text: "${key.value}"

Context: ${key.context.description}
Usage type: ${contextDescription}
${key.context.component ? `Component: ${key.context.component}` : ''}

Target language: ${targetLangInfo?.nativeName || targetLanguage}
Source language: ${sourceLangInfo?.nativeName || sourceLanguage}

Requirements:
- Maintain the same tone and style
- Keep any placeholder variables (like {{variable}}) unchanged
- Consider cultural context for the target audience
- Use appropriate formality level for UI text
- Respond with valid JSON format: {"translation": "your translated text here"}
- Never add extra quotes around the translation unless they are part of the original content

Respond with JSON:`;
    }
    /**
     * Get human-readable context description
     */
    getContextDescription(contextType) {
        const descriptions = {
            ui_button: 'clickable button or action element',
            ui_label: 'form field label or UI element label',
            ui_placeholder: 'input field placeholder text',
            error_message: 'error or warning message shown to users',
            success_message: 'success confirmation message',
            navigation: 'navigation menu item or link',
            tooltip: 'tooltip or help text',
            dialog: 'dialog box or modal content',
            notification: 'notification or alert message',
            content: 'general content or description text',
            action: 'action verb or command',
            title: 'page title, section heading, or card title',
            time: 'time-related text (relative time, dates, etc.)',
            status: 'status indicator or state description',
            accessibility: 'screen reader or accessibility text'
        };
        return descriptions[contextType] || 'general UI text';
    }
    /**
     * Create file stream for Groq API upload
     */
    async createFileStream(filePath) {
        const content = await readFileContent(filePath);
        return new File([content], filePath.split('/').pop() || 'batch.jsonl', {
            type: 'application/jsonl'
        });
    }
    /**
     * Save batch job metadata
     */
    async saveBatchMetadata(batchId, request, fileId) {
        const metadata = {
            batchId,
            fileId,
            targetLanguage: request.targetLanguage,
            sourceLanguage: request.sourceLanguage,
            totalKeys: request.keys.length,
            namespaces: [...new Set(request.keys.map(k => k.namespace))],
            createdAt: new Date().toISOString()
        };
        const metadataPath = join(this.batchDir, `${batchId}-metadata.json`);
        await writeFileContent(metadataPath, JSON.stringify(metadata, null, 2));
    }
    /**
     * Load batch job metadata
     */
    async loadBatchMetadata(batchId) {
        try {
            const metadataPath = join(this.batchDir, `${batchId}-metadata.json`);
            const content = await readFileContent(metadataPath);
            return JSON.parse(content);
        }
        catch {
            return null;
        }
    }
    /**
     * List all batch jobs
     */
    async listBatchJobs() {
        const batches = await this.client.batches.list();
        return batches.data.map(batch => ({
            id: batch.id,
            status: batch.status,
            createdAt: batch.created_at,
            completedAt: batch.completed_at || undefined,
            requestCounts: {
                total: batch.request_counts?.total || 0,
                completed: batch.request_counts?.completed || 0,
                failed: batch.request_counts?.failed || 0
            }
        }));
    }
    /**
     * Cancel a batch job
     */
    async cancelBatch(batchId) {
        await this.client.batches.cancel(batchId);
        console.log(`🛑 Cancelled batch job: ${batchId}`);
    }
}
