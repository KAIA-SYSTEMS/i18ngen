# 🌍 i18ngen - Intelligent Translation Generator

> Automatically extract i18n keys from your codebase and generate high-quality translations using Groq's powerful AI models at 50% lower cost with batch processing.

[![npm version](https://badge.fury.io/js/%40yourname%2Fi18ngen.svg)](https://badge.fury.io/js/%40yourname%2Fi18ngen)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js CI](https://github.com/yourusername/i18ngen/workflows/Node.js%20CI/badge.svg)](https://github.com/yourusername/i18ngen/actions)

## ✨ Features

- 🤖 **AI-Powered Translations** - Uses Groq's advanced models for context-aware translations
- 💰 **Cost-Effective** - 50% cost reduction through Groq's Batch API
- 🔍 **Smart Key Extraction** - Automatically finds i18n keys in your React/TypeScript codebase
- ⚡ **Batch Processing** - Efficient batch translation of hundreds of keys
- 🎯 **Context-Aware** - Analyzes code context for accurate translations
- 🔄 **Incremental Updates** - Only translates new or missing keys
- 🌐 **50+ Languages** - Support for all major languages including RTL
- 📦 **Zero Config** - Works out of the box with sensible defaults
- 🛠️ **Programmatic API** - Use as CLI tool or import in your Node.js projects

## 🚀 Quick Start

### Global Installation (Recommended)

```bash
npm install -g @yourname/i18ngen
# or
yarn global add @yourname/i18ngen
# or
pnpm add -g @yourname/i18ngen
```

### Project Installation

```bash
npm install @yourname/i18ngen
# or
yarn add @yourname/i18ngen
# or  
pnpm add @yourname/i18ngen
```

### Setup

1. **Get a Groq API key** from [Groq Console](https://console.groq.com/keys)

2. **Set your API key**:
   ```bash
   export GROQ_API_KEY="your-api-key-here"
   # or create a .env file in your project root
   echo "GROQ_API_KEY=your-api-key-here" > .env
   ```

3. **Generate your first translation**:
   ```bash
   i18ngen translate --target es
   ```

## 📖 Usage

### CLI Usage

#### Basic Translation
```bash
# Translate to Spanish
i18ngen translate --target es

# Translate to Brazilian Portuguese with source specification
i18ngen translate --target pt-BR --source en

# Only translate missing keys (incremental update)
i18ngen translate --target fr --update

# Dry run to see what would be translated
i18ngen translate --target de --dry-run
```

#### Advanced Options
```bash
# Custom source and locales directories
i18ngen translate --target ja \
  --source-dir ./src \
  --locales-dir ./public/locales

# Specify API key inline
i18ngen translate --target ko --api-key "your-api-key"
```

#### Batch Job Management
```bash
# Check status of all batch jobs
i18ngen status

# Check specific batch job
i18ngen status --job batch_abc123

# Cancel a running batch job
i18ngen cancel --job batch_abc123

# List all supported languages
i18ngen languages
```

### Programmatic Usage

```typescript
import { createTranslator, Translator, getSupportedLanguages } from '@yourname/i18ngen'

// Quick setup
const translator = await createTranslator({
  targetLanguage: 'es',
  groqApiKey: process.env.GROQ_API_KEY!,
  sourceDir: './src',
  localesDir: './locales'
})

// Translate with progress tracking
const result = await translator.translate((progress) => {
  console.log(`${progress.phase}: ${progress.message}`)
})

console.log(`Translated ${result.successfulKeys} keys`)
```

#### Advanced Programmatic Usage

```typescript
import { 
  Translator, 
  KeyExtractor, 
  GroqBatchClient,
  type TranslationOptions 
} from '@yourname/i18ngen'

// Full configuration
const options: TranslationOptions = {
  sourceDir: './app',
  localesDir: './public/locales',
  sourceLanguage: 'en',
  targetLanguage: 'fr',
  groqApiKey: process.env.GROQ_API_KEY!,
  updateMode: true,
  dryRun: false
}

const translator = new Translator(options)

// Get supported languages
const languages = await getSupportedLanguages()
console.log('Available languages:', Object.keys(languages))

// Extract keys only
const extractor = new KeyExtractor({
  sourceDir: './src',
  localesDir: './locales',
  sourceLanguage: 'en'
})

const extraction = await extractor.extract()
console.log('Found keys:', extraction.keys)
```

## 📁 Project Structure

i18ngen expects your project to follow this structure:

```
your-project/
├── src/                    # Source code (configurable)
│   ├── components/
│   │   └── Button.tsx      # Contains: t('button.save')
│   └── pages/
│       └── Home.tsx        # Contains: t('home.title')
├── locales/                # Translations (configurable)
│   ├── en/                 # Source language
│   │   └── common.json     # { "button": { "save": "Save" } }
│   └── es/                 # Generated target language
│       └── common.json     # { "button": { "save": "Guardar" } }
└── .env                    # GROQ_API_KEY=your-key
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `GROQ_API_KEY` | Your Groq API key | Required |
| `I18NGEN_BATCH_DIR` | Directory for batch job files | `./i18ngen/batch-jobs` |
| `I18NGEN_TRANSLATIONS_DIR` | Directory for translation cache | `./i18ngen/translations` |

### Supported File Patterns

i18ngen automatically extracts keys from these patterns:

```typescript
// React/Next.js patterns
t('key.name')
t("key.name")
t(`key.name`)
t('key.name', { variable })

// Next.js patterns  
useTranslations()('key.name')
getTranslations()('key.name')

// Object destructuring
const { buttonText } = t('buttons')
```

## 🌐 Supported Languages

i18ngen supports 50+ languages including:

- **European**: Spanish (es), French (fr), German (de), Italian (it), Portuguese (pt), Dutch (nl), Swedish (sv), Norwegian (no), Danish (da), Finnish (fi), Polish (pl), Czech (cs), Hungarian (hu), Romanian (ro), Bulgarian (bg), Croatian (hr), Serbian (sr), Slovak (sk), Slovenian (sl), Estonian (et), Latvian (lv), Lithuanian (lt), Greek (el)

- **Asian**: Chinese Simplified (zh), Chinese Traditional (zh-TW), Japanese (ja), Korean (ko), Hindi (hi), Thai (th), Vietnamese (vi), Indonesian (id), Malay (ms), Tagalog (tl), Mongolian (mn)

- **Middle Eastern & RTL**: Arabic (ar), Hebrew (he), Persian (fa), Urdu (ur), Turkish (tr)

- **Regional Variants**: Brazilian Portuguese (pt-BR), Canadian French (fr-CA), Mexican Spanish (es-MX), British English (en-GB)

- **Others**: Russian (ru), Ukrainian (uk), Bengali (bn), Tamil (ta), Telugu (te), Gujarati (gu), Marathi (mr), Kannada (kn), Malayalam (ml), Punjabi (pa), Nepali (ne), Sinhala (si), Burmese (my), Khmer (km), Lao (lo), Georgian (ka), Armenian (hy), Kazakh (kk), Uzbek (uz), Azerbaijani (az), Albanian (sq), Macedonian (mk), Bosnian (bs), Welsh (cy), Irish (ga), Icelandic (is), Maltese (mt), Luxembourgish (lb)

View all supported languages:
```bash
i18ngen languages
```

## 💸 Cost Optimization

i18ngen uses Groq's Batch API for significant cost savings:

| Method | Cost per 1M tokens | Cost for 1000 translations |
|--------|--------------------|----------------------------|
| Real-time API | ~$0.059 | ~$0.059 |
| **Batch API (i18ngen)** | **~$0.030** | **~$0.030** |

**🎯 50% cost reduction** while maintaining the same quality!

### Batch Processing Benefits

- ⚡ **Automatic batching** of translation requests
- 📊 **Progress tracking** with detailed status updates  
- 🔄 **Retry logic** for failed translations
- ⏱️ **Optimal timing** - batches complete in 10-60 seconds
- 💾 **Caching** to avoid re-translating existing keys

## 📊 Example Output

```bash
$ i18ngen translate --target es

🌍 i18ngen - Intelligent Translation Generator
Source: en → Target: es
Mode: Full

🔍 Extracting keys from ./src...
📋 Found 247 keys to translate
🚀 Creating batch translation job...
⏳ Waiting for batch processing... (batch_abc123)
📥 Retrieving translations...
🔄 Merging translations into ./locales/es/

✅ Translation completed!
📊 Results:
   Total keys: 247
   Successful: 245
   Failed: 2
   Batch ID: batch_abc123

🎉 Translations saved to ./locales/es/
```

## 🛠️ Development

### Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Install dependencies: `npm install`
4. Make your changes
5. Run tests: `npm test`
6. Build: `npm run build`
7. Commit: `git commit -m 'Add amazing feature'`
8. Push: `git push origin feature/amazing-feature`
9. Open a Pull Request

### Building from Source

```bash
git clone https://github.com/yourusername/i18ngen.git
cd i18ngen
npm install
npm run build
npm link  # Use locally
```

## ❓ FAQ

### Q: How accurate are the translations?
**A:** i18ngen uses Groq's advanced language models with code context analysis for highly accurate, contextually appropriate translations. The system understands UI context, variable interpolation, and technical terminology.

### Q: Can I use this with frameworks other than React?
**A:** Currently optimized for React/Next.js patterns, but the key extraction is configurable. Vue, Angular, and other framework support is on the roadmap.

### Q: How do I handle pluralization?
**A:** i18ngen preserves ICU MessageFormat patterns and detects pluralization keys automatically. Complex plural forms are translated contextually.

### Q: What about very large codebases?
**A:** Batch processing scales efficiently. Large projects (1000+ keys) typically complete in 2-5 minutes with full progress tracking.

### Q: How do I customize the key extraction?
**A:** Currently uses proven patterns. Custom extraction patterns and configuration files are planned for future releases.

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Groq](https://groq.com) for providing fast, cost-effective AI inference
- The open-source community for inspiration and feedback

---

**Happy translating! 🌍✨**

Made with ❤️ by the i18ngen team