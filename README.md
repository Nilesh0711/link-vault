# LinkVault

## Setup Instructions

### Requirements
- node.js version 16
- mongoDB
- terminal

### Step 1: Set Up the Backend

```bash
cd backend
npm install
```

Open the `.env` file in a text editor and update these settings:

```
PORT=5000
NODE_ENV=development

MONGODB_URI=mongodb+srv://nileshgupta:nilesh123@linkvault.9hiu5ut.mongodb.net/?appName=LINKVAULT
MONGODB_FORCE_IPV4=true
DB_NAME=linkvault

MAX_FILE_SIZE=10485760
UPLOAD_DIR=uploads

FRONTEND_URL=http://localhost:5173

DEFAULT_EXPIRY_MINUTES=10
```

Start the backend server:

```bash
npm start
```

### Step 2: Set Up the Frontend

open new terminal

```bash
cd frontend
npm install
npm run dev

```

The frontend will start on http://localhost:5173

### Step 3: start the app

Open web browser and go to: http://localhost:5173

You can now upload text or files and share them using the generated links.

## API Overview

The backend provides several endpoints for managing uploads. All endpoints start with `/api`.

### Health Check

Check if the server is running:

```
GET /api/health
```

Returns server status and database connection info.

### Upload Text

```
POST /api/uploads/text
Content-Type: application/json
```

Send a JSON body with:
- `content` (required) - the text to upload
- `expiresAt` (optional) - when the link should expire
- `password` (optional) - password to protect the content
- `maxViews` (optional) - maximum number of times it can be viewed
- `oneTimeView` (optional) - true/false for self-destruct after first view

Example:
```json
{
  "content": "Hello world",
  "password": "secret123",
  "maxViews": 5
}
```

Returns a unique ID you can use to access the content.

### Upload File

```
POST /api/uploads/file
Content-Type: multipart/form-data
```

Send form data with:
- `file` (required) - the file to upload
- `expiresAt`, `password`, `maxViews`, `oneTimeView` (optional, same as text upload)

Returns the unique ID and file info.

### Get Upload

```
GET /api/uploads/:id
```

Add `?password=yourpassword` if the upload is password protected.

Returns the content for text uploads or file metadata for file uploads.

### Download File

```
GET /api/uploads/:id/download
```

Downloads the file. Add `?password=yourpassword` if needed.

### Check Password Requirement

```
GET /api/uploads/:id/check
```

Check if an upload requires a password before accessing.

### Delete Upload

```
DELETE /api/uploads/:id
```

Deletes the upload immediately, even if it hasn't expired yet.

### Authentication Endpoints

The app also includes user authentication:

```
POST /api/auth/register  # Create a new account
POST /api/auth/login     # Log in
GET /api/auth/me         # Get current user info
```


## Design Decisions

### Why MongoDB?

We chose MongoDB over a traditional SQL database because:
- It's flexible - we can store different types of uploads without rigid schemas
- It works naturally with JavaScript - both use JSON-like objects
- It's simple to set up for this type of project
- The document model fits well with how we think about uploads

### Unique ID Generation

We use nanoid instead of UUIDs because:
- The IDs are shorter (12 characters instead of 36)
- They're safe to use in URLs
- They're still very secure (over 2^71 possible combinations)
- Smaller IDs mean less storage space and faster lookups

### File Storage

Files are stored locally on the server instead of using cloud storage like AWS S3 because:
- It's simpler to set up and understand
- No external accounts or API keys needed
- Good enough for development and demonstration
- Easy to migrate to cloud storage later if needed

### Security Approach

**Link-based access**: Instead of listing all uploads publicly, you can only access content if you have the unique link. With 12-character IDs, the chance of guessing a valid link is extremely low (about 1 in 3.2 quintillion).

**Automatic expiration**: By default, links expire after 10 minutes. This keeps the database clean and limits how long sensitive content is available.

**Password protection**: Users can optionally add a password for extra security. Note that passwords are currently stored as plain text, which is fine for a demo but would need to be hashed in production.

**View limits**: You can set a maximum number of views, after which the link stops working. This is useful when sharing with a specific group.

### User Experience Choices

**Simple by default**: Advanced options like password protection are hidden until you need them. This keeps the interface clean for quick uploads.

**Immediate feedback**: Toast notifications appear for every action so you know what's happening. Loading states show when the app is working.

**Mobile-friendly**: The design works on phones, tablets, and desktops using responsive Tailwind classes.

## Assumptions

1. **One upload at a time** - You can upload either text or one file per submission. Multiple files need multiple uploads.

2. **No user accounts required** - The link itself acts as authentication. Anyone with the link can access the content (unless it's password protected).

3. **10MB file size limit** - This prevents the server from being overwhelmed by huge files. It's configurable in the environment settings.

4. **10-minute default expiry** - If you don't specify an expiration time, uploads automatically expire in 10 minutes. This encourages temporary sharing and keeps storage clean.

5. **Modern browser needed** - The app uses modern JavaScript features and the Clipboard API for copying links.

### Limitations

1. **Local storage only** - Files are saved to the server's filesystem. There's no integration with cloud storage services, so you're limited by available disk space.

2. **No rate limiting** - Someone could spam the upload endpoint. A production version should limit how many uploads can happen from one IP address.

3. **Any file type accepted** - The app doesn't check file types or scan for viruses. You might want to restrict certain file types or add virus scanning in production.

4. **View counter accuracy** - If many people access a link at the exact same time, the view count might be slightly off. This is acceptable for the current scale but could be improved with distributed locking.

5. **No storage monitoring** - The app doesn't check how much disk space is left. If the disk fills up, uploads will fail.

6. **No usage analytics** - There's no dashboard showing how many uploads happened, which file types are popular, etc.
