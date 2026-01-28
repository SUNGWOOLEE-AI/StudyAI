import Redis from 'ioredis';

// Redis connection singleton
let redisClient: Redis | null = null;
let isRedisAvailable = false;

const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379');
const REDIS_PASSWORD = process.env.REDIS_PASSWORD;

// Key prefixes
const CSRF_PREFIX = 'csrf:';
const OAUTH_STATE_PREFIX = 'oauth_state:';

// TTL in seconds
const CSRF_TTL = 2 * 60 * 60; // 2 hours
const OAUTH_STATE_TTL = 10 * 60; // 10 minutes

/**
 * Initialize Redis connection with fallback to in-memory
 */
export async function initRedis(): Promise<boolean> {
    if (redisClient) return isRedisAvailable;

    try {
        redisClient = new Redis({
            host: REDIS_HOST,
            port: REDIS_PORT,
            password: REDIS_PASSWORD || undefined,
            maxRetriesPerRequest: 3,
            retryStrategy: (times) => {
                if (times > 3) {
                    console.warn('[Redis] Max retries reached, falling back to in-memory storage');
                    return null; // Stop retrying
                }
                return Math.min(times * 100, 3000);
            },
            lazyConnect: true,
        });

        redisClient.on('error', (err) => {
            console.error('[Redis] Connection error:', err.message);
            isRedisAvailable = false;
        });

        redisClient.on('connect', () => {
            console.log('[Redis] Connected successfully');
            isRedisAvailable = true;
        });

        await redisClient.connect();

        // Test connection
        await redisClient.ping();
        isRedisAvailable = true;
        console.log('[Redis] Connection established');

        return true;
    } catch (error) {
        console.warn('[Redis] Connection failed, using in-memory fallback');
        isRedisAvailable = false;
        return false;
    }
}

/**
 * Check if Redis is available
 */
export function isRedisConnected(): boolean {
    return isRedisAvailable && redisClient !== null;
}

/**
 * Get Redis client (may be null if not connected)
 */
export function getRedisClient(): Redis | null {
    return redisClient;
}

// ============== CSRF Store ==============

interface CsrfSecret {
    secret: string;
    createdAt: number;
}

// In-memory fallback for CSRF
const csrfFallback = new Map<string, CsrfSecret>();

export async function setCsrfSecret(sessionKey: string, data: CsrfSecret): Promise<void> {
    if (isRedisAvailable && redisClient) {
        try {
            await redisClient.setex(
                CSRF_PREFIX + sessionKey,
                CSRF_TTL,
                JSON.stringify(data)
            );
            return;
        } catch (error) {
            console.error('[Redis] CSRF set error, using fallback');
        }
    }
    // Fallback to in-memory
    csrfFallback.set(sessionKey, data);
}

export async function getCsrfSecret(sessionKey: string): Promise<CsrfSecret | null> {
    if (isRedisAvailable && redisClient) {
        try {
            const data = await redisClient.get(CSRF_PREFIX + sessionKey);
            if (data) {
                return JSON.parse(data);
            }
            return null;
        } catch (error) {
            console.error('[Redis] CSRF get error, using fallback');
        }
    }
    // Fallback to in-memory
    return csrfFallback.get(sessionKey) || null;
}

// ============== OAuth State Store ==============

interface OAuthStateData {
    provider: string;
    createdAt: number;
}

// In-memory fallback for OAuth state
const oauthStateFallback = new Map<string, OAuthStateData>();

export async function setOAuthState(state: string, data: OAuthStateData): Promise<void> {
    if (isRedisAvailable && redisClient) {
        try {
            await redisClient.setex(
                OAUTH_STATE_PREFIX + state,
                OAUTH_STATE_TTL,
                JSON.stringify(data)
            );
            return;
        } catch (error) {
            console.error('[Redis] OAuth state set error, using fallback');
        }
    }
    // Fallback to in-memory
    oauthStateFallback.set(state, data);
}

export async function getOAuthState(state: string): Promise<OAuthStateData | null> {
    if (isRedisAvailable && redisClient) {
        try {
            const data = await redisClient.get(OAUTH_STATE_PREFIX + state);
            if (data) {
                // Delete after reading (one-time use)
                await redisClient.del(OAUTH_STATE_PREFIX + state);
                return JSON.parse(data);
            }
            return null;
        } catch (error) {
            console.error('[Redis] OAuth state get error, using fallback');
        }
    }
    // Fallback to in-memory
    const result = oauthStateFallback.get(state) || null;
    if (result) {
        oauthStateFallback.delete(state); // One-time use
    }
    return result;
}

export async function deleteOAuthState(state: string): Promise<void> {
    if (isRedisAvailable && redisClient) {
        try {
            await redisClient.del(OAUTH_STATE_PREFIX + state);
            return;
        } catch (error) {
            console.error('[Redis] OAuth state delete error');
        }
    }
    oauthStateFallback.delete(state);
}

// ============== Cleanup ==============

/**
 * Cleanup in-memory fallback stores (for expired entries)
 */
export function cleanupFallbackStores(): void {
    const now = Date.now();

    // Cleanup CSRF
    for (const [key, value] of csrfFallback.entries()) {
        if (now - value.createdAt > CSRF_TTL * 1000) {
            csrfFallback.delete(key);
        }
    }

    // Cleanup OAuth state
    for (const [key, value] of oauthStateFallback.entries()) {
        if (now - value.createdAt > OAUTH_STATE_TTL * 1000) {
            oauthStateFallback.delete(key);
        }
    }
}

// Run cleanup every 5 minutes for in-memory fallback
const cleanupInterval = setInterval(cleanupFallbackStores, 5 * 60 * 1000);
cleanupInterval.unref(); // Don't prevent process exit

/**
 * Graceful shutdown
 */
export async function closeRedis(): Promise<void> {
    if (redisClient) {
        await redisClient.quit();
        redisClient = null;
        isRedisAvailable = false;
        console.log('[Redis] Connection closed');
    }
}
