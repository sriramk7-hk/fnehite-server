import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import { RedisClientType } from 'redis';
import redisClient from './redis';
import { logger } from './logger';
import fintechPrimitives from '../constants/fintech-primitives';

interface AuthResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: String;
  refresh_expires_in?:Number;
  token_type: String;
  "not-before-policy"?: String;
  scope: String;
}

class FintechPrimitivesService {
  public client: AxiosInstance;
  private redis: RedisClientType;
  private readonly TOKEN_OBJ_KEY = fintechPrimitives.REDIS_CACHE_KEYS.TOKEN_OBJ_KEY;
  
  // The "Lock": stores the active refresh promise
  private refreshTokenPromise: Promise<any | null> | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: fintechPrimitives.BASE_URL,
      headers: { 'x-tenant-id': process.env.FINTECH_PRIMITIVES_TENANT_ID, 'Content-Type': 'application/json' }
    });

    this.redis = redisClient;
    this.redis.connect().catch(logger.error);

    this.initializeInterceptors();
  }

  private initializeInterceptors(): void {
    this.client.interceptors.request.use(
      async (config: InternalAxiosRequestConfig) => {
        const tokenObj = await this.getValidToken();
        console.log("TOKEN_OBJ", tokenObj)
        if (tokenObj && config.headers) {
          config.headers.Authorization = `${tokenObj.token_type} ${tokenObj.access_token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );
  }

  private async getValidToken(): Promise<any | null> {
    // 1. Check Redis Cache first (Fastest path)
    const cachedToken = await this.redis.get(this.TOKEN_OBJ_KEY);
    if (cachedToken) return JSON.parse(cachedToken);

    // 2. If no cache, check if another request is already fetching a token
    if (this.refreshTokenPromise) {
      logger.info('Waiting for existing token refresh process...');
      return this.refreshTokenPromise;
    }

    // 3. Start the refresh process and "Lock" it
    this.refreshTokenPromise = (async () => {
      try {
        logger.info('Fetching new token from Third Party API...');
        const { data } = await axios.post<AuthResponse>(
          fintechPrimitives.BASE_URL+fintechPrimitives.ENDPOINTS.POST_TENANT_TOKEN_GENERATION as string,
          {
            client_id: process.env.FINTECH_PRIMITIVES_CLIENT_ID,
            client_secret: process.env.FINTECH_PRIMITIVES_CLIENT_SECRET,
            grant_type: process.env.FINTECH_PRIMITIVES_GRANT_TYPE
          },
          {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
          }
        );

        const tokenObj = data;
        await this.redis.set(this.TOKEN_OBJ_KEY, JSON.stringify(tokenObj), { EX: data.expires_in - 60 }); // -60, to avios race condition

        return tokenObj;
      } catch (error) {
        logger.error('Token Refresh Failed:', error);
        return null;
      } finally {
        // 4. Release the lock whether it succeeded or failed
        this.refreshTokenPromise = null;
      }
    })();

    return this.refreshTokenPromise;
  }
}

class CybrillaPOAGateWayService {
  public client: AxiosInstance;
  private redis: RedisClientType;
  private readonly TOKEN_OBJ_KEY = fintechPrimitives.REDIS_CACHE_KEYS.POA_TOKEN_OBJ;
  
  // The "Lock": stores the active refresh promise
  private refreshTokenPromise: Promise<any | null> | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: fintechPrimitives.POA_BASE_URL,
      headers: { 'Content-Type': 'application/json' }
    });

    this.redis = redisClient;
    this.redis.connect().catch(logger.error);

    this.initializeInterceptors();
  }

  private initializeInterceptors(): void {
    this.client.interceptors.request.use(
      async (config: InternalAxiosRequestConfig) => {
        const tokenObj = await this.getValidToken();
        console.log("[CybrillaPOA] TOKEN_OBJ", tokenObj)
        if (tokenObj && config.headers) {
          config.headers.Authorization = `${tokenObj.token_type} ${tokenObj.access_token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );
  }

  private async getValidToken(): Promise<any | null> {
    // 1. Check Redis Cache first (Fastest path)
    const cachedToken = await this.redis.get(this.TOKEN_OBJ_KEY);
    if (cachedToken) return JSON.parse(cachedToken);

    // 2. If no cache, check if another request is already fetching a token
    if (this.refreshTokenPromise) {
      logger.info('[CybrillaPOA] Waiting for existing token refresh process...');
      return this.refreshTokenPromise;
    }

    // 3. Start the refresh process and "Lock" it
    this.refreshTokenPromise = (async () => {
      try {
        logger.info('[CybrillaPOA] Fetching new token from Third Party API...');
        const { data } = await axios.post<AuthResponse>(
          fintechPrimitives.BASE_URL+fintechPrimitives.ENDPOINTS.POA_TOKEN_GENERATION as string,
          {
            client_id: process.env.CYBRILLA_POA_GATEWAY_CLIENT_ID,
            client_secret: process.env.CYBRILLA_POA_GATEWAY_CLIENT_SECRET,
            grant_type: process.env.CYBRILLA_POA_GATEWAY_GRANT_TYPE
          },
          {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
          }
        );

        const tokenObj = data;
        await this.redis.set(this.TOKEN_OBJ_KEY, JSON.stringify(tokenObj), { EX: data.expires_in - 60 }); // -60, to avios race condition

        return tokenObj;
      } catch (error) {
        logger.error('[CybrillaPOA] Token Refresh Failed:', error);
        return null;
      } finally {
        // 4. Release the lock whether it succeeded or failed
        this.refreshTokenPromise = null;
      }
    })();

    return this.refreshTokenPromise;
  }
}

const FintechPrimitivesServiceClient = new FintechPrimitivesService().client
const CybrillaPOAGateWayServiceClient = new CybrillaPOAGateWayService().client

export { FintechPrimitivesServiceClient, CybrillaPOAGateWayServiceClient }