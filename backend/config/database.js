import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/linkvault';
const DB_NAME = process.env.DB_NAME || 'linkvault';

let db = null;
let client = null;

export async function connectDB() {
  if (db) {
    return db;
  }

  try {
    const mongoOptions = {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    };

    if (process.env.MONGODB_FORCE_IPV4 === 'true') {
      mongoOptions.family = 4;
    }

    client = new MongoClient(MONGODB_URI, mongoOptions);
    await client.connect();
    db = client.db(DB_NAME);
    
    console.log('Connected to MongoDB successfully');
    
    await createIndexes();
    
    return db;
  } catch (error) {
    console.error('MongoDB connection error:', error);
    throw error;
  }
}

async function createIndexes() {
  try {
    const uploads = db.collection('uploads');
    const users = db.collection('users');
    
    await uploads.createIndex({ uniqueId: 1 }, { unique: true });
    await uploads.createIndex({ expiresAt: 1 });
    await uploads.createIndex({ createdAt: -1 });
    await uploads.createIndex({ ownerId: 1, createdAt: -1 });

    await users.createIndex({ email: 1 }, { unique: true });
    await users.createIndex({ createdAt: -1 });
    
    console.log('Database indexes created successfully');
  } catch (error) {
    console.error('Error creating indexes:', error);
  }
}

export function getDB() {
  if (!db) {
    throw new Error('Database not connected. Call connectDB() first.');
  }
  return db;
}

export async function closeDB() {
  if (client) {
    await client.close();
    db = null;
    client = null;
    console.log('MongoDB connection closed');
  }
}

export async function isDBHealthy() {
  try {
    if (!client) return false;
    await client.db().admin().ping();
    return true;
  } catch (error) {
    return false;
  }
}
