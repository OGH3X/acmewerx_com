// FlexNet JSX Cache Manager
// Location: /src/core/cache-manager.js
// 100% Functional - LRU Cache with Memory Management

// ============================================================================
// Type Definitions (Functional JavaScript)
// ============================================================================
// Cache :: Map(String, CacheEntry)
// CacheEntry :: { value: Frozen(Any), timestamp: Number, accessCount: Number }
// CacheKey :: String
// CacheValue :: Frozen(Any)
// CacheConfig :: { maxSize: Number, ttl: Number }
// CacheManager :: { get, set, has, clear, size, keys, stats, prune }

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_MAX_SIZE = 100;      // Maximum cache entries
const DEFAULT_TTL = 30 * 60 * 1000; // 30 minutes in milliseconds
const PRUNE_PERCENTAGE = 0.25;     // Remove 25% of entries when full

// ============================================================================
// Pure Functions - Cache Key Generation
// ============================================================================

/**
 * Generate cache key from components
 * @type {(...parts: String[]) -> String}
 */
const generateKey = (...parts) => parts.filter(Boolean).join('-');

/**
 * Generate version-based cache key
 * @type {(prefix: String, version: String) -> String}
 */
const versionedKey = (prefix, version) => `${prefix}-${version}`;

/**
 * Generate section-based cache key
 * @type {(section: String, version: String) -> String}
 */
const sectionKey = (section, version) => `sidebar-${section}-${version}`;

/**
 * Simple hash function for content
 * @type {(content: String) -> String}
 */
const hashContent = (content) => {
  const str = String(content);
  const hash = str.split('').reduce((acc, char) => {
    return ((acc << 5) - acc) + char.charCodeAt(0);
  }, 0);
  return Math.abs(hash).toString(36);
};

// ============================================================================
// LRU Cache Implementation
// ============================================================================

/**
 * Create LRU cache manager instance
 * @type {(config?: CacheConfig) -> CacheManager}
 */
const createCache = (config = {}) => {
  const maxSize = config.maxSize || DEFAULT_MAX_SIZE;
  const ttl = config.ttl || DEFAULT_TTL;
  
  // Map preserves insertion order - used for LRU tracking
  const cache = new Map();
  
  // Statistics tracking
  let hits = 0;
  let misses = 0;
  
  /**
   * Check if entry is expired
   * @type {(entry: CacheEntry) -> Boolean}
   */
  const isExpired = (entry) => {
    if (ttl === 0) return false; // TTL disabled
    return Date.now() - entry.timestamp > ttl;
  };
  
  /**
   * Prune expired and least recently used entries
   * @type {() -> Number} Returns number of entries removed
   */
  const prune = () => {
    const now = Date.now();
    let removed = 0;
    
    // First pass: remove expired entries
    for (const [key, entry] of cache.entries()) {
      if (isExpired(entry)) {
        cache.delete(key);
        removed++;
      }
    }
    
    // Second pass: if still over max, remove LRU entries
    if (cache.size >= maxSize) {
      const toRemove = Math.ceil(cache.size * PRUNE_PERCENTAGE);
      const keys = Array.from(cache.keys());
      
      // Map maintains insertion order - oldest first
      // But we also consider access count for true LRU
      const sortedKeys = keys.sort((a, b) => {
        const entryA = cache.get(a);
        const entryB = cache.get(b);
        // Lower access count = less used = evict first
        return entryA.accessCount - entryB.accessCount;
      });
      
      for (let i = 0; i < toRemove && i < sortedKeys.length; i++) {
        cache.delete(sortedKeys[i]);
        removed++;
      }
    }
    
    return removed;
  };
  
  /**
   * Get cached value (updates access tracking for LRU)
   * @type {(key: String) -> Maybe CacheValue}
   */
  const get = (key) => {
    const entry = cache.get(key);
    
    if (!entry) {
      misses++;
      return null;
    }
    
    // Check expiration
    if (isExpired(entry)) {
      cache.delete(key);
      misses++;
      return null;
    }
    
    // Update access tracking (move to end for LRU)
    hits++;
    entry.accessCount++;
    
    // Reinsert to move to end of Map (most recently used)
    cache.delete(key);
    cache.set(key, entry);
    
    return entry.value;
  };
  
  /**
   * Set cached value (immutable, with LRU eviction)
   * @type {(key: String, value: Any) -> CacheValue}
   */
  const set = (key, value) => {
    // Prune if at capacity
    if (cache.size >= maxSize && !cache.has(key)) {
      prune();
    }
    
    const frozen = Object.freeze(value);
    const entry = {
      value: frozen,
      timestamp: Date.now(),
      accessCount: 1
    };
    
    // Delete first to ensure it goes to end of Map
    cache.delete(key);
    cache.set(key, entry);
    
    return frozen;
  };
  
  /**
   * Check if key exists and is not expired
   * @type {(key: String) -> Boolean}
   */
  const has = (key) => {
    const entry = cache.get(key);
    if (!entry) return false;
    if (isExpired(entry)) {
      cache.delete(key);
      return false;
    }
    return true;
  };
  
  /**
   * Clear cache entries
   * @type {(pattern?: String) -> void}
   */
  const clear = (pattern) => {
    if (!pattern) {
      cache.clear();
      hits = 0;
      misses = 0;
      return;
    }
    
    // Clear by pattern matching
    for (const key of cache.keys()) {
      if (key.includes(pattern)) {
        cache.delete(key);
      }
    }
  };
  
  /**
   * Get cache size
   * @type {() -> Number}
   */
  const size = () => cache.size;
  
  /**
   * Get all cache keys
   * @type {() -> [String]}
   */
  const keys = () => Array.from(cache.keys());
  
  /**
   * Get cache statistics
   * @type {() -> Object}
   */
  const stats = () => {
    const total = hits + misses;
    const hitRate = total > 0 ? (hits / total * 100).toFixed(1) : '0.0';
    
    return Object.freeze({
      size: cache.size,
      maxSize,
      ttl,
      hits,
      misses,
      hitRate: `${hitRate}%`,
      keys: Array.from(cache.keys())
    });
  };
  
  /**
   * Get memory estimate (rough calculation)
   * @type {() -> Object}
   */
  const memoryEstimate = () => {
    let totalBytes = 0;
    
    for (const [key, entry] of cache.entries()) {
      // Estimate: key length + value string length * 2 (UTF-16)
      totalBytes += key.length * 2;
      if (typeof entry.value === 'string') {
        totalBytes += entry.value.length * 2;
      }
    }
    
    return Object.freeze({
      entries: cache.size,
      estimatedBytes: totalBytes,
      estimatedKB: (totalBytes / 1024).toFixed(2),
      estimatedMB: (totalBytes / 1024 / 1024).toFixed(4)
    });
  };
  
  return Object.freeze({
    get,
    set,
    has,
    clear,
    size,
    keys,
    stats,
    prune,
    memoryEstimate
  });
};

// ============================================================================
// Pure Functions - Cached Generation Pattern
// ============================================================================

/**
 * Generate with cache (pure strategy)
 * Returns cached value or generates new value and caches it
 * @type {(cache: CacheManager, key: String, generator: () -> Any, ...args: Any[]) -> Any}
 */
const generateWithCache = (cache, key, generator, ...args) => {
  const cached = cache.get(key);
  if (cached !== null) {
    return cached;
  }
  
  const result = generator(...args);
  return cache.set(key, result);
};

/**
 * Generate with cache (async version)
 * @type {(cache: CacheManager, key: String, generator: () -> Promise(Any), ...args: Any[]) -> Promise(Any)}
 */
const generateWithCacheAsync = async (cache, key, generator, ...args) => {
  const cached = cache.get(key);
  if (cached !== null) {
    return cached;
  }
  
  const result = await generator(...args);
  return cache.set(key, result);
};

/**
 * Invalidate cache by version
 * @type {(cache: CacheManager, oldVersion: String) -> void}
 */
const invalidateByVersion = (cache, oldVersion) => {
  cache.clear(oldVersion);
};

/**
 * Invalidate cache by section
 * @type {(cache: CacheManager, section: String) -> void}
 */
const invalidateBySection = (cache, section) => {
  cache.clear(`sidebar-${section}`);
};

// ============================================================================
// Memory Pressure Handling
// ============================================================================

/**
 * Setup memory pressure listener (browser API)
 * Clears caches when browser signals low memory
 * @type {(caches: CacheManager[]) -> void}
 */
const setupMemoryPressureHandler = (...caches) => {
  if (typeof window === 'undefined') return;
  
  // Periodic pruning every 60 seconds
  setInterval(() => {
    caches.forEach(cache => {
      const stats = cache.stats();
      // Prune if over 75% capacity
      if (stats.size > stats.maxSize * 0.75) {
        const removed = cache.prune();
        if (removed > 0) {
          console.log(`[CacheManager] Pruned ${removed} entries`);
        }
      }
    });
  }, 60000);
};

// ============================================================================
// Global Cache Instances
// ============================================================================

/**
 * Global HTML cache for layout components (small, long TTL)
 * @type {CacheManager}
 */
const htmlCache = createCache({ maxSize: 50, ttl: 60 * 60 * 1000 }); // 1 hour

/**
 * Global template cache for content pages (larger, shorter TTL)
 * @type {CacheManager}
 */
const templateCache = createCache({ maxSize: 100, ttl: 30 * 60 * 1000 }); // 30 min

// Setup memory pressure handling
setupMemoryPressureHandler(htmlCache, templateCache);

// ============================================================================
// Module Exports (Universal Module Pattern)
// ============================================================================

const CacheManager = Object.freeze({
  // Factory
  createCache,
  
  // Key generation
  generateKey,
  versionedKey,
  sectionKey,
  hashContent,
  
  // Cached generation patterns
  generateWithCache,
  generateWithCacheAsync,
  
  // Invalidation
  invalidateByVersion,
  invalidateBySection,
  
  // Memory management
  setupMemoryPressureHandler,
  
  // Global instances
  htmlCache,
  templateCache
});

if (typeof window !== 'undefined') {
  window.FlexNetCacheManager = CacheManager;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CacheManager;
}