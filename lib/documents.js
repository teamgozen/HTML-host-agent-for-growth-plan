import { randomUUID } from 'crypto';
import { getCollection } from './mongodb';

export async function getAllDocuments() {
  const col = await getCollection();
  return col.find({}).project({ html: 0 }).toArray();
}

export async function getDocumentBySlug(slug) {
  const col = await getCollection();
  return col.findOne({ slug });
}

export async function getDocumentById(id) {
  const col = await getCollection();
  return col.findOne({ id });
}

export async function createDocument({ name, html, slug, email, linkedinUrl }) {
  const col = await getCollection();
  const now = new Date().toISOString();

  const existing = await col.findOne({ slug });

  if (existing) {
    const updates = { name, html, updatedAt: now };
    if (email !== undefined) updates.email = email || '';
    if (linkedinUrl !== undefined) updates.linkedinUrl = linkedinUrl || '';
    await col.updateOne({ slug }, { $set: updates });
    return { ...existing, ...updates };
  }

  const doc = {
    id: randomUUID(),
    name,
    slug,
    html,
    email: email || '',
    linkedinUrl: linkedinUrl || '',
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

export async function updateDocument(id, { name, html, slug, assignedTo, email, linkedinUrl }) {
  const col = await getCollection();
  const updateFields = { updatedAt: new Date().toISOString() };

  if (name !== undefined) updateFields.name = name;
  if (html !== undefined) updateFields.html = html;
  if (slug !== undefined) updateFields.slug = slug;
  if (assignedTo !== undefined) updateFields.assignedTo = assignedTo;
  if (email !== undefined) updateFields.email = email;
  if (linkedinUrl !== undefined) updateFields.linkedinUrl = linkedinUrl;

  const result = await col.findOneAndUpdate(
    { id },
    { $set: updateFields },
    { returnDocument: 'after' }
  );

  return result || null;
}
