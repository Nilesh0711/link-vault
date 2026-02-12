import { ObjectId } from 'mongodb';
import { getDB } from '../config/database.js';

const COLLECTION_NAME = 'users';

export class User {
  static normalizeEmail(email) {
    return email.trim().toLowerCase();
  }

  static sanitizeUser(userDoc) {
    return {
      id: userDoc._id.toString(),
      name: userDoc.name,
      email: userDoc.email,
      createdAt: userDoc.createdAt,
      lastLoginAt: userDoc.lastLoginAt || null,
    };
  }

  static async create({ name, email, passwordHash, passwordSalt }) {
    const db = getDB();
    const users = db.collection(COLLECTION_NAME);

    const now = new Date();
    const userDoc = {
      name: name.trim(),
      email: this.normalizeEmail(email),
      passwordHash,
      passwordSalt,
      createdAt: now,
      lastLoginAt: null,
    };

    const result = await users.insertOne(userDoc);

    return {
      ...userDoc,
      _id: result.insertedId,
    };
  }

  static async findByEmail(email) {
    const db = getDB();
    const users = db.collection(COLLECTION_NAME);
    return users.findOne({ email: this.normalizeEmail(email) });
  }

  static async findById(id) {
    const db = getDB();
    const users = db.collection(COLLECTION_NAME);

    if (!ObjectId.isValid(id)) {
      return null;
    }

    return users.findOne({ _id: new ObjectId(id) });
  }

  static async updateLastLogin(userId) {
    const db = getDB();
    const users = db.collection(COLLECTION_NAME);

    if (!ObjectId.isValid(userId)) {
      return false;
    }

    const result = await users.updateOne(
      { _id: new ObjectId(userId) },
      { $set: { lastLoginAt: new Date() } }
    );

    return result.modifiedCount > 0;
  }
}
