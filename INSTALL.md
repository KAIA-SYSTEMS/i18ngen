# 🚀 i18ngen Installation Guide

## Quick Install

```bash
npm install -g @yourname/i18ngen
```

## Usage in Any Project

After global installation, you can use i18ngen in any project:

```bash
cd your-project/
export GROQ_API_KEY="your-groq-api-key"
i18ngen translate --target es
```

## Programmatic Usage

Install in your project:

```bash
npm install @yourname/i18ngen
```

Use in your Node.js code:

```typescript
import { createTranslator } from '@yourname/i18ngen'

const translator = await createTranslator({
  targetLanguage: 'fr',
  groqApiKey: process.env.GROQ_API_KEY!
})

const result = await translator.translate()
console.log(`Translated ${result.successfulKeys} keys`)
```

## Development Setup

1. Clone the repo: `git clone https://github.com/yourusername/i18ngen.git`
2. Install deps: `npm install`
3. Build: `npm run build`
4. Link globally: `npm link`

## Requirements

- Node.js >= 18.0.0
- Groq API key (get one at [Groq Console](https://console.groq.com/keys))