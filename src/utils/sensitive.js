const patterns = [
  /password\s*[:=]/i,
  /api[_-]?key\s*[:=]/i,
  /secret\s*[:=]/i,
  /token\s*[:=]/i,
  /\b4[0-9]{12}(?:[0-9]{3})?\b/,
  /\b5[1-5][0-9]{14}\b/,
  /\b\d{3}-\d{2}-\d{4}\b/,
  /-----BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/,
]

export function isSensitive(text) {
  return patterns.some((pattern) => pattern.test(text))
}
