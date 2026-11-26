import { createHash, randomBytes } from 'crypto';

export function generatePkceAndState() {
  // 1. Random string for CSRF protection
  const state = randomBytes(16).toString('base64url');

  // 2. Random secret string (keep this on your server/cookie for the /token step)
  const codeVerifier = randomBytes(32).toString('base64url');

  // 3. Base64URL-encoded SHA-256 hash of the verifier (sent in the /auth URL)
  const codeChallenge = createHash('sha256')
    .update(codeVerifier)
    .digest('base64url');

  return { state, codeVerifier, codeChallenge };
}
