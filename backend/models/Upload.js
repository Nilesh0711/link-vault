import { getDB } from '../config/database.js';
import { nanoid } from 'nanoid';

const COLLECTION_NAME = 'uploads';

export class Upload {
  static async create(data) {
    const db = getDB();
    const uploads = db.collection(COLLECTION_NAME);
    
    const uniqueId = nanoid(12);
    const now = new Date();
    
    let expiresAt;
    if (data.expiresAt) {
      expiresAt = new Date(data.expiresAt);
    } else {
      const defaultExpiryMinutes = parseInt(process.env.DEFAULT_EXPIRY_MINUTES) || 10;
      expiresAt = new Date(now.getTime() + defaultExpiryMinutes * 60 * 1000);
    }
    
    const uploadDoc = {
      uniqueId,
      type: data.type,
      content: data.content || null,
      fileName: data.fileName || null,
      fileSize: data.fileSize || null,
      mimeType: data.mimeType || null,
      filePath: data.filePath || null,
      password: data.password || null,
      maxViews: data.maxViews || null,
      viewCount: 0,
      oneTimeView: data.oneTimeView || false,
      ownerId: data.ownerId || null,
      accessLevel: data.accessLevel || 'link',
      deleteToken: data.deleteToken || nanoid(24),
      createdAt: now,
      expiresAt,
      isExpired: false,
    };
    
    const result = await uploads.insertOne(uploadDoc);
    
    return {
      ...uploadDoc,
      _id: result.insertedId,
    };
  }
  
  static async findByUniqueId(uniqueId) {
    const db = getDB();
    const uploads = db.collection(COLLECTION_NAME);
    
    const upload = await uploads.findOne({ uniqueId });
    
    if (upload && new Date() > upload.expiresAt) {
      await this.markAsExpired(uniqueId);
      return null;
    }
    
    if (upload && upload.isExpired) {
      return null;
    }
    
    return upload;
  }

  static async findRecordByUniqueId(uniqueId) {
    const db = getDB();
    const uploads = db.collection(COLLECTION_NAME);
    return uploads.findOne({ uniqueId });
  }
  
  static async incrementViewCount(uniqueId) {
    const db = getDB();
    const uploads = db.collection(COLLECTION_NAME);
    
    const result = await uploads.updateOne(
      { uniqueId },
      { $inc: { viewCount: 1 } }
    );
    
    return result.modifiedCount > 0;
  }
  
  static async markAsExpired(uniqueId) {
    const db = getDB();
    const uploads = db.collection(COLLECTION_NAME);
    
    const result = await uploads.updateOne(
      { uniqueId },
      { $set: { isExpired: true } }
    );
    
    return result.modifiedCount > 0;
  }
  
  static async deleteByUniqueId(uniqueId) {
    const db = getDB();
    const uploads = db.collection(COLLECTION_NAME);
    
    const upload = await uploads.findOne({ uniqueId });
    if (upload) {
      await uploads.deleteOne({ uniqueId });
    }
    
    return upload;
  }

  static async findByOwnerId(ownerId, { includeExpired = false } = {}) {
    const db = getDB();
    const uploads = db.collection(COLLECTION_NAME);

    const now = new Date();
    const query = { ownerId };

    if (!includeExpired) {
      query.isExpired = false;
      query.expiresAt = { $gt: now };
    }

    return uploads.find(query).sort({ createdAt: -1 }).toArray();
  }
  
  static async deleteExpired() {
    const db = getDB();
    const uploads = db.collection(COLLECTION_NAME);
    
    const now = new Date();
    
    const expiredUploads = await uploads.find({
      $or: [
        { expiresAt: { $lt: now } },
        { isExpired: true }
      ]
    }).toArray();
    
    if (expiredUploads.length > 0) {
      await uploads.deleteMany({
        $or: [
          { expiresAt: { $lt: now } },
          { isExpired: true }
        ]
      });
    }
    
    return expiredUploads;
  }
  
  static hasReachedViewLimit(upload) {
    if (!upload.maxViews) return false;
    return upload.viewCount >= upload.maxViews;
  }
  
  static validatePassword(upload, password) {
    if (!upload.password) return true;
    return upload.password === password;
  }
}
