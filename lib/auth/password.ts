import { compare, hash } from "bcryptjs";

const BCRYPT_COST = 12;

/** Hash dummy untuk menyamakan waktu respons saat email tidak ditemukan. */
const DUMMY_HASH = "$2b$12$Y1NffBVeDhbDXoJZ4LlO3OYhLHjbiThcHNDOh0yM89ECgSpeWolZi";

export async function hashPassword(password: string): Promise<string> {
  return hash(password, BCRYPT_COST);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return compare(password, passwordHash);
}

export async function verifyDummyPassword(password: string): Promise<void> {
  await compare(password, DUMMY_HASH);
}
