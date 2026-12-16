export function redactSecrets(text: string, secrets: string[]): string {
  let out = text;
  for (const secret of secrets) {
    if (!secret || secret.length < 8) {
      continue;
    }
    out = out.split(secret).join("[REDACTED]");
  }
  return out;
}

export function looksLikePat(value: string): boolean {
  if (value.length < 20) {
    return false;
  }
  return /^[A-Za-z0-9]+$/.test(value);
}