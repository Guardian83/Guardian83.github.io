export const localizedDigits = (value) =>
  value.replace(/[۰-۹٠-٩]/gu, (digit) => String(digit.codePointAt(0) & 15));

export function phoneKey(value) {
  const clean = localizedDigits(value)
    .replace(/[\s()-]/g, '')
    .replace(/^00/, '+');
  if (/^\+989\d{9}$/.test(clean)) return '0' + clean.slice(3);
  if (/^989\d{9}$/.test(clean)) return '0' + clean.slice(2);
  return /^\+?\d{7,15}$/.test(clean) ? clean.replace(/^\+/, '') : '';
}
