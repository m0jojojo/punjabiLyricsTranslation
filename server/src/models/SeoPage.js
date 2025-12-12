const mongoose = require('mongoose');

const seoPageSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'],
      index: true,
    },
    songId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Song',
      required: true,
      index: true,
    },
    contentSections: {
      type: [
        {
          type: {
            type: String,
            enum: ['overview', 'meanings', 'cultural_context', 'vocabulary', 'faq'],
            required: true,
          },
          title: {
            type: String,
          },
          content: {
            type: String,
            required: true,
          },
          order: {
            type: Number,
            default: 0,
          },
        },
      ],
      default: [],
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    metaTitle: {
      type: String,
      maxlength: 60,
    },
    metaDescription: {
      type: String,
      maxlength: 160,
    },
    keywords: {
      type: [String],
      default: [],
    },
    // Analytics
    viewCount: {
      type: Number,
      default: 0,
    },
    lastViewedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
seoPageSchema.index({ slug: 1 });
seoPageSchema.index({ songId: 1 });
seoPageSchema.index({ status: 1 });
seoPageSchema.index({ createdAt: -1 });

// Method to publish page
seoPageSchema.methods.publish = async function () {
  this.status = 'published';
  this.updatedAt = new Date();
  return this.save();
};

// Method to archive page
seoPageSchema.methods.archive = async function () {
  this.status = 'archived';
  this.updatedAt = new Date();
  return this.save();
};

// Method to increment view count
seoPageSchema.methods.incrementView = async function () {
  this.viewCount += 1;
  this.lastViewedAt = new Date();
  return this.save();
};

// Static method to find published pages
seoPageSchema.statics.findPublished = function () {
  return this.find({ status: 'published' });
};

// Static method to find by slug
seoPageSchema.statics.findBySlug = function (slug) {
  return this.findOne({ slug: slug.toLowerCase(), status: 'published' });
};

const SeoPage = mongoose.model('SeoPage', seoPageSchema);

module.exports = SeoPage;

