import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

const DATA_FILE = path.join(process.cwd(), 'data', 'documents.json');

function ensureDataFile() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, '[]', 'utf-8');
  }
}

export function getAllDocuments() {
  ensureDataFile();
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  return JSON.parse(raw);
}

export function getDocumentBySlug(slug) {
  const docs = getAllDocuments();
  return docs.find((d) => d.slug === slug) || null;
}

export function getDocumentById(id) {
  const docs = getAllDocuments();
  return docs.find((d) => d.id === id) || null;
}

export function createDocument({ name, html, slug }) {
  const docs = getAllDocuments();

  // Check if slug already exists — update it
  const existingIndex = docs.findIndex((d) => d.slug === slug);

  const now = new Date().toISOString();

  if (existingIndex !== -1) {
    docs[existingIndex] = {
      ...docs[existingIndex],
      name,
      html,
      updatedAt: now,
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(docs, null, 2), 'utf-8');
    return docs[existingIndex];
  }

  const doc = {
    id: randomUUID(),
    name,
    slug,
    html,
    createdAt: now,
    updatedAt: now,
  };

  docs.push(doc);
  fs.writeFileSync(DATA_FILE, JSON.stringify(docs, null, 2), 'utf-8');
  return doc;
}

export function deleteDocument(id) {
  const docs = getAllDocuments();
  const index = docs.findIndex((d) => d.id === id);
  if (index === -1) return false;
  docs.splice(index, 1);
  fs.writeFileSync(DATA_FILE, JSON.stringify(docs, null, 2), 'utf-8');
  return true;
}

export function updateDocument(id, { name, html, slug }) {
  const docs = getAllDocuments();
  const index = docs.findIndex((d) => d.id === id);
  if (index === -1) return null;

  const now = new Date().toISOString();
  if (name !== undefined) docs[index].name = name;
  if (html !== undefined) docs[index].html = html;
  if (slug !== undefined) docs[index].slug = slug;
  docs[index].updatedAt = now;

  fs.writeFileSync(DATA_FILE, JSON.stringify(docs, null, 2), 'utf-8');
  return docs[index];
}
