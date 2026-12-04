import { openStore, passwordHash } from '../src/store.js';
import { validEmail, validPassword } from '../src/security.js';

const email = (process.argv[2] || '').trim().toLowerCase();
if (!validEmail(email) || process.stdin.isTTY) {
  console.error(
    'Supply an email as an argument and pipe the password through standard input. See README.md.',
  );
  process.exit(1);
}
let password = '';
for await (const chunk of process.stdin) {
  password += chunk.toString();
  if (password.length > 130) break;
}
password = password.replace(/\r?\n$/, '');
if (!validPassword(password)) {
  console.error('Use a password of 12 to 128 characters.');
  process.exit(1);
}
const store = openStore();
store.atomic(() => {
  store.change(
    "INSERT INTO users(email,password,name,role,realm) VALUES (?,?,?,'admin','staff') ON CONFLICT(email,role,realm) DO UPDATE SET password=excluded.password",
    email,
    passwordHash(password),
    'Administrator',
  );
  const admin = store.one(
    "SELECT id FROM users WHERE email=? AND role='admin' AND realm='staff'",
    email,
  );
  store.change('DELETE FROM sessions WHERE user_id=?', admin.id);
  store.log('admin.provision', admin.id);
});
store.sql.close();
console.log('Administrator credentials saved.');
