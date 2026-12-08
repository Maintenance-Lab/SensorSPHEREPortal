import { Router } from 'express';
import jwt from 'jsonwebtoken';
import {
    IS_PROD,
    JWT_REFRESH_SECRET,
    JWT_REFRESH_EXPIRESIN,
} from '../../config.js';
import { getAccountById, getAccountByNameOrEmail } from '../../services/account.js';
import { verify } from '@node-rs/argon2';
import {
    createLoginSession,
    getLoginSessionByTokenHash,
    revokeLoginSessionByTokenHash,
    rotateLoginSession,
} from '../../services/loginSession.js';
import {
    clearAuthCookies,
    generateAccessToken,
    generateRefreshToken,
    hashToken,
    RefreshTokenPayload,
    setAuthCookies,
} from '../../tools/tokens.js';

const router = Router();

router.post("/", async (req, res) => {
    const { username, password } = req.body;

    try {
        const account = await getAccountByNameOrEmail(username);
        if (!account) return res.json({ success: false, location: null, error: "Invalid login credentials" });
        if (!account.enabled)
            return res.json({
                success: false,
                location: null,
                error: "Account is disabled, contact your system administrator",
            });

        const isValid = await verify(account.password, password);
        if (!isValid) return res.json({ success: false, location: null, error: "Invalid login credentials" });

        const { accountId, name, role, hasAvatar, email, hasChangedPassword } = account;

        const accessToken = generateAccessToken({ accountId, name, role, hasAvatar, email, hasChangedPassword });
        const refreshToken = generateRefreshToken(accountId);
        const tokenHash = hashToken(refreshToken);
        const expiresAt = new Date(Date.now() + JWT_REFRESH_EXPIRESIN * 1000);

        const userAgent = req.headers["user-agent"] || "Unknown";
        const ip = (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress || "Unknown";

        await createLoginSession({
            account: accountId,
            tokenHash,
            expiresAt,
            revoked: false,
            userAgent,
            ip,
        });

        return setAuthCookies(res, accessToken, refreshToken).json({
            success: true,
            location: "/home",
            error: null,
            user: { accountId, name, role, hasAvatar, email, hasChangedPassword },
        });
    } catch (error) {
        if (!IS_PROD) console.error("Error logging in", error);
        return res.json({ success: false, location: null, error: "Invalid login credentials" });
    }
});

router.post("/refresh", async (req, res) => {
    try {
        const refreshToken = req.cookies?.refreshToken;
        if (!refreshToken) {
            return clearAuthCookies(res).status(401).json({ success: false, error: "No refresh token provided" });
        }

        const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as RefreshTokenPayload;
        const oldTokenHash = hashToken(refreshToken);
        const session = await getLoginSessionByTokenHash(oldTokenHash);

        if (!session || session.revoked || new Date(session.expiresAt) <= new Date()) {
            return clearAuthCookies(res).status(401).json({ success: false, error: "Invalid or expired refresh token" });
        }

        const account = await getAccountById(decoded.accountId);
        if (!account || !account.enabled) {
            await revokeLoginSessionByTokenHash(oldTokenHash);
            return clearAuthCookies(res).status(401).json({ success: false, error: "Account unavailable" });
        }

        const { accountId, name, role, hasAvatar, email, hasChangedPassword } = account;

        const newAccessToken = generateAccessToken({ accountId, name, role, hasAvatar, email, hasChangedPassword });
        const newRefreshToken = generateRefreshToken(accountId);
        const newTokenHash = hashToken(newRefreshToken);
        const newExpiresAt = new Date(Date.now() + JWT_REFRESH_EXPIRESIN * 1000);

        await rotateLoginSession(session.loginSessionId, newTokenHash, newExpiresAt);

        return setAuthCookies(res, newAccessToken, newRefreshToken).json({ success: true });
    } catch (error) {
        if (!IS_PROD) console.error("Error refreshing token", error);
        return clearAuthCookies(res).status(401).json({ success: false, error: "Invalid refresh token" });
    }
});

router.post("/logout", async (req, res) => {
    try {
        const refreshToken = req.cookies?.refreshToken;
        if (refreshToken) {
            const tokenHash = hashToken(refreshToken);
            await revokeLoginSessionByTokenHash(tokenHash);
        }
        return clearAuthCookies(res).json({ success: true });
    } catch (error) {
        if (!IS_PROD) console.error("Error logging out", error);
        return clearAuthCookies(res).status(500).json({ success: false, error: "Error logging out" });
    }
});

export default router;