/**
 * Translation Service
 * Handles translation of Punjabi lyrics to English meaning using OpenAI
 */

const OpenAI = require('openai');

class TranslationService {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY;
    
    if (!this.apiKey) {
      console.warn('⚠️  OPENAI_API_KEY not set. Translation features will be disabled.');
      this.client = null;
    } else {
      this.client = new OpenAI({
        apiKey: this.apiKey,
      });
    }

    // System prompt for translation
    this.systemPrompt = `You are an expert translator specializing in Punjabi to English translation, particularly for song lyrics.

Your task is to translate Punjabi lyrics into natural, meaningful English while preserving the emotional tone and context.

Guidelines:
1. Provide a natural, fluent English translation that captures the meaning
2. Identify the emotion conveyed (happy, sad, romantic, energetic, calm, nostalgic, other)
3. Provide brief context about what the line means in the song
4. Maintain the poetic and emotional essence of the original

Respond in JSON format with:
{
  "meaning": "English translation",
  "emotion": "one of: happy, sad, romantic, energetic, calm, nostalgic, other",
  "context": "brief explanation of the meaning/context"
}`;
  }

  /**
   * Check if translation service is available
   * @returns {boolean}
   */
  isAvailable() {
    return this.client !== null && this.apiKey !== null;
  }

  /**
   * Translate a single segment (lyric line)
   * @param {string} punjabiText - Punjabi text to translate
   * @param {Object} options - Additional options
   * @returns {Promise<Object>} Translation result with meaning, emotion, context
   */
  async translateSegment(punjabiText, options = {}) {
    if (!this.isAvailable()) {
      throw new Error('OpenAI API key not configured. Translation service unavailable.');
    }

    if (!punjabiText || typeof punjabiText !== 'string' || !punjabiText.trim()) {
      throw new Error('Punjabi text must be a non-empty string');
    }

    try {
      const response = await this.client.chat.completions.create({
        model: options.model || 'gpt-4o-mini', // Use gpt-4o-mini for cost efficiency, can be upgraded
        messages: [
          {
            role: 'system',
            content: this.systemPrompt,
          },
          {
            role: 'user',
            content: `Translate this Punjabi lyric line: "${punjabiText.trim()}"`,
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3, // Lower temperature for more consistent translations
        max_tokens: 200,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from OpenAI API');
      }

      // Parse JSON response
      let translationData;
      try {
        translationData = JSON.parse(content);
      } catch (parseError) {
        // Fallback: try to extract meaning if JSON parsing fails
        console.warn('Failed to parse JSON response, using fallback');
        translationData = {
          meaning: content.trim(),
          emotion: 'other',
          context: 'Translation provided',
        };
      }

      // Validate and normalize response
      return {
        meaning: translationData.meaning || punjabiText, // Fallback to original if no meaning
        emotion: this.normalizeEmotion(translationData.emotion),
        context: translationData.context || null,
      };
    } catch (error) {
      console.error('Translation error:', error.message);
      
      // Handle specific OpenAI errors
      if (error.status === 401) {
        throw new Error('Invalid OpenAI API key');
      } else if (error.status === 429) {
        throw new Error('OpenAI API rate limit exceeded. Please try again later.');
      } else if (error.status === 500) {
        throw new Error('OpenAI API server error. Please try again later.');
      }
      
      throw new Error(`Translation failed: ${error.message}`);
    }
  }

  /**
   * Translate multiple segments in batch
   * @param {Array<string>} punjabiTexts - Array of Punjabi texts
   * @param {Object} options - Additional options
   * @returns {Promise<Array<Object>>} Array of translation results
   */
  async translateSegments(punjabiTexts, options = {}) {
    if (!Array.isArray(punjabiTexts) || punjabiTexts.length === 0) {
      throw new Error('Punjabi texts must be a non-empty array');
    }

    // Translate segments sequentially to avoid rate limits
    // Can be optimized with batching or parallel requests with rate limiting
    const results = [];
    const batchSize = options.batchSize || 5; // Process 5 at a time
    const delay = options.delay || 1000; // 1 second delay between batches

    for (let i = 0; i < punjabiTexts.length; i += batchSize) {
      const batch = punjabiTexts.slice(i, i + batchSize);
      
      const batchResults = await Promise.all(
        batch.map((text) => this.translateSegment(text, options))
      );
      
      results.push(...batchResults);

      // Add delay between batches to avoid rate limits
      if (i + batchSize < punjabiTexts.length) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    return results;
  }

  /**
   * Normalize emotion value to match schema enum
   * @param {string} emotion - Emotion from API
   * @returns {string} Normalized emotion
   */
  normalizeEmotion(emotion) {
    if (!emotion || typeof emotion !== 'string') {
      return 'other';
    }

    const normalized = emotion.toLowerCase().trim();
    const validEmotions = ['happy', 'sad', 'romantic', 'energetic', 'calm', 'nostalgic', 'other'];

    if (validEmotions.includes(normalized)) {
      return normalized;
    }

    // Map common variations
    const emotionMap = {
      joy: 'happy',
      joyful: 'happy',
      love: 'romantic',
      loving: 'romantic',
      energetic: 'energetic',
      excitement: 'energetic',
      calm: 'calm',
      peaceful: 'calm',
      nostalgia: 'nostalgic',
      nostalgic: 'nostalgic',
      sadness: 'sad',
      sorrow: 'sad',
    };

    return emotionMap[normalized] || 'other';
  }

  /**
   * Translate full lyrics text into segments
   * Splits lyrics into lines and translates each line
   * @param {string} lyrics - Full lyrics text (can be multiline)
   * @param {Object} options - Translation options
   * @param {boolean} options.preserveFormatting - Preserve line breaks
   * @param {boolean} options.includeMeaning - Include meaning in segments
   * @returns {Promise<Array<Object>>} Array of segment objects with original, meaning, emotion, context
   */
  async translateLyrics(lyrics, options = {}) {
    if (!lyrics || typeof lyrics !== 'string' || !lyrics.trim()) {
      throw new Error('Lyrics must be a non-empty string');
    }

    // Split lyrics into lines (segments)
    const lines = lyrics
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (lines.length === 0) {
      return [];
    }

    // Translate all segments
    const translations = await this.translateSegments(lines, {
      batchSize: options.batchSize || 5,
      delay: options.delay || 1000,
    });

    // Combine original lines with translations
    const segments = lines.map((original, index) => {
      const translation = translations[index] || {
        meaning: original,
        emotion: 'other',
        context: null,
      };

      return {
        original,
        meaning: translation.meaning,
        emotion: translation.emotion,
        context: translation.context,
        start: null, // Will be set if timestamps are available
        end: null,
      };
    });

    return segments;
  }

  /**
   * Get estimated cost for translation (for monitoring)
   * @param {number} segmentCount - Number of segments
   * @param {string} model - Model used
   * @returns {Object} Cost estimate
   */
  estimateCost(segmentCount, model = 'gpt-4o-mini') {
    // Rough estimates (as of 2024)
    const costPerSegment = {
      'gpt-4o-mini': 0.00015, // ~$0.15 per 1000 segments
      'gpt-4o': 0.0025, // ~$2.50 per 1000 segments
      'gpt-3.5-turbo': 0.0005, // ~$0.50 per 1000 segments
    };

    const costPerSegmentValue = costPerSegment[model] || costPerSegment['gpt-4o-mini'];
    const totalCost = segmentCount * costPerSegmentValue;

    return {
      segmentCount,
      model,
      estimatedCost: totalCost,
      costPerSegment: costPerSegmentValue,
    };
  }
}

module.exports = new TranslationService();

