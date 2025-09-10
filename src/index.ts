// Main exports for programmatic usage
export { Translator } from './core/translator.js'
export type { 
  TranslationOptions, 
  TranslationProgress, 
  ProgressCallback 
} from './core/translator.js'

export { KeyExtractor } from './core/extractor.js'
export type { ExtractionOptions, ExtractionResult } from './core/extractor.js'

export { GroqBatchClient } from './core/groq-client.js'
export type { BatchJobStatus, BatchTranslationResult } from './core/groq-client.js'

export { TranslationMerger } from './core/merger.js'

// Utility exports
export { readFileContent, writeFileContent } from './utils/file-utils.js'
export { ContextAnalyzer } from './utils/context-analyzer.js'

// Load supported languages at runtime
import { readFileContent } from './utils/file-utils.js'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

let _supportedLanguages: any = null

export async function getSupportedLanguages() {
  if (!_supportedLanguages) {
    const content = await readFileContent(join(__dirname, '..', 'config', 'languages.json'))
    _supportedLanguages = JSON.parse(content).supportedLanguages
  }
  return _supportedLanguages
}

/**
 * Quick setup function for common use cases
 */
export async function createTranslator(config: {
  sourceDir?: string
  localesDir?: string
  sourceLanguage?: string
  targetLanguage: string
  groqApiKey: string
  updateMode?: boolean
  dryRun?: boolean
}) {
  const { Translator: TranslatorClass } = await import('./core/translator.js')
  
  return new TranslatorClass({
    sourceDir: config.sourceDir || './src',
    localesDir: config.localesDir || './locales',
    sourceLanguage: config.sourceLanguage || 'en',
    targetLanguage: config.targetLanguage,
    groqApiKey: config.groqApiKey,
    updateMode: config.updateMode || false,
    dryRun: config.dryRun || false
  })
}