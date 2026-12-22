import crypto from "node:crypto";
import { cookies } from "next/headers";

export type UserRole = "ketua_rt" | "bendahara" | "sekretaris" | "warga";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  roleLabel: string;
  unit: string;
}

interface StoredUser extends AuthUser {
  passwordHash: string;
  salt: string;
}

const SESSION_COOKIE_NAME = "rt_connect_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || "rt-connect-dev-secret-change-in-prod";
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashPassword(password, salt), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

// Seeded local users for RT 04 / RW 02 environment management
const SEED_SALT = "rt04-rw02-seed-salt";
const USERS: StoredUser[] = [
  {
    id: "usr-ketua-01",
    name: "Budi Santoso",
    email: "ketua@rt04.id",
    phone: "081234567890",
    role: "ketua_rt",
    roleLabel: "Ketua RT 04",
    unit: "Blok A No. 01",
    salt: SEED_SALT,
    passwordHash: hashPassword("rt04aman", SEED_SALT),
  },
  {
    id: "usr-bendahara-01",
    name: "Siti Rahmawati",
    email: "bendahara@rt04.id",
    phone: "081298765432",
    role: "bendahara",
    roleLabel: "Bendahara RT",
    unit: "Blok B No. 05",
    salt: SEED_SALT,
    passwordHash: hashPassword("kasrt04", SEED_SALT),
  },
  {
    id: "usr-warga-01",
    name: "Andi Pratama",
    email: "warga@rt04.id",
    phone: "081355551234",
    role: "warga",
    roleLabel: "Warga",
    unit: "Blok C No. 12",
    salt: SEED_SALT,
    passwordHash: hashPassword("warga123", SEED_SALT),
  },
];

export function verifyCredentials(identifier: string, password: string): AuthUser | null {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized || !password) return null;

  const found = USERS.find(
    (u) => u.email.toLowerCase() === normalized || u.phone === normalized
  );
  if (!found) return null;

  const valid = verifyPassword(password, found.salt, found.passwordHash);
  if (!valid) return null;

  return {
    id: found.id,
    name: found.name,
    email: found.email,
    phone: found.phone,
    role: found.role,
    roleLabel: found.roleLabel,
    unit: found.unit,
  };
}

interface SessionPayload {
  user: AuthUser;
  exp: number;
}

function signPayload(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function createSession(user: AuthUser, rememberMe = false): Promise<void> {
  const maxAge = rememberMe ? SESSION_TTL_SECONDS * 4 : SESSION_TTL_SECONDS;
  const token = signPayload({
    user,
    exp: Date.now() + maxAge * 1000,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
}

export async function getSession(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  return payload?.user ?? null;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
