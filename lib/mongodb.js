import { MongoClient } from 'mongodb';

const uri = process.env.MONGO_URI;

if (!uri) {
  throw new Error('Please define the MONGO_URI environment variable');
}

const options = {};

let client;
let clientPromise;

if (process.env.NODE_ENV === 'development') {
  // In development, use a global variable so the MongoClient is not
  // recreated on every hot reload.
  if (!global._mongoClientPromise) {
    client = new MongoClient(uri, options);
    global._mongoClientPromise = client.connect();
  }
  clientPromise = global._mongoClientPromise;
} else {
  client = new MongoClient(uri, options);
  clientPromise = client.connect();
}

export default clientPromise;

export async function getCollection(collectionName = 'documents') {
  const client = await clientPromise;
  const db = client.db('doc-host-app');
  return db.collection(collectionName);
}

export async function ensureIndexes() {
  const client = await clientPromise;
  const db = client.db('doc-host-app');
  await db.collection('views').createIndex({ slug: 1, sessionId: 1 });
  await db.collection('views').createIndex({ slug: 1, startedAt: -1 });
  await db.collection('documents').createIndex({ slug: 1 }, { unique: true });
}
