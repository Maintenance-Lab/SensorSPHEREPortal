import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { Response } from 'express';
import {
    IS_PROD,
    JWT_ACCESS_SECRET,
    JWT_REFRESH_SECRET,
    JWT_ACCESS_EXPIRESIN,
    JWT_REFRESH_EXPIRESIN,
} from '../config.js';

export interface AccessTokenPayload {
    accountId: number;
    name: string;
    role: string;
    hasAvatar: boolean;
    email: string;
    hasChangedPassword: boolean;
}

export interface RefreshTokenPayload {
    accountId: number;
    sessionId: number;
    jti: string;
}

export const hashToken = (token: string): string => {
    return crypto.createHash('sha256').update(token).digest('hex');
};

export const generateAccessToken = (payload: AccessTokenPayload): string => {
    return jwt.sign(payload, JWT_ACCESS_SECRET, {
        expiresIn: JWT_ACCESS_EXPIRESIN,
    });
};

export const generateRefreshToken = (accountId: number, sessionId: number): string => {
    const payload: RefreshTokenPayload = {
        accountId,
        sessionId,
        jti: crypto.randomBytes(16).toString('hex'),
    };
    return jwt.sign(payload, JWT_REFRESH_SECRET, {
        expiresIn: JWT_REFRESH_EXPIRESIN,
    });
};

export const setAuthCookies = (
    res: Response,
    accessToken: string,
    refreshToken: string
): Response => {
    return res
        .cookie('token', accessToken, {
            httpOnly: true,
            secure: IS_PROD,
            sameSite: 'lax',
            maxAge: JWT_ACCESS_EXPIRESIN * 1000,
        })
        .cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: IS_PROD,
            sameSite: 'lax',
            path: '/api',
            maxAge: JWT_REFRESH_EXPIRESIN * 1000,
        });
};

export const clearAuthCookies = (res: Response): Response => {
    return res
        .clearCookie('token', {
            httpOnly: true,
            secure: IS_PROD,
            sameSite: 'lax',
        })
        .clearCookie('refreshToken', {
            httpOnly: true,
            secure: IS_PROD,
            sameSite: 'lax',
            path: '/api',
        });
};