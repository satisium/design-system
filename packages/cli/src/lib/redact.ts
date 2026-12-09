const BEARER_RE = /\b(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi;
const LICENSE_ASSIGN_RE = /\b(SATISIUM_LICENSE_KEY\s*[:=]\s*["']?)([^\s"'`]+)/gi;
const URL_CREDENTIALS_RE = /(https?:\/\/)([^/\s:@]+):([^/\s@]+)@/gi;
const TOKEN_PREFIX_RE = /\b(?:sat_live_|sat_test_|sk_live_|sk_test_|ghp_|gho_)[A-Za-z0-9_-]{8,}\b/g;

/** Scrubs license keys, bearer tokens, and URL credentials from CLI logs and error output. */
export function redactSecrets(input: string): string {
  return input
    .replace(BEARER_RE, "$1[REDACTED]")
    .replace(LICENSE_ASSIGN_RE, "$1[REDACTED]")
    .replace(URL_CREDENTIALS_RE, "$1[REDACTED]:[REDACTED]@")
    .replace(TOKEN_PREFIX_RE, "[REDACTED]");
}
