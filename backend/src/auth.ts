import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const TTL_MS = 7 * 86_400_000;
const secret = () => process.env.ADMIN_SECRET || "dev-secret";

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function checkPassword(input: string): boolean {
  const expected = Buffer.from(process.env.ADMIN_PASSWORD || "phuoc2026");
  const given = Buffer.from(input);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

export function issueToken(): string {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + TTL_MS })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token: string): boolean {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { exp: number };
    return exp > Date.now();
  } catch {
    return false;
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!verifyToken(token)) {
    res.status(401).json({ error: "Phiên đăng nhập hết hạn, vui lòng đăng nhập lại." });
    return;
  }
  next();
}
