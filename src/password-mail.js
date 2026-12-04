export function passwordMailer({
  apiKey = process.env.RESEND_API_KEY,
  from = process.env.RESET_FROM_EMAIL,
} = {}) {
  if (!apiKey || !from) return null;
  return async ({ to, url, locale }) => {
    const fa = locale === 'fa';
    const subject = fa ? 'بازیابی گذرواژه حساب مسابقه' : 'Reset your competition account password';
    const instructions = fa
      ? 'برای انتخاب گذرواژه جدید پیوند زیر را باز کنید. این پیوند پس از ۳۰ دقیقه منقضی می‌شود.'
      : 'Open the link to choose a new password. The link expires in 30 minutes.';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + apiKey, 'content-type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, text: instructions + '\n\n' + url }),
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error('Password reset email provider returned ' + response.status);
    await response.body?.cancel();
  };
}
