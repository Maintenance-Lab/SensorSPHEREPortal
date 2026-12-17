import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { IS_PROD, JWT_ACCESS_SECRET } from './config.js';
import Account from './models/Account.js';
import { getLoginSessionsByAccountID } from './services/loginSession.js';
import LoginSession from './models/LoginSession.js';
import { AccessTokenPayload } from './tools/tokens.js';

const isValidObjectID = (id: number): boolean => {
    return Number.isInteger(id) && id >= 0 && id <= 100000000;
};

export const createAccountResponse = (account: Partial<Account>): Partial<Account> => {
    const { accountId, enabled, name, email, meta, createdAt, hasChangedPassword, role, hasAvatar } = account;
    return {
        accountId,
        enabled,
        name,
        email,
        meta,
        createdAt,
        hasChangedPassword,
        role,
        hasAvatar,
    };
};

export const createBaseAccount = (account: Partial<Account>): Partial<Account> => {
    return {
        accountId: account.accountId,
        name: account.name,
        email: account.email,
    };
};

export interface SessionResponse {
    account: Partial<Account>;
    sessions: LoginSession[];
}

export const getSession = async (
    req: Request,
    res: Response,
    allowUnchangedPassword = false
): Promise<SessionResponse | false> => {
    try {
        const cookies = req.cookies || {};

        if (!cookies.token) {
            res.status(401).send("Unauthorized");
            return false;
        }

        const account = jwt.verify(cookies.token, JWT_ACCESS_SECRET) as AccessTokenPayload;
        if (!account) {
            res.clearCookie("token", { httpOnly: true, secure: IS_PROD, sameSite: "lax" }).status(401).send("Unauthorized");
            return false;
        }

        if (!allowUnchangedPassword && account.hasChangedPassword === false) {
            res.status(403).json({ message: "Password change required" });
            return false;
        }

        const { accountId } = account;
        if (!isValidObjectID(accountId)) {
            res.clearCookie("token", { httpOnly: true, secure: IS_PROD, sameSite: "lax" }).status(401).send("Unauthorized");
            return false;
        }

        const sessions = await getLoginSessionsByAccountID(accountId);
        if (!sessions || sessions.length === 0) {
            res.clearCookie("token", { httpOnly: true, secure: IS_PROD, sameSite: "lax" }).status(401).send("Unauthorized");
            return false;
        }

        const ip = (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress;

        const matchingSession = sessions.find((s) => s.ip === ip);
        if (!matchingSession) {
            res.clearCookie("token", { httpOnly: true, secure: IS_PROD, sameSite: "lax" }).status(401).send("Unauthorized");
            return false;
        }

        return { account, sessions };
    } catch (error: any) {
        if (!IS_PROD) console.error("Error verifying session", error.message);
        res.clearCookie("token", { httpOnly: true, secure: IS_PROD, sameSite: "lax" }).status(401).send("Unauthorized");
        return false;
    }
};

export const isAdmin = async (req: Request, res: Response) => {
    const sessionResponse = await getSession(req, res);
    if (!sessionResponse) return false;

    const { account } = sessionResponse;
    if (account.role !== "administrator" && account.role !== "admin") {
        res.status(403).send("Forbidden");
        return false;
    }

    return account;
};