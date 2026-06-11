const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

const UPLOAD_DIR = path.join(__dirname, '../../uploads');
const PUBLIC_BASE = process.env.UPLOAD_PUBLIC_URL || 'http://localhost:4000/uploads';

const ALLOWED = {
  product_image: {
    mimes: ['image/jpeg', 'image/png', 'image/webp'],
    maxBytes: 5 * 1024 * 1024,
    folder: 'products',
  },
  cv: {
    mimes: ['application/pdf'],
    maxBytes: 10 * 1024 * 1024,
    folder: 'cvs',
  },
};

function useS3() {
  return Boolean(process.env.S3_BUCKET && process.env.S3_ACCESS_KEY && process.env.S3_SECRET_KEY);
}

function getS3Client() {
  const config = {
    region: process.env.S3_REGION || 'us-east-1',
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY,
      secretAccessKey: process.env.S3_SECRET_KEY,
    },
  };
  if (process.env.S3_ENDPOINT) {
    config.endpoint = process.env.S3_ENDPOINT;
    config.forcePathStyle = process.env.S3_FORCE_PATH_STYLE !== 'false';
  }
  return new S3Client(config);
}

function publicUrl(key) {
  if (process.env.S3_PUBLIC_URL) {
    return `${process.env.S3_PUBLIC_URL.replace(/\/$/, '')}/${key}`;
  }
  return `${PUBLIC_BASE}/${key}`;
}

function validateFile(file, type) {
  const rules = ALLOWED[type];
  if (!rules) {
    throw Object.assign(new Error('Invalid upload type'), { status: 400 });
  }
  if (!rules.mimes.includes(file.mimetype)) {
    throw Object.assign(new Error(`Invalid file type. Allowed: ${rules.mimes.join(', ')}`), { status: 400 });
  }
  if (file.size > rules.maxBytes) {
    throw Object.assign(new Error(`File too large. Max ${rules.maxBytes / 1024 / 1024}MB`), { status: 400 });
  }
  return rules;
}

async function uploadToS3(file, type, userId) {
  const rules = validateFile(file, type);
  const ext = path.extname(file.originalname) || (type === 'cv' ? '.pdf' : '.jpg');
  const key = `${rules.folder}/${userId}/${uuidv4()}${ext}`;

  const client = getS3Client();
  const params = {
    Bucket: process.env.S3_BUCKET,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
  };
  if (process.env.S3_ACL) params.ACL = process.env.S3_ACL;
  await client.send(new PutObjectCommand(params));

  return { url: publicUrl(key), key, filename: file.originalname };
}

async function uploadToLocal(file, type, userId) {
  const rules = validateFile(file, type);
  const ext = path.extname(file.originalname) || (type === 'cv' ? '.pdf' : '.jpg');
  const key = `${rules.folder}/${userId}/${uuidv4()}${ext}`;
  const dest = path.join(UPLOAD_DIR, key);

  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, file.buffer);

  return { url: publicUrl(key), key, filename: file.originalname };
}

async function uploadFile(file, type, userId) {
  if (!file) {
    throw Object.assign(new Error('No file provided'), { status: 400 });
  }

  try {
    if (useS3()) {
      return await uploadToS3(file, type, userId);
    }
    logger.info('S3 not configured — storing upload locally');
    return await uploadToLocal(file, type, userId);
  } catch (err) {
    if (err.status) throw err;
    logger.error('Upload failed', err);
    throw Object.assign(new Error('Upload failed'), { status: 500 });
  }
}

function ensureUploadDir() {
  if (!useS3()) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

module.exports = { uploadFile, ensureUploadDir, ALLOWED };
