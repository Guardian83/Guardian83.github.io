import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { seed } from './content.js';
import { phoneKey } from './identity.js';

export const hash = (value) => createHash('sha256').update(value).digest('hex');
export const random = (bytes = 24) => randomBytes(bytes).toString('hex');
export const iso = () => new Date().toISOString();
export function passwordHash(password) {
  const salt = random(16);
  return salt + ':' + scryptSync(password, salt, 64).toString('hex');
}
export function passwordMatches(password, stored) {
  const [salt, key] = (stored || 'unknown-account-salt:' + '0'.repeat(128)).split(':');
  return timingSafeEqual(Buffer.from(key, 'hex'), scryptSync(password, salt, 64));
}

export function openStore(
  databasePath = process.env.COMPETITION_DB || resolve('data/competition.sqlite'),
) {
  if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true, mode: 0o700 });
  const sql = new DatabaseSync(databasePath);
  sql.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS metadata (name TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS records (
      id INTEGER PRIMARY KEY AUTOINCREMENT, section TEXT NOT NULL, position INTEGER NOT NULL,
      published INTEGER NOT NULL DEFAULT 1 CHECK(published IN (0,1)), data TEXT NOT NULL CHECK(json_valid(data))
    );
    CREATE INDEX IF NOT EXISTS records_section ON records(section,position);
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, email TEXT NOT NULL, password TEXT NOT NULL, name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '', role TEXT NOT NULL CHECK(role IN ('admin','participant')), realm TEXT NOT NULL,
      UNIQUE(email,role,realm)
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL UNIQUE REFERENCES users(id), title TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'draft'
        CHECK(status IN ('draft','submitted','review','complete')),
      receipt TEXT UNIQUE, submitted TEXT, updated TEXT NOT NULL, checklist TEXT CHECK(checklist IS NULL OR json_valid(checklist))
    );
    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY, visibility TEXT NOT NULL CHECK(visibility IN ('public','private')),
      kind TEXT NOT NULL, type TEXT NOT NULL, name TEXT NOT NULL, size INTEGER NOT NULL, created TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS entry_files (
      entry_id INTEGER NOT NULL REFERENCES entries(id), requirement_id INTEGER NOT NULL,
      file_id TEXT NOT NULL UNIQUE REFERENCES files(id), PRIMARY KEY(entry_id,requirement_id)
    );
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL,
      realm TEXT NOT NULL, read INTEGER NOT NULL DEFAULT 0 CHECK(read IN (0,1))
    );
    CREATE TABLE IF NOT EXISTS audit (
      id INTEGER PRIMARY KEY, action TEXT NOT NULL, actor INTEGER REFERENCES users(id), detail TEXT NOT NULL, created TEXT NOT NULL
    );`);
  const query = (statement, ...args) => sql.prepare(statement).all(...args);
  const one = (statement, ...args) => sql.prepare(statement).get(...args);
  const change = (statement, ...args) => sql.prepare(statement).run(...args);
  const atomic = (fn) => {
    sql.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      sql.exec('COMMIT');
      return result;
    } catch (error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  };
  if (!one('SELECT value FROM metadata WHERE name=?', 'settings')) {
    atomic(() => {
      if (one('SELECT value FROM metadata WHERE name=?', 'settings')) return;
      change('INSERT INTO metadata VALUES (?,?)', 'settings', JSON.stringify(seed.settings));
      for (const [section, items] of Object.entries(seed)) {
        if (section !== 'settings')
          items.forEach((item, index) =>
            change(
              'INSERT INTO records(section,position,data) VALUES (?,?,?)',
              section,
              index,
              JSON.stringify(item),
            ),
          );
      }
    });
  }
  const settings = () => ({
    ...seed.settings,
    ...JSON.parse(one('SELECT value FROM metadata WHERE name=?', 'settings').value),
  });
  const parseRecord = ({ id, section, position, published, data }) => ({
    ...JSON.parse(data),
    id,
    section,
    position,
    published: Boolean(published),
  });
  const records = (section, all = false) =>
    query(
      'SELECT * FROM records WHERE section=? AND (published=1 OR ?=1) ORDER BY position,id',
      section,
      all ? 1 : 0,
    ).map(parseRecord);
  const record = (section, id) => {
    const row = one('SELECT * FROM records WHERE section=? AND id=?', section, id);
    return row && parseRecord(row);
  };
  if (!one('SELECT value FROM metadata WHERE name=?', 'architectural_edition')) {
    atomic(() => {
      if (one('SELECT value FROM metadata WHERE name=?', 'architectural_edition')) return;
      sql.exec(`ALTER TABLE entries ADD COLUMN team_name TEXT NOT NULL DEFAULT '';
        ALTER TABLE entries ADD COLUMN team_members TEXT NOT NULL DEFAULT '';
        ALTER TABLE entries ADD COLUMN answers TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(answers));
        ALTER TABLE entries ADD COLUMN field_snapshot TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(field_snapshot));`);

      for (const [key, after] of [
        ['quick', 'facts'],
        ['organizers', 'jury'],
      ]) {
        const blocks = records('home', true);
        if (blocks.some((block) => block.key === key)) continue;
        const previous = blocks.find((block) => block.key === after);
        const position = (previous?.position ?? blocks.at(-1)?.position ?? -1) + 1;
        change("UPDATE records SET position=position+1 WHERE section='home' AND position>=?", position);
        change(
          "INSERT INTO records(section,position,data) VALUES ('home',?,?)",
          position,
          JSON.stringify(seed.home.find((block) => block.key === key)),
        );
      }

      const saved = settings();
      if (saved.preview && !records('gallery', true).length) {
        seed.gallery.forEach((item, index) =>
          change(
            "INSERT INTO records(section,position,data) VALUES ('gallery',?,?)",
            index,
            JSON.stringify(item),
          ),
        );
      }
      if (
        saved.preview &&
        saved.heroImage === '/assets/hero.webp' &&
        saved.heroAlt?.en === 'Concept image of a rammed-earth courtyard and reflecting pool'
      ) {
        saved.heroImage = seed.settings.heroImage;
        saved.heroAlt = seed.settings.heroAlt;
        if (saved.primaryLabel.en === 'Register' && saved.primaryLabel.fa === 'ثبت‌نام')
          saved.primaryLabel = seed.settings.primaryLabel;
        if (
          saved.secondaryLabel.en === 'Read the guidelines' &&
          saved.secondaryLabel.fa === 'مطالعه راهنما'
        )
          saved.secondaryLabel = seed.settings.secondaryLabel;
        change('UPDATE metadata SET value=? WHERE name=?', JSON.stringify(saved), 'settings');
      }
      change('INSERT INTO metadata VALUES (?,?)', 'architectural_edition', '2');
    });
  }
  if (!one('SELECT value FROM metadata WHERE name=?', 'participant_accounts_v2')) {
    atomic(() => {
      if (one('SELECT value FROM metadata WHERE name=?', 'participant_accounts_v2')) return;
      sql.exec(`ALTER TABLE users ADD COLUMN phone_login TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN terms_accepted TEXT;
        ALTER TABLE users ADD COLUMN terms_version TEXT;
        CREATE INDEX users_phone_login ON users(role,realm,phone_login);
        CREATE TABLE password_resets (
          token TEXT PRIMARY KEY, user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
          expires INTEGER NOT NULL
        );`);
      for (const user of query("SELECT id,phone FROM users WHERE role='participant' AND phone<>''"))
        change('UPDATE users SET phone_login=? WHERE id=?', phoneKey(user.phone), user.id);
      if (!records('pages', true).some((page) => page.key === 'terms')) {
        const terms = seed.pages.find((page) => page.key === 'terms');
        const position = (records('pages', true).at(-1)?.position ?? -1) + 1;
        change(
          "INSERT INTO records(section,position,data) VALUES ('pages',?,?)",
          position,
          JSON.stringify(terms),
        );
      }
      const saved = settings();
      if (
        saved.preview &&
        saved.name.en === 'Common Ground' &&
        saved.name.fa === 'زمین مشترک' &&
        saved.heroTitle.en === 'Common\nGround' &&
        saved.heroTitle.fa === 'زمین\nمشترک' &&
        ['/assets/hero.webp', '/assets/civic-hero.webp', '/assets/innovation-hero.webp'].includes(
          saved.heroImage,
        )
      ) {
        for (const key of ['name', 'heroTitle', 'heroAlt', 'heroImage']) {
          saved[key] = seed.settings[key];
        }
        if (saved.descriptor.en === 'Landscape Design Competition')
          saved.descriptor = seed.settings.descriptor;
        if (
          saved.heroLead.en ===
          'An architecture and landscape design competition exploring how public space can bring people together.'
        )
          saved.heroLead = seed.settings.heroLead;
        if (saved.primaryLink === '/participate') saved.primaryLink = seed.settings.primaryLink;
        change('UPDATE metadata SET value=? WHERE name=?', JSON.stringify(saved), 'settings');
      }
      change('INSERT INTO metadata VALUES (?,?)', 'participant_accounts_v2', '1');
    });
  }
  if (
    !one(
      'SELECT id FROM records WHERE section=? AND json_extract(data,?)=?',
      'home',
      '$.key',
      'countdown',
    )
  ) {
    atomic(() => {
      if (
        !one(
          'SELECT id FROM records WHERE section=? AND json_extract(data,?)=?',
          'home',
          '$.key',
          'countdown',
        )
      ) {
        change("UPDATE records SET position=position+1 WHERE section='home' AND position>=1");
        change(
          "INSERT INTO records(section,position,data) VALUES ('home',1,?)",
          JSON.stringify(seed.home.find((block) => block.key === 'countdown')),
        );
      }
    });
  }
  if (!one('SELECT value FROM metadata WHERE name=?', 'editorial_home_v1')) {
    atomic(() => {
      if (one('SELECT value FROM metadata WHERE name=?', 'editorial_home_v1')) return;
      const blocks = new Set(records('home', true).map((block) => block.key));
      let position = (records('home', true).at(-1)?.position ?? -1) + 1;
      for (const block of seed.home) {
        if (blocks.has(block.key)) continue;
        change("INSERT INTO records(section,position,data) VALUES ('home',?,?)", position++, JSON.stringify(block));
      }
      if (!records('history', true).length) {
        for (const [index, period] of seed.history.entries()) {
          change("INSERT INTO records(section,position,data) VALUES ('history',?,?)", index, JSON.stringify(period));
        }
      }
      change('INSERT INTO metadata VALUES (?,?)', 'editorial_home_v1', '1');
    });
  }
  if (!one('SELECT value FROM metadata WHERE name=?', 'history_open_site_v1')) {
    atomic(() => {
      if (one('SELECT value FROM metadata WHERE name=?', 'history_open_site_v1')) return;
      const { id, section, position, published, ...opening } = records('history', true).find(
        (period) => Number(period.year) === 1400 && period.image === '/assets/history-square-1400.webp',
      ) || {};
      if (id) {
        const final = seed.history.find(({ year }) => year === '1400');
        opening.image = final.image;
        if (opening.imageStart === '/assets/city-tabriz-1400.webp') opening.imageStart = '';
        if (opening.imageEnd === '/assets/city-rasht-1400.webp') opening.imageEnd = '';
        if (opening.title?.en === 'Contemporary city') opening.title.en = final.title.en;
        if (opening.title?.fa === 'شهر معاصر') opening.title.fa = final.title.fa;
        if (opening.body?.en === 'A wide city view places the built fabric alongside its landscape.')
          opening.body.en = final.body.en;
        if (opening.body?.fa === 'نمای گسترده شهر، بافت ساخته‌شده را در کنار منظر طبیعی قرار می‌دهد.')
          opening.body.fa = final.body.fa;
        change("UPDATE records SET data=? WHERE id=? AND section='history'", JSON.stringify(opening), id);
      }
      change('INSERT INTO metadata VALUES (?,?)', 'history_open_site_v1', '1');
    });
  }
  function resourceFile(path) {
    const media = /^\/media\/([a-f0-9]{40})$/.exec(path || '');
    if (media) return one("SELECT name,size FROM files WHERE id=? AND visibility='public'", media[1]);
    const asset = /^\/assets\/([a-z0-9_.-]+)$/i.exec(path || '');
    if (!asset || asset[1].startsWith('.')) return null;
    const size = statSync(resolve('public/assets', asset[1]), { throwIfNoEntry: false });
    return size?.isFile() ? { name: asset[1], size: size.size } : null;
  }
  const content = () => ({
    settings: settings(),
    ...Object.fromEntries(
      Object.keys(seed)
        .filter((section) => section !== 'settings')
        .map((section) => [
          section,
          section === 'resources'
            ? records(section).map((item) => ({
                ...item,
                fileMeta: resourceFile(item.file),
                fileFaMeta: resourceFile(item.fileFa),
              }))
            : records(section),
        ]),
    ),
  });
  const log = (action, actor, detail = '') =>
    change(
      'INSERT INTO audit(action,actor,detail,created) VALUES (?,?,?,?)',
      action,
      actor,
      detail,
      iso(),
    );
  const file = (id) => one('SELECT * FROM files WHERE id=?', id);
  const filesFor = (entryId) =>
    query(
      'SELECT files.*, entry_files.requirement_id FROM entry_files JOIN files ON files.id=entry_files.file_id WHERE entry_id=?',
      entryId,
    );
  return { sql, query, one, change, atomic, settings, record, records, content, log, file, filesFor };
}
