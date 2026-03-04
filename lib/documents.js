import { randomUUID } from 'crypto';
import { getCollection } from './mongodb';

export async function getAllDocuments() {
  const col = await getCollection();
  return col.find({}).toArray();
}

export async function getDocumentBySlug(slug) {
  const col = await getCollection();
  return col.findOne({ slug });
}

export async function getDocumentById(id) {
  const col = await getCollection();
  return col.findOne({ id });
}

export async function createDocument({ name, html, slug }) {
  const col = await getCollection();
  const now = new Date().toISOString();

  // Check if slug already exists — update it
  const existing = await col.findOne({ slug });

  if (existing) {
    await col.updateOne(
      { slug },
      { $set: { name, html, updatedAt: now } }
    );
    return { ...existing, name, html, updatedAt: now };
  }

  const doc = {
    id: randomUUID(),
    name,
    slug,
    html,
    createdAt: now,
    updatedAt: now,
  };

  await col.insertOne(doc);
  return doc;
}

export async function deleteDocument(id) {
  const col = await getCollection();
  const result = await col.deleteOne({ id });
  return result.deletedCount > 0;
}

export async function updateDocument(id, { name, html, slug }) {
  const col = await getCollection();
  const updateFields = { updatedAt: new Date().toISOString() };

  if (name !== undefined) updateFields.name = name;
  if (html !== undefined) updateFields.html = html;
  if (slug !== undefined) updateFields.slug = slug;

  const result = await col.findOneAndUpdate(
    { id },
    { $set: updateFields },
    { returnDocument: 'after' }
  );

  return result || null;
}
