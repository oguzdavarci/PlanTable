// Reading and writing plan files safely.
// Writes are atomic (temp file + rename) and guarded: if the file changed on disk since it was read
// (say an AI agent wrote to it meanwhile), the write is refused instead of overwriting that change.

const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const { parsePlan } = require('./parse');

class PlanConflictError extends Error {
  constructor(file) {
    super(`${file} changed on disk since it was read`);
    this.code = 'conflict';
  }
}

// .../my-app/docs/ROADMAP.md -> "my-app"; .../my-app/ROADMAP.md -> "my-app".
function repoName(file) {
  const dir = path.dirname(path.resolve(file));
  return path.basename(path.basename(dir).toLowerCase() === 'docs' ? path.dirname(dir) : dir) || null;
}

const hashOf = text => crypto.createHash('sha1').update(text).digest('hex');

async function readPlan(file) {
  const text = await fsp.readFile(file, 'utf8');
  const fallbackName = repoName(file);
  return { file, text, hash: hashOf(text), plan: parsePlan(text, { fallbackName }) };
}

async function writePlan(file, text, { expectedHash } = {}) {
  if (expectedHash) {
    let current = null;
    try { current = await fsp.readFile(file, 'utf8'); } catch { /* deleted meanwhile */ }
    if (current === null || hashOf(current) !== expectedHash) throw new PlanConflictError(file);
  }
  const tmp = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.${Date.now()}.tmp`);
  await fsp.writeFile(tmp, text, 'utf8');
  try {
    await fsp.rename(tmp, file);
  } catch (err) {
    await fsp.rm(tmp, { force: true });
    throw err;
  }
  return hashOf(text);
}

/**
 * Reads the file, applies `change(text) -> text | { text }`, and writes it back
 * only if the file did not change in between. Returns whatever `change` returned plus the new hash.
 */
async function updatePlan(file, change) {
  const { text, hash } = await readPlan(file);
  const result = change(text);
  const next = typeof result === 'string' ? result : result.text;
  if (next === text) return { ...(typeof result === 'object' ? result : {}), text, hash, changed: false };
  const newHash = await writePlan(file, next, { expectedHash: hash });
  return { ...(typeof result === 'object' ? result : {}), text: next, hash: newHash, changed: true };
}

module.exports = { readPlan, writePlan, updatePlan, hashOf, repoName, PlanConflictError };
