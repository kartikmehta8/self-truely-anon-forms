import db from "../../db/index.mjs";

export function listForms() {
  const stmt = db.prepare(
    "SELECT id, title, description, slug, theme, config_json AS configJson, created_at AS createdAt, updated_at AS updatedAt FROM forms ORDER BY created_at DESC",
  );
  const rows = stmt.all();
  return rows.map((row) => ({
    ...row,
    config: JSON.parse(row.configJson),
  }));
}

export function getFormBySlug(slug) {
  const stmt = db.prepare(
    "SELECT id, title, description, slug, theme, config_json AS configJson, created_at AS createdAt, updated_at AS updatedAt FROM forms WHERE slug = ?",
  );
  const row = stmt.get(slug);
  if (!row) return null;
  return {
    ...row,
    config: JSON.parse(row.configJson),
  };
}

export function createForm({ title, description, slug, theme, config }) {
  const insert = db.prepare(
    "INSERT INTO forms (title, description, slug, theme, config_json) VALUES (?, ?, ?, ?, ?)",
  );
  const info = insert.run(
    title,
    description || "",
    slug,
    theme || "light",
    JSON.stringify(config),
  );

  const select = db.prepare(
    "SELECT id, title, description, slug, theme, config_json AS configJson, created_at AS createdAt, updated_at AS updatedAt FROM forms WHERE id = ?",
  );
  const row = select.get(info.lastInsertRowid);
  return {
    ...row,
    config: JSON.parse(row.configJson),
  };
}

export function listResponsesByFormId(formId) {
  const stmt = db.prepare(
    "SELECT id, answers_json AS answersJson, self_verification_json AS selfVerificationJson, created_at AS createdAt FROM form_responses WHERE form_id = ? ORDER BY created_at DESC",
  );
  const rows = stmt.all(formId);
  return rows.map((row) => ({
    id: row.id,
    createdAt: row.createdAt,
    answers: JSON.parse(row.answersJson),
    selfVerification: row.selfVerificationJson
      ? JSON.parse(row.selfVerificationJson)
      : null,
  }));
}

export function createResponse({ formId, answers, selfVerification }) {
  const insert = db.prepare(
    "INSERT INTO form_responses (form_id, answers_json, self_verification_json) VALUES (?, ?, ?)",
  );
  const info = insert.run(
    formId,
    JSON.stringify(answers),
    selfVerification ? JSON.stringify(selfVerification) : null,
  );

  const select = db.prepare(
    "SELECT id, answers_json AS answersJson, self_verification_json AS selfVerificationJson, created_at AS createdAt FROM form_responses WHERE id = ?",
  );
  const row = select.get(info.lastInsertRowid);
  return {
    id: row.id,
    createdAt: row.createdAt,
    answers: JSON.parse(row.answersJson),
    selfVerification: row.selfVerificationJson
      ? JSON.parse(row.selfVerificationJson)
      : null,
  };
}

