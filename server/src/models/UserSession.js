const mongoose = require('mongoose');

const userSessionSchema = new mongoose.Schema(
  {
    spotifyId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    displayName: {
      type: String,
    },
    email: {
      type: String,
    },
    accessToken: {
      type: String,
      required: true,
    },
    refreshToken: {
      type: String,
      required: true,
    },
    tokenExpiresAt: {
      type: Date,
      required: true,
    },
    scope: {
      type: String,
    },
    country: {
      type: String,
    },
    product: {
      type: String, // free, premium, etc.
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Index for finding active sessions
userSessionSchema.index({ tokenExpiresAt: 1 });
userSessionSchema.index({ lastActiveAt: 1 });

// Method to check if token is expired
userSessionSchema.methods.isTokenExpired = function () {
  return new Date() >= this.tokenExpiresAt;
};

// Method to update last active time
userSessionSchema.methods.updateLastActive = async function () {
  this.lastActiveAt = new Date();
  await this.save();
};

const UserSession = mongoose.model('UserSession', userSessionSchema);

module.exports = UserSession;

