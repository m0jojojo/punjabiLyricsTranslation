/**
 * Workers Entry Point
 * Starts all background workers for processing jobs
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

// Import workers
const translationWorker = require('./translation.worker');
const seoWorker = require('./seo.worker');

console.log('🚀 Starting all workers...');
console.log('   - Translation worker');
console.log('   - SEO generation worker');

// Workers are automatically started when imported
// This file can be run directly: node src/workers/index.js

