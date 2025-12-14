/**
 * Lyrics Service
 * Handles lyrics parsing and segment generation
 */

class LyricsService {
  /**
   * Parse lyrics with timestamps into segments
   * @param {Array} lyricLines - Array of lyric line objects with {start_ms, end_ms, text}
   * @param {string} songId - Song ID (Spotify ID or MongoDB _id)
   * @returns {Array} Array of segment objects
   */
  parseLyricsToSegments(lyricLines, songId) {
    if (!Array.isArray(lyricLines) || lyricLines.length === 0) {
      throw new Error('Lyric lines must be a non-empty array');
    }

    return lyricLines.map((line, index) => {
      // Validate required fields
      if (typeof line.start_ms !== 'number' || typeof line.end_ms !== 'number') {
        throw new Error(`Line ${index} must have start_ms and end_ms as numbers`);
      }

      if (!line.text || typeof line.text !== 'string') {
        throw new Error(`Line ${index} must have text as a string`);
      }

      // Validate timing
      if (line.start_ms < 0 || line.end_ms < 0) {
        throw new Error(`Line ${index} timestamps must be non-negative`);
      }

      if (line.start_ms >= line.end_ms) {
        throw new Error(`Line ${index} start_ms must be less than end_ms`);
      }

      // Create segment object
      return {
        index,
        start_ms: Math.round(line.start_ms),
        end_ms: Math.round(line.end_ms),
        meaning: line.text.trim(), // Will be translated later
        emotion: line.emotion || null, // Optional: can be provided
        context: line.context || null, // Optional: can be provided
        source: 'spotify_lyrics',
        confidence: line.confidence || 0.9, // Default high confidence for Spotify lyrics
      };
    });
  }

  /**
   * Validate lyric lines format
   * @param {Array} lyricLines - Array of lyric line objects
   * @returns {Object} Validation result {valid: boolean, errors: Array}
   */
  validateLyricLines(lyricLines) {
    const errors = [];

    if (!Array.isArray(lyricLines)) {
      return {
        valid: false,
        errors: ['Lyric lines must be an array'],
      };
    }

    if (lyricLines.length === 0) {
      return {
        valid: false,
        errors: ['Lyric lines array cannot be empty'],
      };
    }

    lyricLines.forEach((line, index) => {
      if (typeof line !== 'object' || line === null) {
        errors.push(`Line ${index}: must be an object`);
        return;
      }

      if (typeof line.start_ms !== 'number') {
        errors.push(`Line ${index}: start_ms must be a number`);
      }

      if (typeof line.end_ms !== 'number') {
        errors.push(`Line ${index}: end_ms must be a number`);
      }

      if (typeof line.text !== 'string' || !line.text.trim()) {
        errors.push(`Line ${index}: text must be a non-empty string`);
      }

      if (line.start_ms !== undefined && line.end_ms !== undefined) {
        if (line.start_ms < 0 || line.end_ms < 0) {
          errors.push(`Line ${index}: timestamps must be non-negative`);
        }

        if (line.start_ms >= line.end_ms) {
          errors.push(`Line ${index}: start_ms must be less than end_ms`);
        }
      }
    });

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Check for overlapping segments
   * @param {Array} segments - Array of segment objects
   * @returns {Array} Array of overlap warnings
   */
  checkOverlaps(segments) {
    const warnings = [];
    const sorted = [...segments].sort((a, b) => a.start_ms - b.start_ms);

    for (let i = 0; i < sorted.length - 1; i++) {
      const current = sorted[i];
      const next = sorted[i + 1];

      if (current.end_ms > next.start_ms) {
        warnings.push({
          segment1: current.index,
          segment2: next.index,
          overlap: current.end_ms - next.start_ms,
          message: `Segments ${current.index} and ${next.index} overlap by ${current.end_ms - next.start_ms}ms`,
        });
      }
    }

    return warnings;
  }

  /**
   * Fill gaps between segments (optional utility)
   * @param {Array} segments - Array of segment objects
   * @param {number} songDuration - Total song duration in milliseconds
   * @returns {Array} Segments with gaps filled
   */
  fillGaps(segments, songDuration) {
    const sorted = [...segments].sort((a, b) => a.start_ms - b.start_ms);
    const filled = [];

    // Add gap before first segment if needed
    if (sorted[0].start_ms > 0) {
      filled.push({
        index: -1,
        start_ms: 0,
        end_ms: sorted[0].start_ms,
        meaning: '[Instrumental]',
        emotion: 'other',
        context: 'Gap filler',
        source: 'estimated',
        confidence: 0.1,
      });
    }

    // Add segments and fill gaps
    sorted.forEach((segment, index) => {
      filled.push(segment);

      // Check for gap before next segment
      if (index < sorted.length - 1) {
        const next = sorted[index + 1];
        if (segment.end_ms < next.start_ms) {
          filled.push({
            index: -1,
            start_ms: segment.end_ms,
            end_ms: next.start_ms,
            meaning: '[Instrumental]',
            emotion: 'other',
            context: 'Gap filler',
            source: 'estimated',
            confidence: 0.1,
          });
        }
      }
    });

    // Add gap after last segment if needed
    const last = sorted[sorted.length - 1];
    if (last && last.end_ms < songDuration) {
      filled.push({
        index: -1,
        start_ms: last.end_ms,
        end_ms: songDuration,
        meaning: '[Instrumental]',
        emotion: 'other',
        context: 'Gap filler',
        source: 'estimated',
        confidence: 0.1,
      });
    }

    return filled;
  }
}

module.exports = new LyricsService();

