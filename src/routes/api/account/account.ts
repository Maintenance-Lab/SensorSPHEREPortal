import { Router } from 'express';
import { JWT_REFRESH_EXPIRESIN } from '../../../config.js';
import { getAccountById, updateAccount } from '../../../services/account.js';
import { getSession } from '../../../utils.js';
import { hash, verify } from '@node-rs/argon2';
import { createLoginSession, revokeLoginSessionsByAccountID, rotateLoginSession } from '../../../services/loginSession.js';
import { isPasswordStrong } from '../../../tools/utils.js';
import {
    generateAccessToken,
    generateRefreshToken,
    hashToken,
    setAuthCookies,
} from '../../../tools/tokens.js';

const router = Router();

router.get("/", async (req, res) => {
  const response = await getSession(req, res, true);
  if (!response) return;

  const { account, sessions } = response;
  if (!account || !sessions) return res.status(401).json({ message: "Unauthorized" });

  return res.json(response);
});

router.post("/password", async (req, res) => {
  const response = await getSession(req, res, true);
  if (!response) return;

  const { account } = response;
  if (!account) return res.status(401).json({ message: "Unauthorized" });

  let { newPass, currentPass, confirmNewPass } = req.body;
  if (typeof newPass !== "string" || typeof currentPass !== "string") {
      return res.status(400).json({ message: "Current and new password required" });
  }
  if (!isPasswordStrong(newPass)) {
      return res.status(400).json({ message: "Password must be between 15 and 128 characters long"})
  }
  if (newPass === currentPass) return res.status(400).json({ message: "New password cannot be the same as the current password" });
  if (newPass !== confirmNewPass) return res.status(400).json({ message: "New passwords do not match" });

  const { accountId } = account;
  if (!accountId) return res.status(400).json({ message: "Account ID is required" });

  const dbAccount = await getAccountById(accountId);
  const { password } = dbAccount;
  if (!password) return res.status(500).json({ message: "Internal Server Error" });

  try {
    const valid = await verify(password, currentPass);
    if (!valid) return res.status(400).json({ message: "Invalid current password" });
  } catch (error) {
    return res.status(400).json({ message: "Invalid current password" });
  }

  newPass = await hash(newPass);

  const updatedAccount = await updateAccount(accountId, { password: newPass, hasChangedPassword: true });
  if (!updatedAccount) return res.status(500).json({ message: "Internal Server Error" });

  const { name, role, hasAvatar, email, hasChangedPassword } = updatedAccount;

  const accessToken = generateAccessToken({ accountId, name, role, hasAvatar, email, hasChangedPassword });
  const expiresAt = new Date(Date.now() + JWT_REFRESH_EXPIRESIN * 1000);

  const userAgent = req.headers["user-agent"] || "Unknown";
  const ip = (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress;

  await revokeLoginSessionsByAccountID(accountId);

  const session = await createLoginSession({
      account: accountId,
      tokenHash: "pending",
      expiresAt,
      revoked: false,
      userAgent,
      ip,
  });

    const refreshToken = generateRefreshToken(accountId, session.loginSessionId);
    const tokenHash = hashToken(refreshToken);
    await rotateLoginSession(session.loginSessionId, tokenHash, expiresAt);

    return setAuthCookies(res, accessToken, refreshToken).json({
        message: "Password updated",
    });
});

export default router;
