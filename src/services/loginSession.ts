import LoginSession from '../models/LoginSession.js';
import { Op } from 'sequelize';

export const getLoginSessionsByAccountID = async (id: number): Promise<LoginSession[]> => {
    try {
        const sessions = await LoginSession.findAll({
            where: {
                account: id,
                revoked: false,
                expiresAt: { [Op.gt]: new Date() },
            },
        });
        return sessions;
    } catch (error) {
        throw error;
    }
};

export const getLoginSessionByTokenHash = async (tokenHash: string): Promise<LoginSession | null> => {
    try {
        return await LoginSession.findOne({
            where: { tokenHash },
        });
    } catch (error) {
        throw error;
    }
};

export const getLoginSessionById = async (sessionId: number): Promise<LoginSession | null> => {
    try {
        return await LoginSession.findByPk(sessionId);
    } catch (error) {
        throw error;
    }
};

export const createLoginSession = async (item: Partial<LoginSession>): Promise<LoginSession> => {
    try {
        const result = await LoginSession.create(item);
        return result;
    } catch (error) {
        throw error;
    }
};

export const rotateLoginSession = async (
    sessionId: number,
    newTokenHash: string,
    newExpiresAt: Date
): Promise<void> => {
    try {
        await LoginSession.update(
            { tokenHash: newTokenHash, expiresAt: newExpiresAt },
            { where: { loginSessionId: sessionId } }
        );
    } catch (error) {
        throw error;
    }
};

export const revokeLoginSessionByTokenHash = async (tokenHash: string): Promise<boolean> => {
    try {
        const [updatedCount] = await LoginSession.update(
            { revoked: true },
            { where: { tokenHash } }
        );
        return updatedCount > 0;
    } catch (error) {
        throw error;
    }
};

export const revokeLoginSessionById = async (sessionId: number): Promise<boolean> => {
    try {
        const [updatedCount] = await LoginSession.update(
            { revoked: true },
            { where: { loginSessionId: sessionId } }
        );
        return updatedCount > 0;
    } catch (error) {
        throw error;
    }
};

export const revokeLoginSessionsByAccountID = async (id: number): Promise<void> => {
    try {
        await LoginSession.update(
            { revoked: true },
            { where: { account: id, revoked: false } }
        );
    } catch (error) {
        throw error;
    }
};

export const deleteLoginSession = async (id: number): Promise<LoginSession> => {
    try {
        const doc = await LoginSession.findByPk(id);
        if (!doc) throw new Error("LoginSession not found");
        await doc.destroy();

        return doc;
    } catch (error) {
        throw error;
    }
};

export const deleteAllLoginSessionsByAccountID = async (id: number): Promise<boolean> => {
    try {
        await LoginSession.destroy({ where: { account: id } });
        return true;
    } catch (error) {
        throw error;
    }
};