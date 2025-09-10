import { GroqBatchClient, type BatchTranslationResult } from './groq-client.js'
import { KeyExtractor, type ExtractionResult } from './extractor.js'
import { TranslationMerger } from './merger.js'
import { mkdir } from 'fs/promises'
import { join } from 'path'

export interface TranslationOptions {
  sourceDir: string
  localesDir: string
  sourceLanguage: string
  targetLanguage: string
  groqApiKey: string
  updateMode?: boolean // Only translate missing keys
  dryRun?: boolean     // Show what would be done without actual translation
}

export interface TranslationProgress {
  phase: 'extracting' | 'preparing' | 'translating' | 'waiting' | 'retrieving' | 'merging' | 'completed'
  message: string
  progress?: number
  total?: number
}

export type ProgressCallback = (progress: TranslationProgress) => void

/**
 * Main translation orchestrator
 */
export class Translator {
  private readonly options: TranslationOptions
  private readonly groqClient: GroqBatchClient
  private readonly extractor: KeyExtractor
  private readonly merger: TranslationMerger

  constructor(options: TranslationOptions) {
    this.options = options
    
    // Initialize components
    const batchDir = join(process.cwd(), 'i18ngen', 'batch-jobs')
    this.groqClient = new GroqBatchClient(options.groqApiKey, batchDir)
    
    this.extractor = new KeyExtractor({
      sourceDir: options.sourceDir,
      localesDir: options.localesDir,
      sourceLanguage: options.sourceLanguage
    })

    this.merger = new TranslationMerger({
      localesDir: options.localesDir,
      targetLanguage: options.targetLanguage,
      createBackups: true
    })
  }

  /**
   * Run the complete translation process
   */
  async translate(onProgress?: ProgressCallback): Promise<BatchTranslationResult> {
    try {
      // Ensure batch directory exists
      await mkdir(join(process.cwd(), 'i18ngen', 'batch-jobs'), { recursive: true })
      await mkdir(join(process.cwd(), 'i18ngen', 'translations'), { recursive: true })

      onProgress?.({
        phase: 'extracting',
        message: 'Extracting translation keys from source code...'
      })

      // Extract all translation keys
      const extraction = await this.extractor.extract()

      onProgress?.({
        phase: 'preparing',
        message: `Found ${extraction.totalKeys} keys, preparing translation batch...`
      })

      // Filter keys for translation (if update mode)
      let keysToTranslate = this.options.updateMode
        ? await this.getKeysToTranslate(extraction)
        : extraction.keys

      if (keysToTranslate.length === 0) {
        onProgress?.({
          phase: 'completed',
          message: 'No keys need translation - all translations are up to date!'
        })

        return {
          translations: {},
          batchId: 'no-op',
          completedAt: new Date(),
          totalKeys: 0,
          successfulKeys: 0,
          failedKeys: []
        }
      }

      console.log(`📋 Translating ${keysToTranslate.length} keys to ${this.options.targetLanguage}`)

      if (this.options.dryRun) {
        onProgress?.({
          phase: 'completed',
          message: `Dry run: Would translate ${keysToTranslate.length} keys`
        })

        console.log('🔍 Dry run - Keys that would be translated:')
        for (const key of keysToTranslate) {
          console.log(`  ${key.namespace}.${key.key}: "${key.value}"`)
        }

        return {
          translations: {},
          batchId: 'dry-run',
          completedAt: new Date(),
          totalKeys: keysToTranslate.length,
          successfulKeys: 0,
          failedKeys: []
        }
      }

      // Create batch translation job
      const batchId = await this.groqClient.createBatchJob({
        keys: keysToTranslate,
        targetLanguage: this.options.targetLanguage,
        sourceLanguage: this.options.sourceLanguage
      })

      onProgress?.({
        phase: 'waiting',
        message: `Batch job ${batchId} submitted. Waiting for completion...`
      })

      // Wait for completion
      const result = await this.waitForCompletion(batchId, onProgress)

      onProgress?.({
        phase: 'merging',
        message: 'Merging translations into locale files...'
      })

      // Merge results into locale files
      await this.merger.mergeTranslations(result.translations, extraction.namespaces)

      onProgress?.({
        phase: 'completed',
        message: `Successfully translated ${result.successfulKeys}/${result.totalKeys} keys`
      })

      return result

    } catch (error) {
      console.error('❌ Translation failed:', error)
      throw error
    }
  }

  /**
   * Get keys that need translation (for update mode)
   */
  private async getKeysToTranslate(extraction: ExtractionResult) {
    const existingTranslations = await this.merger.loadExistingTranslations()
    
    return extraction.keys.filter(key => {
      const namespaceTranslations = existingTranslations[key.namespace]
      if (!namespaceTranslations) return true

      const existingValue = this.getNestedValue(namespaceTranslations, key.key)
      return !existingValue
    })
  }

  /**
   * Wait for batch job completion with polling
   */
  private async waitForCompletion(
    batchId: string, 
    onProgress?: ProgressCallback
  ): Promise<BatchTranslationResult> {
    const pollInterval = 30000 // 30 seconds
    const maxWaitTime = 24 * 60 * 60 * 1000 // 24 hours

    const startTime = Date.now()

    while (Date.now() - startTime < maxWaitTime) {
      const status = await this.groqClient.getBatchStatus(batchId)
      
      onProgress?.({
        phase: 'waiting',
        message: `Batch ${batchId} status: ${status.status}`,
        progress: status.requestCounts.completed,
        total: status.requestCounts.total
      })

      if (status.status === 'completed') {
        onProgress?.({
          phase: 'retrieving',
          message: 'Batch completed! Retrieving results...'
        })
        
        return await this.groqClient.getBatchResults(batchId)
      }

      if (status.status === 'expired' || status.status === 'cancelled') {
        throw new Error(`Batch job ${batchId} ${status.status}`)
      }

      // Wait before next poll
      await new Promise(resolve => setTimeout(resolve, pollInterval))
    }

    throw new Error(`Batch job ${batchId} timed out after 24 hours`)
  }

  /**
   * Get nested value from object using dot notation
   */
  private getNestedValue(obj: any, key: string): string | undefined {
    const keys = key.split('.')
    let current = obj
    
    for (const k of keys) {
      if (typeof current !== 'object' || current === null || !(k in current)) {
        return undefined
      }
      current = current[k]
    }
    
    return typeof current === 'string' ? current : undefined
  }

  /**
   * Check batch job status
   */
  async getJobStatus(batchId: string) {
    return await this.groqClient.getBatchStatus(batchId)
  }

  /**
   * List all batch jobs
   */
  async listJobs() {
    return await this.groqClient.listBatchJobs()
  }

  /**
   * Cancel a batch job
   */
  async cancelJob(batchId: string) {
    return await this.groqClient.cancelBatch(batchId)
  }
}