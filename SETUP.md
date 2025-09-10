# i18ngen Setup Guide

## Quick Start

1. **Install dependencies:**
   ```bash
   npm run i18ngen:install
   ```

2. **Set up your Groq API key:**
   ```bash
   # Option 1: Environment variable (recommended)
   export GROQ_API_KEY="your_groq_api_key_here"
   
   # Option 2: Copy .env.example to .env and fill in your key
   cd i18ngen
   cp .env.example .env
   # Edit .env and add your key
   ```

3. **Get your Groq API key:**
   - Go to [console.groq.com](https://console.groq.com)
   - Create an account or sign in
   - Navigate to API Keys section
   - Generate a new API key

4. **Generate translations:**
   ```bash
   # Translate to French
   npm run i18ngen -- translate --target fr
   
   # Translate to Spanish (update mode - only missing keys)
   npm run i18ngen -- translate --target es --update
   
   # Dry run to see what would be translated
   npm run i18ngen -- translate --target pt-BR --dry-run
   ```

## Available Commands

### Translation Commands
```bash
# Full translation to target language
npm run i18ngen -- translate --target <language>

# Update mode (only translate missing keys)
npm run i18ngen -- translate --target <language> --update

# Dry run (preview without translating)
npm run i18ngen -- translate --target <language> --dry-run

# Custom source language
npm run i18ngen -- translate --target fr --source en

# Custom directories
npm run i18ngen -- translate --target fr --source-dir ./src --locales-dir ./locales
```

### Management Commands
```bash
# Check translation job status
npm run i18ngen -- status

# Check specific job
npm run i18ngen -- status --job batch_abc123

# Cancel a job
npm run i18ngen -- cancel --job batch_abc123

# List supported languages
npm run i18ngen -- languages
```

## Cost Optimization

**i18ngen uses Groq's Batch API for 50% cost savings:**

- **Regular API**: $0.59 per 1M input tokens
- **Batch API**: $0.295 per 1M input tokens (50% discount!)
- **Processing time**: 24 hours maximum
- **No rush fees**: Perfect for translation workflows

### Example Costs
For translating 1000 UI strings (average 10 tokens each):
- **Regular API**: ~$0.059
- **Batch API**: ~$0.030 (with i18ngen)
- **Savings**: ~$0.029 per 1000 strings

## How It Works

1. **Context Analysis**: Scans your React/TypeScript code to understand how each string is used
2. **Smart Extraction**: Finds all i18n keys from your existing English translations
3. **Batch Processing**: Creates optimized Groq batch jobs with context-aware prompts
4. **Cost Savings**: Uses 50% cheaper batch API instead of real-time API
5. **Intelligent Merging**: Preserves existing translations and adds only new ones

## Example Usage

### Generate Spanish translations:
```bash
npm run i18ngen -- translate --target es
```

Output:
```
🌍 i18ngen - Intelligent Translation Generator
Source: en → Target: es

🔍 Extracting translation keys from source code...
📁 Found 245 source files
🗝️  Found 127 keys in namespace 'common'
🗝️  Found 89 keys in namespace 'chat'
🗝️  Found 34 keys in namespace 'files'
✅ Extracted 250 translation keys from 5 namespaces

📋 Translating 250 keys to es
🚀 Creating batch job for 250 keys to es
📤 Uploading batch file to Groq...
🎯 Creating batch job...
✅ Batch job created with ID: batch_abc123

⏳ Batch batch_abc123 submitted. Waiting for completion...
⏳ Batch batch_abc123 status: in_progress (127/250)
✅ Batch completed! Retrieving results...
📥 Retrieving results for batch batch_abc123
✅ Retrieved 247 successful translations

🔄 Merging translations into locale files...
📝 Processing namespace 'common' with 127 translations
💾 Saved common.json with 127 processed translations
✅ Translation completed!

📊 Results:
   Total keys: 250
   Successful: 247
   Failed: 3
   Batch ID: batch_abc123

🎉 Translations saved to ./app/locales/es/
```

## Troubleshooting

### Common Issues

**"Groq API key required"**
- Set GROQ_API_KEY environment variable
- Or use `--api-key` flag
- Or create `.env` file in i18ngen directory

**"Unsupported target language"**
- Run `npm run i18ngen -- languages` to see supported languages
- Add new languages to `config/languages.json`

**"Failed to read file"**
- Check that your source directory contains i18n translation files
- Verify file permissions
- Ensure JSON files are valid

**"Batch job failed"**
- Check your Groq API key is valid and has credits
- Some translations might fail individually (partial success is normal)
- Failed translations are logged for manual review

### Getting Help

1. **Check logs**: Look for detailed error messages in console output
2. **Validate setup**: Run `npm run i18ngen -- languages` to test basic functionality
3. **Dry run first**: Use `--dry-run` flag to preview translations
4. **Update mode**: Use `--update` to only translate missing keys

## Advanced Configuration

### Custom Languages
Add new languages to `config/languages.json`:

```json
{
  "supportedLanguages": {
    "your-lang": {
      "name": "Your Language",
      "nativeName": "Native Name", 
      "direction": "ltr"
    }
  }
}
```

### Custom Context Types
Modify context analysis in `src/utils/context-analyzer.ts` to improve translation quality for your specific use case.

### Integration with CI/CD
```yaml
# GitHub Actions example
- name: Generate translations
  run: |
    export GROQ_API_KEY="${{ secrets.GROQ_API_KEY }}"
    npm run i18ngen:install
    npm run i18ngen -- translate --target es --update
```

## Next Steps

1. **Test your first translation**: Start with a small language like `fr` or `es`
2. **Review quality**: Check the generated translations in your app
3. **Iterate**: Use update mode to add new languages as you add features
4. **Automate**: Set up CI/CD to automatically translate when you add new keys

Happy translating! 🌍