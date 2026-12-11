import { rateLimit } from "express-rate-limit";

const AUTH_WINDOW_MS = 60_000; // 60 seconds
const MAX_FAILED_ATTEMPTS = 10;

export const httpLimiter = rateLimit({
  windowMs: 60_000,
  limit: 50,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: "Too many requests. Please try again later.",
});
const authAttempts = new Map();

export function isAuthRateLimited(ip, endpoint) {
  const id = `${ip}:${endpoint}`;
  const entry = authAttempts.get(id);

  if (!entry) {
    return false;
  }

  if (Date.now() >= entry.expiresAt) {
    authAttempts.delete(id);
    return false;
  }

  return entry.attempts >= MAX_FAILED_ATTEMPTS;
}

export function recordFailedAuth(ip, endpoint) {
  const id = `${ip}:${endpoint}`;
  const now = Date.now();
  const entry = authAttempts.get(id);

  if (!entry || now >= entry.expiresAt) {
    authAttempts.set(id, {
      attempts: 1,
      expiresAt: now + AUTH_WINDOW_MS,
    });
    return;
  }
  entry.attempts += 1;
}
export function getAuthRetryAfter(ip, endpoint) {
  const entry = authAttempts.get(`${ip}:${endpoint}`);

  if (!entry) return 0;

  return Math.max(0, entry.expiresAt - Date.now());
}
setInterval(() => {
  // to clean up expired entries and prevent memory leaks
  const now = Date.now();

  for (const [id, entry] of authAttempts) {
    if (now >= entry.expiresAt) {
      authAttempts.delete(id);
    }
  }
}, AUTH_WINDOW_MS).unref();
export function clearAuthAttempts(ip, endpoint) {
  authAttempts.delete(`${ip}:${endpoint}`);
}
// temporary function for debugging purposes
// function logMap(whichState,id) {
//   console.log("Current auth attempts: " + `${whichState || ""}`);
//   console.log(`  ${authAttempts.get(id)?.attempts || 0} entries`);
//   for (const [id, entry] of authAttempts) {
//     console.log(`  ${id}: ${entry.attempts} attempts, expires at ${new Date(entry.expiresAt).toISOString()}`);
//   }
// }
