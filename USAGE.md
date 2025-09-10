# 🚀 Using i18ngen in Any Project

## Quick Setup

1. **Install globally:**
   ```bash
   npm install -g @yourname/i18ngen
   ```

2. **Use in any project:**
   ```bash
   cd your-project/
   export GROQ_API_KEY="your-groq-api-key"
   i18ngen translate --target es
   ```

## Project Integration

### Install as dependency:
```bash
npm install @yourname/i18ngen
```

### Use programmatically:
```typescript
import { createTranslator } from '@yourname/i18ngen'

const translator = await createTranslator({
  targetLanguage: 'fr',
  groqApiKey: process.env.GROQ_API_KEY!,
  sourceDir: './src',          // where your code is
  localesDir: './locales'      // where translations go
})

const result = await translator.translate()
console.log(`✅ Translated ${result.successfulKeys} keys`)
```

## Available Commands

- `i18ngen translate --target <lang>` - Translate to language
- `i18ngen languages` - List supported languages  
- `i18ngen status` - Check batch job status
- `i18ngen cancel --job <id>` - Cancel batch job

## Publishing to NPM

1. Update package.json name: `"@yourname/i18ngen"` → `"@yourusername/i18ngen"`
2. Update author and repository URLs
3. Build: `npm run build`
4. Publish: `npm publish`

## Development

- `npm run build` - Build TypeScript
- `npm run dev` - Run in development mode
- `npm link` - Link globally for testing

The package is now ready for distribution! 🎉