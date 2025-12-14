const mongoose = require('mongoose');

// Segment schema (embedded in Song)
const segmentSchema = new mongoose.Schema(
  {
    index: {
      type: Number,
      required: true,
    },
    start_ms: {
      type: Number,
      required: true,
    },
    end_ms: {
      type: Number,
      required: true,
    },
    meaning: {
      type: String,
      required: true,
    },
    emotion: {
      type: String,
      enum: ['happy', 'sad', 'romantic', 'energetic', 'calm', 'nostalgic', 'other'],
    },
    context: {
      type: String,
    },
    source: {
      type: String,
      enum: ['spotify_lyrics', 'whisper', 'estimated'],
      default: 'estimated',
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.5,
    },
  },
  { _id: false }
);

const songSchema = new mongoose.Schema(
  {
    spotifyId: {
      type: String,
      unique: true,
      sparse: true, // Allow null/undefined for non-Spotify songs
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    artist: {
      type: String,
      required: true,
      trim: true,
    },
    duration_ms: {
      type: Number,
      required: true,
    },
    language: {
      type: String,
      default: 'punjabi',
      enum: ['punjabi', 'hindi', 'urdu', 'haryanvi', 'other'],
    },
    segments: {
      type: [segmentSchema],
      default: [],
    },
    fingerprintIds: {
      type: [String],
      default: [],
      index: true,
    },
    album: {
      type: String,
    },
    albumArt: {
      type: String, // URL to album art
    },
    releaseDate: {
      type: Date,
    },
    popularity: {
      type: Number,
      min: 0,
      max: 100,
    },
    // Metadata
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queries
songSchema.index({ spotifyId: 1 });
songSchema.index({ fingerprintIds: 1 });
// Text search index with language_override to avoid conflict with our 'language' field
// MongoDB will use 'none' as language override (disables language-specific processing)
songSchema.index(
  { title: 'text', artist: 'text' },
  { default_language: 'none', language_override: 'none' }
);
songSchema.index({ createdAt: -1 });
songSchema.index({ language: 1 });

// Method to get segment by time
songSchema.methods.getSegmentAtTime = function (timeMs) {
  return this.segments.find(
    (segment) => segment.start_ms <= timeMs && segment.end_ms >= timeMs
  );
};

// Method to add segment
songSchema.methods.addSegment = function (segmentData) {
  this.segments.push(segmentData);
  this.updatedAt = new Date();
  return this.save();
};

// Static method to find by fingerprint
songSchema.statics.findByFingerprint = function (fingerprintId) {
  return this.findOne({ fingerprintIds: fingerprintId });
};

// Static method to find by Spotify ID
songSchema.statics.findBySpotifyId = function (spotifyId) {
  return this.findOne({ spotifyId });
};

const Song = mongoose.model('Song', songSchema);

module.exports = Song;

