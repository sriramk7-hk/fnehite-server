import bcrypt from "bcrypt";
import redisClient from "./redis";

const BCRYPT_ROUNDS = 8;

export const generateOtpCode = (): string => {
    const n = Math.floor(Math.random() * 1_000_000);
    return n.toString().padStart(6, "0");
};

export const hashOtpCode = async (code: string): Promise<string> => {
    return bcrypt.hash(code, BCRYPT_ROUNDS);
};

export const compareOtpCode = async (code: string, hash: string): Promise<boolean> => {
    return bcrypt.compare(code, hash);
};

export const storeOtpHash = async (key: string, hash: string, ttlSeconds: number): Promise<void> => {
    await redisClient.set(key, hash, { EX: ttlSeconds });
};

export const getOtpHash = async (key: string): Promise<string | null> => {
    return redisClient.get(key);
};

export const deleteOtpHash = async (key: string): Promise<void> => {
    await redisClient.del(key);
};
