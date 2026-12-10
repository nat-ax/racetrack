import { staffInterfaces } from "./interfaces.js";

const requiredKeys = staffInterfaces.map(({ keyName }) => keyName);

/**
 * Checks that required access keys are defined as environment variables and have distinct values.
 * @returns {string | null} An error message, or null when all keys are valid.
 */
export function validateAccessKeys(env) {
  const missingKeys = requiredKeys.filter((name) => !env[name]?.trim());
  if (missingKeys.length > 0) {
    return `Set these required access keys in .env or your shell:\n${missingKeys.join("\n")}\n`;
  }

  const values = requiredKeys.map((name) => env[name]);
  if (new Set(values).size !== requiredKeys.length) {
    return `Use a distinct value for each access key:\n${requiredKeys.join("\n")}\n`;
  }

  return null;
}
