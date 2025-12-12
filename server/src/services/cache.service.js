const Redis = require('ioredis');

class CacheService {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.init();
  }

  /**
   * Initialize Redis connection
   */
  init() {
    try {
      const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
      
      this.client = new Redis(redisUrl, {
        retryStrategy: (times) => {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        enableOfflineQueue: false,
      });

      this.client.on('connect', () => {
        console.log('🔄 Connecting to Redis...');
      });

      this.client.on('ready', () => {
        this.isConnected = true;
        console.log('✅ Redis Connected');
      });

      this.client.on('error', (error) => {
        this.isConnected = false;
        console.error('❌ Redis connection error:', error.message);
        // Don't throw - allow app to continue without cache
      });

      this.client.on('close', () => {
        this.isConnected = false;
        console.warn('⚠️  Redis connection closed');
      });

      this.client.on('reconnecting', () => {
        console.log('🔄 Redis reconnecting...');
      });
    } catch (error) {
      console.error('❌ Failed to initialize Redis:', error.message);
      this.isConnected = false;
    }
  }

  /**
   * Check if Redis is connected
   */
  isReady() {
    return this.isConnected && this.client && this.client.status === 'ready';
  }

  /**
   * Set song segments in cache
   * @param {string} songId - Song ID (MongoDB _id or spotifyId)
   * @param {Array} segments - Array of segment objects
   * @param {number} ttl - Time to live in seconds (default: 7 days)
   * @returns {Promise<boolean>}
   */
  async setSongSegments(songId, segments, ttl = null) {
    if (!this.isReady()) {
      console.warn('⚠️  Redis not connected, skipping cache set');
      return false;
    }

    try {
      const key = `song:segments:${songId}`;
      const ttlSeconds = ttl || 7 * 24 * 60 * 60; // Default: 7 days

      await this.client.setex(key, ttlSeconds, JSON.stringify(segments));
      return true;
    } catch (error) {
      console.error('Cache set error:', error.message);
      return false;
    }
  }

  /**
   * Get song segments from cache
   * @param {string} songId - Song ID
   * @returns {Promise<Array|null>}
   */
  async getSongSegments(songId) {
    if (!this.isReady()) {
      return null;
    }

    try {
      const key = `song:segments:${songId}`;
      const data = await this.client.get(key);

      if (!data) {
        return null;
      }

      return JSON.parse(data);
    } catch (error) {
      console.error('Cache get error:', error.message);
      return null;
    }
  }

  /**
   * Delete song segments from cache
   * @param {string} songId - Song ID
   * @returns {Promise<boolean>}
   */
  async deleteSongSegments(songId) {
    if (!this.isReady()) {
      return false;
    }

    try {
      const key = `song:segments:${songId}`;
      await this.client.del(key);
      return true;
    } catch (error) {
      console.error('Cache delete error:', error.message);
      return false;
    }
  }

  /**
   * Set song metadata in cache
   * @param {string} songId - Song ID
   * @param {Object} metadata - Song metadata
   * @param {number} ttl - Time to live in seconds (default: 30 days)
   * @returns {Promise<boolean>}
   */
  async setSongMetadata(songId, metadata, ttl = null) {
    if (!this.isReady()) {
      return false;
    }

    try {
      const key = `song:metadata:${songId}`;
      const ttlSeconds = ttl || 30 * 24 * 60 * 60; // Default: 30 days

      await this.client.setex(key, ttlSeconds, JSON.stringify(metadata));
      return true;
    } catch (error) {
      console.error('Cache set error:', error.message);
      return false;
    }
  }

  /**
   * Get song metadata from cache
   * @param {string} songId - Song ID
   * @returns {Promise<Object|null>}
   */
  async getSongMetadata(songId) {
    if (!this.isReady()) {
      return null;
    }

    try {
      const key = `song:metadata:${songId}`;
      const data = await this.client.get(key);

      if (!data) {
        return null;
      }

      return JSON.parse(data);
    } catch (error) {
      console.error('Cache get error:', error.message);
      return null;
    }
  }

  /**
   * Get TTL (time to live) for a key
   * @param {string} key - Cache key
   * @returns {Promise<number>} TTL in seconds, -1 if no expiry, -2 if key doesn't exist
   */
  async getTTL(key) {
    if (!this.isReady()) {
      return -2;
    }

    try {
      return await this.client.ttl(key);
    } catch (error) {
      console.error('Cache TTL error:', error.message);
      return -2;
    }
  }

  /**
   * Clear all cache (use with caution)
   * @returns {Promise<boolean>}
   */
  async clearAll() {
    if (!this.isReady()) {
      return false;
    }

    try {
      await this.client.flushdb();
      return true;
    } catch (error) {
      console.error('Cache clear error:', error.message);
      return false;
    }
  }

  /**
   * Get cache statistics
   * @returns {Promise<Object>}
   */
  async getStats() {
    if (!this.isReady()) {
      return { connected: false };
    }

    try {
      const info = await this.client.info('stats');
      const keyspace = await this.client.info('keyspace');
      
      return {
        connected: true,
        info: this.parseRedisInfo(info),
        keyspace: this.parseRedisInfo(keyspace),
      };
    } catch (error) {
      console.error('Cache stats error:', error.message);
      return { connected: false, error: error.message };
    }
  }

  /**
   * Parse Redis INFO command output
   * @param {string} info - Redis INFO output
   * @returns {Object}
   */
  parseRedisInfo(info) {
    const result = {};
    const lines = info.split('\r\n');
    
    for (const line of lines) {
      if (line && !line.startsWith('#') && line.includes(':')) {
        const [key, value] = line.split(':');
        result[key] = value;
      }
    }
    
    return result;
  }

  /**
   * Close Redis connection
   */
  async disconnect() {
    if (this.client) {
      await this.client.quit();
      this.isConnected = false;
    }
  }
}

// Export singleton instance
module.exports = new CacheService();

