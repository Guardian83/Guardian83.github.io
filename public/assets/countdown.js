export function countdownParts(deadline, now = Date.now()) {
  if (!Number.isFinite(deadline)) return null;
  let remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
  return [86400, 3600, 60, 1].map((unit) => {
    const value = Math.floor(remaining / unit);
    remaining %= unit;
    return value;
  });
}
