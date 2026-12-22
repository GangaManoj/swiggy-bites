import path from 'path';
import fs from 'fs';
import os from 'os';

/**
 * Resolves the repository root safely across ESM, CJS, Vitest, and Vercel Serverless.
 */
export function getProjectRoot(): string {
  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, 'public')) || fs.existsSync(path.join(cwd, 'server'))) {
    return cwd;
  }
  const parent = path.resolve(cwd, '..');
  if (fs.existsSync(path.join(parent, 'public')) || fs.existsSync(path.join(parent, 'server'))) {
    return parent;
  }
  return cwd;
}

export function isServerlessRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

/**
 * Returns a writable directory for runtime SQLite DB, SQL staging, and ephemeral uploads.
 * On Vercel serverless, /var/task is read-only so /tmp is used.
 */
export function getWritableDataDir(): string {
  if (isServerlessRuntime()) {
    return path.join(os.tmpdir(), 'swiggy-bites');
  }
  return path.join(getProjectRoot(), 'data');
}
