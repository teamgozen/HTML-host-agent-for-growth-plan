/**
 * One-time seed script to import existing documents from data/documents.json into MongoDB.
 * Run with: node scripts/seed.js
 */

import { MongoClient } from 'mongodb';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const uri = process.env.MONGO_URI || 'mongodb+srv://gozen:ADNReNaglQGXNgl3@gozen-db.trzmqu3.mongodb.net/Gozen-DB';

async function seed() {
    const client = new MongoClient(uri);

    try {
        await client.connect();
        console.log('Connected to MongoDB');

        const db = client.db('doc-host-app');
        const col = db.collection('documents');

        // Read existing documents from JSON
        const dataPath = join(__dirname, '..', 'data', 'documents.json');
        const raw = readFileSync(dataPath, 'utf-8');
        const documents = JSON.parse(raw);

        if (documents.length === 0) {
            console.log('No documents to seed.');
            return;
        }

        // Upsert each document by slug to avoid duplicates
        for (const doc of documents) {
            const result = await col.updateOne(
                { slug: doc.slug },
                { $set: doc },
                { upsert: true }
            );
            const action = result.upsertedCount > 0 ? 'Inserted' : 'Updated';
            console.log(`${action}: ${doc.name} (slug: ${doc.slug})`);
        }

        console.log(`\nSeeding complete. ${documents.length} documents processed.`);
    } catch (err) {
        console.error('Seed error:', err);
        process.exit(1);
    } finally {
        await client.close();
    }
}

seed();
