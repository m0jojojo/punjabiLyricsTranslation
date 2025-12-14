/**
 * Script to fix the text index on the songs collection
 * This fixes the "language override unsupported" error
 */

const mongoose = require('mongoose');
require('dotenv').config();

const Song = require('../src/models/Song');

async function fixTextIndex() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const collection = mongoose.connection.db.collection('songs');

    // Drop the existing text index if it exists
    try {
      await collection.dropIndex('title_text_artist_text');
      console.log('✅ Dropped existing text index');
    } catch (error) {
      if (error.code === 27) {
        // Index doesn't exist, that's fine
        console.log('ℹ️  Text index does not exist yet');
      } else {
        throw error;
      }
    }

    // Create the new text index with language_override
    await collection.createIndex(
      { title: 'text', artist: 'text' },
      { 
        default_language: 'none',
        language_override: 'none',
        name: 'title_text_artist_text'
      }
    );
    console.log('✅ Created new text index with language_override: none');

    console.log('✅ Text index fixed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error fixing text index:', error);
    process.exit(1);
  }
}

fixTextIndex();

