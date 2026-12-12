import { scrypt, timingSafeEqual } from 'node:crypto'
import { base64url, fromBase64url, randomToken } from './security'

// OWASP's 16 MiB scrypt profile. Native crypto avoids Workers' PBKDF2 cap.
const options = { N: 16384, r: 8, p: 5, maxmem: 32 * 1024 * 1024 }
const derive = (password: string, salt: string) => new Promise<Uint8Array>((resolve, reject) => {
  scrypt(password, salt, 32, options, (error, key) => error ? reject(error) : resolve(key))
})

export function validPassword(password: unknown): password is string {
  return typeof password === 'string' && [...password].length >= 15 && [...password].length <= 128
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomToken(16)
  return `scrypt:16384:8:5:${salt}:${base64url(await derive(password, salt))}`
}

export async function checkPassword(password: string, encoded?: string): Promise<boolean> {
  const parts = encoded?.split(':')
  const valid = parts?.length === 6 && parts.slice(0, 4).join(':') === 'scrypt:16384:8:5'
  // Unknown accounts take the same expensive hashing path as known accounts.
  const salt = valid ? parts[4] : 'pwp-unknown-account-salt'
  const actual = await derive(password, salt)
  const expected = valid ? fromBase64url(parts[5]) : new Uint8Array(32)
  return expected.length === actual.length && timingSafeEqual(actual, expected) && Boolean(valid)
}
