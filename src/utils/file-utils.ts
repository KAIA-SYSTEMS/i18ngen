import { readFile, writeFile, mkdir, access } from 'fs/promises'
import { dirname, relative } from 'path'
import { glob } from 'glob'

export interface FileInfo {
  path: string
  content: string
  relativePath: string
}

export interface JSONTranslations {
  [key: string]: string | JSONTranslations
}

/**
 * Read file content safely
 */
export async function readFileContent(filePath: string): Promise<string> {
  try {
    return await readFile(filePath, 'utf-8')
  } catch (error) {
    throw new Error(`Failed to read file ${filePath}: ${error}`)
  }
}

/**
 * Write file content safely, creating directories if needed
 */
export async function writeFileContent(filePath: string, content: string): Promise<void> {
  try {
    await mkdir(dirname(filePath), { recursive: true })
    await writeFile(filePath, content, 'utf-8')
  } catch (error) {
    throw new Error(`Failed to write file ${filePath}: ${error}`)
  }
}

/**
 * Check if file exists
 */
export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath)
    return true
  } catch {
    return false
  }
}

/**
 * Find all TypeScript/JavaScript files that might contain i18n usage
 */
export async function findSourceFiles(rootDir: string): Promise<FileInfo[]> {
  const patterns = [
    '**/*.{ts,tsx,js,jsx}',
    '!**/node_modules/**',
    '!**/dist/**',
    '!**/build/**',
    '!**/.next/**',
    '!**/coverage/**'
  ]
  
  const files = await glob(patterns, { 
    cwd: rootDir,
    absolute: true 
  })
  
  const fileInfos: FileInfo[] = []
  
  for (const file of files) {
    try {
      const content = await readFileContent(file)
      fileInfos.push({
        path: file,
        content,
        relativePath: relative(rootDir, file)
      })
    } catch (error) {
      console.warn(`Skipping file ${file}: ${error}`)
    }
  }
  
  return fileInfos
}

/**
 * Find all existing translation JSON files
 */
export async function findTranslationFiles(localesDir: string): Promise<FileInfo[]> {
  const pattern = '**/*.json'
  
  const files = await glob(pattern, {
    cwd: localesDir,
    absolute: true
  })
  
  const fileInfos: FileInfo[] = []
  
  for (const file of files) {
    try {
      const content = await readFileContent(file)
      fileInfos.push({
        path: file,
        content,
        relativePath: relative(localesDir, file)
      })
    } catch (error) {
      console.warn(`Skipping translation file ${file}: ${error}`)
    }
  }
  
  return fileInfos
}

/**
 * Parse JSON file safely
 */
export function parseJSON<T = JSONTranslations>(content: string, filePath?: string): T {
  try {
    return JSON.parse(content)
  } catch (error) {
    throw new Error(`Failed to parse JSON ${filePath || 'content'}: ${error}`)
  }
}

/**
 * Stringify JSON with consistent formatting
 */
export function stringifyJSON(obj: any, indent = 2): string {
  return JSON.stringify(obj, null, indent) + '\n'
}

/**
 * Get all flat keys from nested object
 */
export function getFlatKeys(obj: JSONTranslations, prefix = ''): string[] {
  const keys: string[] = []
  
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key
    
    if (typeof value === 'object' && value !== null) {
      keys.push(...getFlatKeys(value, fullKey))
    } else {
      keys.push(fullKey)
    }
  }
  
  return keys
}

/**
 * Set nested object value by dot notation key
 */
export function setNestedValue(obj: JSONTranslations, key: string, value: string): void {
  const keys = key.split('.')
  let current = obj
  
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i]!
    if (!(k in current) || typeof current[k] !== 'object') {
      current[k] = {}
    }
    current = current[k] as JSONTranslations
  }
  
  const lastKey = keys[keys.length - 1]!
  current[lastKey] = value
}

/**
 * Get nested object value by dot notation key
 */
export function getNestedValue(obj: JSONTranslations, key: string): string | undefined {
  const keys = key.split('.')
  let current: any = obj
  
  for (const k of keys) {
    if (typeof current !== 'object' || current === null || !(k in current)) {
      return undefined
    }
    current = current[k]
  }
  
  return typeof current === 'string' ? current : undefined
}

/**
 * Create backup of file
 */
export async function createBackup(filePath: string): Promise<string> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupPath = `${filePath}.backup.${timestamp}`
  
  try {
    const content = await readFileContent(filePath)
    await writeFileContent(backupPath, content)
    return backupPath
  } catch (error) {
    throw new Error(`Failed to create backup of ${filePath}: ${error}`)
  }
}