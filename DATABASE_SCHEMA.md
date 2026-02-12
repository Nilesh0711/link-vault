# Database Schema Documentation

This document describes the MongoDB collections and their structure used in LinkVault.

## Overview

LinkVault uses MongoDB with two main collections:
- `uploads` - Stores metadata about uploaded text and files
- `users` - Stores user account information

## Collections

### 1. uploads Collection

This collection stores information about every text snippet or file that users upload.

#### Schema Structure

```javascript
{
  uniqueId: String,           
  _id: ObjectId,              
  type: String,               
  content: String | null,     
  fileName: String | null,    
  fileSize: Number | null,    
  mimeType: String | null,    
  filePath: String | null,    
  password: String | null,    
  maxViews: Number | null,    
  viewCount: Number,          
  oneTimeView: Boolean,       
  ownerId: ObjectId | null,   
  accessLevel: String,        
  deleteToken: String,        
  createdAt: Date,            
  expiresAt: Date,            
  isExpired: Boolean          
}
```

#### Field Details

**uniqueId**
- Generated using nanoid(12)
- URL-safe characters only
- Used in shareable links
- Indexed for fast lookups
- Unique across all uploads

**type**
- Either "text" or "file"
- Determines which fields are populated

**content**
- Only present when type="text"
- Stores the actual text content
- Can be up to several megabytes

**fileName, fileSize, mimeType, filePath**
- Only present when type="file"
- fileName: Original name like "document.pdf"
- fileSize: Size in bytes
- mimeType: Detected from file extension
- filePath: Relative path in uploads directory

**password**
- Optional field
- Currently stored as plain text (NOT hashed)
- Should be hashed in production using bcrypt
- null if no password protection

**maxViews**
- Optional view limit
- null means unlimited views
- Upload expires when viewCount >= maxViews

**viewCount**
- Incremented each time upload is accessed
- Starts at 0
- Used with maxViews to enforce limits

**oneTimeView**
- Boolean flag
- true: Upload deletes after first access
- false: Normal behavior with expiration

**ownerId**
- Links upload to a user account
- null for anonymous uploads
- References users._id

**accessLevel**
- "link": Accessible via unique link (default)
- "private": Only accessible by owner (future feature)

**deleteToken**
- 24-character secure token
- Used to manually delete uploads
- Generated with nanoid(24)

**expiresAt**
- Timestamp when upload should expire
- Default: 10 minutes from creation
- Can be customized by user
- Indexed for cleanup queries

**isExpired**
- Manual expiry flag
- Set to true when upload is marked as expired
- Used along with expiresAt in queries
