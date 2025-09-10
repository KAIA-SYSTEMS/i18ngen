#!/usr/bin/env node
import { config } from 'dotenv';
import { Command } from 'commander';
// Load environment variables from .env file
config();
import chalk from 'chalk';
import ora from 'ora';
import { Translator } from './core/translator.js';
import { readFileContent } from './utils/file-utils.js';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const program = new Command();
program
    .name('i18ngen')
    .description('Intelligent translation generation using Groq Batch API')
    .version('1.0.0');
program
    .command('translate')
    .description('Generate translations for a target language')
    .requiredOption('-t, --target <language>', 'Target language code (e.g., fr, es, pt-BR)')
    .option('-s, --source <language>', 'Source language code', 'en')
    .option('--source-dir <path>', 'Source code directory', './app')
    .option('--locales-dir <path>', 'Locales directory', './app/locales')
    .option('--api-key <key>', 'Groq API key (or set GROQ_API_KEY env var)')
    .option('--update', 'Only translate missing keys', false)
    .option('--dry-run', 'Show what would be translated without doing it', false)
    .action(async (options) => {
    try {
        // Validate options
        const apiKey = options.apiKey || process.env.GROQ_API_KEY;
        if (!apiKey && !options.dryRun) {
            console.error(chalk.red('❌ Groq API key required. Use --api-key or set GROQ_API_KEY environment variable'));
            process.exit(1);
        }
        // Validate target language
        const { supportedLanguages } = JSON.parse(await readFileContent(join(__dirname, '..', 'config', 'languages.json')));
        if (!supportedLanguages[options.target]) {
            console.error(chalk.red(`❌ Unsupported target language: ${options.target}`));
            console.log(chalk.blue('Supported languages:'), Object.keys(supportedLanguages).join(', '));
            process.exit(1);
        }
        console.log(chalk.blue('🌍 i18ngen - Intelligent Translation Generator'));
        console.log(chalk.gray(`Source: ${options.source} → Target: ${options.target}`));
        console.log(chalk.gray(`Mode: ${options.update ? 'Update' : 'Full'} ${options.dryRun ? '(Dry Run)' : ''}`));
        console.log();
        const translator = new Translator({
            sourceDir: options.sourceDir,
            localesDir: options.localesDir,
            sourceLanguage: options.source,
            targetLanguage: options.target,
            groqApiKey: apiKey || 'dummy-key-for-dry-run',
            updateMode: options.update,
            dryRun: options.dryRun
        });
        let spinner = ora('Initializing...').start();
        const result = await translator.translate((progress) => {
            spinner.stop();
            const phaseColors = {
                extracting: chalk.cyan,
                preparing: chalk.yellow,
                translating: chalk.blue,
                waiting: chalk.magenta,
                retrieving: chalk.green,
                merging: chalk.blue,
                completed: chalk.green
            };
            const colorFn = phaseColors[progress.phase];
            const progressText = progress.progress && progress.total
                ? ` (${progress.progress}/${progress.total})`
                : '';
            console.log(colorFn(`${getPhaseIcon(progress.phase)} ${progress.message}${progressText}`));
            if (progress.phase !== 'completed') {
                spinner = ora('Processing...').start();
            }
        });
        spinner.stop();
        // Show results
        console.log();
        console.log(chalk.green('✅ Translation completed!'));
        console.log(chalk.blue(`📊 Results:`));
        console.log(`   Total keys: ${result.totalKeys}`);
        console.log(`   Successful: ${chalk.green(result.successfulKeys)}`);
        if (result.failedKeys.length > 0) {
            console.log(`   Failed: ${chalk.red(result.failedKeys.length)}`);
            console.log(chalk.yellow('⚠️  Failed keys:'));
            result.failedKeys.forEach(key => console.log(chalk.gray(`     ${key}`)));
        }
        console.log(`   Batch ID: ${result.batchId}`);
        if (!options.dryRun) {
            console.log();
            console.log(chalk.blue(`🎉 Translations saved to ${options.localesDir}/${options.target}/`));
        }
    }
    catch (error) {
        console.error(chalk.red('❌ Translation failed:'), error instanceof Error ? error.message : error);
        process.exit(1);
    }
});
program
    .command('status')
    .description('Check status of batch translation jobs')
    .option('--api-key <key>', 'Groq API key (or set GROQ_API_KEY env var)')
    .option('-j, --job <id>', 'Check specific batch job ID')
    .action(async (options) => {
    try {
        const apiKey = options.apiKey || process.env.GROQ_API_KEY;
        if (!apiKey) {
            console.error(chalk.red('❌ Groq API key required'));
            process.exit(1);
        }
        const translator = new Translator({
            sourceDir: './app',
            localesDir: './app/locales',
            sourceLanguage: 'en',
            targetLanguage: 'fr', // Dummy values for status check
            groqApiKey: apiKey
        });
        if (options.job) {
            // Check specific job
            const status = await translator.getJobStatus(options.job);
            console.log(chalk.blue('📊 Batch Job Status:'));
            console.log(`   ID: ${status.id}`);
            console.log(`   Status: ${getStatusColor(status.status)(status.status)}`);
            console.log(`   Created: ${new Date(status.createdAt * 1000).toLocaleString()}`);
            if (status.completedAt) {
                console.log(`   Completed: ${new Date(status.completedAt * 1000).toLocaleString()}`);
            }
            console.log(`   Progress: ${status.requestCounts.completed}/${status.requestCounts.total}`);
            if (status.requestCounts.failed > 0) {
                console.log(`   Failed: ${chalk.red(status.requestCounts.failed)}`);
            }
        }
        else {
            // List all jobs
            const jobs = await translator.listJobs();
            console.log(chalk.blue(`📋 Batch Jobs (${jobs.length} total):`));
            if (jobs.length === 0) {
                console.log(chalk.gray('   No batch jobs found'));
            }
            else {
                for (const job of jobs.slice(0, 10)) { // Show last 10 jobs
                    const statusColor = getStatusColor(job.status);
                    const date = new Date(job.createdAt * 1000).toLocaleDateString();
                    console.log(`   ${job.id} - ${statusColor(job.status)} - ${date} - ${job.requestCounts.completed}/${job.requestCounts.total}`);
                }
            }
        }
    }
    catch (error) {
        console.error(chalk.red('❌ Failed to check status:'), error instanceof Error ? error.message : error);
        process.exit(1);
    }
});
program
    .command('cancel')
    .description('Cancel a batch translation job')
    .requiredOption('-j, --job <id>', 'Batch job ID to cancel')
    .option('--api-key <key>', 'Groq API key (or set GROQ_API_KEY env var)')
    .action(async (options) => {
    try {
        const apiKey = options.apiKey || process.env.GROQ_API_KEY;
        if (!apiKey) {
            console.error(chalk.red('❌ Groq API key required'));
            process.exit(1);
        }
        const translator = new Translator({
            sourceDir: './app',
            localesDir: './app/locales',
            sourceLanguage: 'en',
            targetLanguage: 'fr',
            groqApiKey: apiKey
        });
        await translator.cancelJob(options.job);
        console.log(chalk.green(`✅ Cancelled batch job: ${options.job}`));
    }
    catch (error) {
        console.error(chalk.red('❌ Failed to cancel job:'), error instanceof Error ? error.message : error);
        process.exit(1);
    }
});
program
    .command('languages')
    .description('List supported languages')
    .action(async () => {
    try {
        const { supportedLanguages } = JSON.parse(await readFileContent(join(__dirname, '..', 'config', 'languages.json')));
        console.log(chalk.blue('🌍 Supported Languages:'));
        console.log();
        for (const [code, info] of Object.entries(supportedLanguages)) {
            const lang = info;
            const rtl = lang.direction === 'rtl' ? chalk.yellow(' (RTL)') : '';
            console.log(`   ${chalk.green(code.padEnd(8))} ${lang.name} - ${lang.nativeName}${rtl}`);
        }
    }
    catch (error) {
        console.error(chalk.red('❌ Failed to load languages:'), error instanceof Error ? error.message : error);
        process.exit(1);
    }
});
// Helper functions
function getPhaseIcon(phase) {
    const icons = {
        extracting: '🔍',
        preparing: '📋',
        translating: '🚀',
        waiting: '⏳',
        retrieving: '📥',
        merging: '🔄',
        completed: '✅'
    };
    return icons[phase];
}
function getStatusColor(status) {
    const colors = {
        validating: chalk.yellow,
        in_progress: chalk.blue,
        completed: chalk.green,
        expired: chalk.red,
        cancelled: chalk.gray
    };
    return colors[status] || chalk.white;
}
// Handle CLI errors
program.exitOverride();
try {
    program.parse();
}
catch (error) {
    if (error.code !== 'commander.help' && error.code !== 'commander.version') {
        console.error(chalk.red('❌ CLI Error:'), error.message);
        process.exit(1);
    }
}
