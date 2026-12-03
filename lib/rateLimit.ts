const requests = new Map<string, number[]>();
export function rateLimit(ip: string, limit = 5, windowMs = 60_000) {
  const now = Date.now();
  const previous = (requests.get(ip) ?? []).filter(time => now - time < windowMs);
  if (previous.length >= limit) return false;
  previous.push(now);
  requests.set(ip, previous);
  return true;
}
