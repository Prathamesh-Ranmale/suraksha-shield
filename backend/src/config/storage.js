const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const env = require('./env');
const AppError = require('../utils/AppError');

/**
 * Pluggable storage adapter interface.
 * Default driver: local disk storage (swap with S3/R2/GCS adapter in production).
 */
class LocalStorageAdapter {
  constructor(baseDir) {
    this.baseDir = path.resolve(baseDir);
  }

  ensureDirectory(subDir = '') {
    const target = this._safeResolve(subDir);
    fs.mkdirSync(target, { recursive: true });
    return target;
  }

  _safeResolve(relativePath) {
    const resolved = path.resolve(this.baseDir, relativePath);
    if (!resolved.startsWith(this.baseDir)) {
      throw new AppError('Invalid storage path.', 400, 'INVALID_STORAGE_PATH');
    }
    return resolved;
  }

  async save({ buffer, originalName, folder = 'policies' }) {
    const ext = path.extname(originalName).toLowerCase();
    const safeFileName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    const relativeKey = path.posix.join(folder, safeFileName);
    const dir = this.ensureDirectory(folder);
    const fullPath = path.join(dir, safeFileName);
    await fs.promises.writeFile(fullPath, buffer);
    return {
      driver: 'local',
      storageKey: relativeKey,
      size: buffer.length,
    };
  }

  async read(storageKey) {
    const fullPath = this._safeResolve(storageKey);
    return fs.promises.readFile(fullPath);
  }

  getReadStream(storageKey) {
    const fullPath = this._safeResolve(storageKey);
    if (!fs.existsSync(fullPath)) {
      throw new AppError('Stored document not found.', 404, 'DOCUMENT_NOT_FOUND');
    }
    return fs.createReadStream(fullPath);
  }

  async remove(storageKey) {
    const fullPath = this._safeResolve(storageKey);
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
    }
  }
}

function createStorageAdapter() {
  if (env.storageDriver === 'local') {
    return new LocalStorageAdapter(env.uploadDir);
  }
  throw new Error(
    `Storage driver "${env.storageDriver}" is not configured yet. Set STORAGE_DRIVER=local or register an adapter.`
  );
}

module.exports = {
  LocalStorageAdapter,
  createStorageAdapter,
  storage: createStorageAdapter(),
};
