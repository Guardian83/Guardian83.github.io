import { extname } from 'node:path';
import { MB } from './security.js';

export const answersFor = (entry) => JSON.parse(entry.answers || '{}');
export const fieldsFor = (entry) => JSON.parse(entry.field_snapshot || '[]');

export function projectComplete(entry, fields, teamMode) {
  const answers = answersFor(entry);
  return (
    Boolean(entry.title && entry.description) &&
    (teamMode !== 'required' || Boolean(entry.team_name && entry.team_members)) &&
    fields.every((item) => !item.required || Boolean(answers[item.id]))
  );
}

export function documentsComplete(rules, files) {
  return rules.every((rule) => {
    const file = files.find((item) => item.requirement_id === rule.id);
    if (!file) return !rule.required;
    return fileFits(file, rule);
  });
}

export function fileFits(file, rule) {
  const extension = extname(file.name).slice(1).toLowerCase();
  return rule.formats.split(',').includes(extension) && file.size <= rule.limit * MB;
}
