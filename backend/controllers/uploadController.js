import fs from 'fs/promises';
import { Upload } from '../models/Upload.js';

function normalizeBoolean(value) {
  return value === true || value === 'true';
}

function normalizeMaxViews(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : null;
}

function normalizeAccessLevel(value) {
  return value === 'owner' ? 'owner' : 'link';
}

function isOwner(upload, user) {
  return Boolean(user && upload.ownerId && upload.ownerId === user.userId);
}

function enforceOwnerAccess(upload, user, res) {
  if (upload.accessLevel !== 'owner') {
    return true;
  }

  if (!user) {
    res.status(403).json({
      success: false,
      error: 'Authentication required to access this content',
      requiresAuth: true,
    });
    return false;
  }

  if (!isOwner(upload, user)) {
    res.status(403).json({
      success: false,
      error: 'You do not have permission to access this content',
    });
    return false;
  }

  return true;
}

function getDeleteTokenFromRequest(req) {
  if (typeof req.query.deleteToken === 'string' && req.query.deleteToken.trim() !== '') {
    return req.query.deleteToken.trim();
  }

  if (req.body && typeof req.body.deleteToken === 'string' && req.body.deleteToken.trim() !== '') {
    return req.body.deleteToken.trim();
  }

  return null;
}

export async function createTextUpload(req, res, next) {
  try {
    const { content, expiresAt, password, maxViews, oneTimeView, accessLevel } = req.body;
    const ownerId = req.user?.userId || null;
    const resolvedAccessLevel = normalizeAccessLevel(accessLevel);

    if (resolvedAccessLevel === 'owner' && !ownerId) {
      return res.status(401).json({
        success: false,
        error: 'You must be logged in to create owner-only links',
      });
    }

    const uploadData = {
      type: 'text',
      content,
      expiresAt: expiresAt || null,
      password: password || null,
      maxViews: normalizeMaxViews(maxViews),
      oneTimeView: normalizeBoolean(oneTimeView),
      ownerId,
      accessLevel: resolvedAccessLevel,
    };

    const upload = await Upload.create(uploadData);

    return res.status(201).json({
      success: true,
      data: {
        uniqueId: upload.uniqueId,
        type: upload.type,
        expiresAt: upload.expiresAt,
        hasPassword: Boolean(upload.password),
        maxViews: upload.maxViews,
        oneTimeView: upload.oneTimeView,
        accessLevel: upload.accessLevel,
        isOwnedByCurrentUser: isOwner(upload, req.user),
        deleteToken: upload.deleteToken,
      },
    });
  } catch (error) {
    console.error('Text upload error:', error);
    next(error);
  }
}

export async function createFileUpload(req, res, next) {
  try {
    const { expiresAt, password, maxViews, oneTimeView, accessLevel } = req.body;
    const file = req.file;
    const ownerId = req.user?.userId || null;
    const resolvedAccessLevel = normalizeAccessLevel(accessLevel);

    if (!file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded',
      });
    }

    if (resolvedAccessLevel === 'owner' && !ownerId) {
      return res.status(401).json({
        success: false,
        error: 'You must be logged in to create owner-only links',
      });
    }

    const uploadData = {
      type: 'file',
      fileName: file.originalname,
      fileSize: file.size,
      mimeType: file.mimetype,
      filePath: file.path,
      expiresAt: expiresAt || null,
      password: password || null,
      maxViews: normalizeMaxViews(maxViews),
      oneTimeView: normalizeBoolean(oneTimeView),
      ownerId,
      accessLevel: resolvedAccessLevel,
    };

    const upload = await Upload.create(uploadData);

    return res.status(201).json({
      success: true,
      data: {
        uniqueId: upload.uniqueId,
        type: upload.type,
        fileName: upload.fileName,
        fileSize: upload.fileSize,
        expiresAt: upload.expiresAt,
        hasPassword: Boolean(upload.password),
        maxViews: upload.maxViews,
        oneTimeView: upload.oneTimeView,
        accessLevel: upload.accessLevel,
        isOwnedByCurrentUser: isOwner(upload, req.user),
        deleteToken: upload.deleteToken,
      },
    });
  } catch (error) {
    console.error('File upload error:', error);
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (unlinkError) {
        console.error('Error deleting file:', unlinkError);
      }
    }
    next(error);
  }
}

export async function getUpload(req, res, next) {
  try {
    const { id } = req.params;
    const { password } = req.query;

    const upload = await Upload.findByUniqueId(id);

    if (!upload) {
      return res.status(404).json({
        success: false,
        error: 'Content not found or has expired',
      });
    }

    if (!enforceOwnerAccess(upload, req.user, res)) {
      return null;
    }

    if (upload.password && !Upload.validatePassword(upload, password)) {
      return res.status(403).json({
        success: false,
        error: 'Invalid password',
        requiresPassword: true,
      });
    }

    if (Upload.hasReachedViewLimit(upload)) {
      await Upload.markAsExpired(id);
      return res.status(403).json({
        success: false,
        error: 'View limit reached',
      });
    }

    await Upload.incrementViewCount(id);

    if (upload.oneTimeView) {
      await Upload.markAsExpired(id);
    }

    const responseData = {
      uniqueId: upload.uniqueId,
      type: upload.type,
      createdAt: upload.createdAt,
      expiresAt: upload.expiresAt,
      accessLevel: upload.accessLevel,
      isOwnedByCurrentUser: isOwner(upload, req.user),
    };

    if (upload.type === 'text') {
      responseData.content = upload.content;
    } else {
      responseData.fileName = upload.fileName;
      responseData.fileSize = upload.fileSize;
      responseData.mimeType = upload.mimeType;
    }

    return res.json({
      success: true,
      data: responseData,
    });
  } catch (error) {
    console.error('Get upload error:', error);
    next(error);
  }
}

export async function downloadFile(req, res, next) {
  try {
    const { id } = req.params;
    const { password } = req.query;

    const upload = await Upload.findByUniqueId(id);

    if (!upload) {
      return res.status(404).json({
        success: false,
        error: 'File not found or has expired',
      });
    }

    if (upload.type !== 'file') {
      return res.status(400).json({
        success: false,
        error: 'This is not a file upload',
      });
    }

    if (!enforceOwnerAccess(upload, req.user, res)) {
      return null;
    }

    if (upload.password && !Upload.validatePassword(upload, password)) {
      return res.status(403).json({
        success: false,
        error: 'Invalid password',
        requiresPassword: true,
      });
    }

    if (Upload.hasReachedViewLimit(upload)) {
      await Upload.markAsExpired(id);
      return res.status(403).json({
        success: false,
        error: 'Download limit reached',
      });
    }

    try {
      await fs.access(upload.filePath);
    } catch (err) {
      return res.status(404).json({
        success: false,
        error: 'File not found on server',
      });
    }

    await Upload.incrementViewCount(id);

    if (upload.oneTimeView) {
      await Upload.markAsExpired(id);
    }

    return res.download(upload.filePath, upload.fileName);
  } catch (error) {
    console.error('Download file error:', error);
    next(error);
  }
}

export async function deleteUpload(req, res, next) {
  try {
    const { id } = req.params;
    const deleteToken = getDeleteTokenFromRequest(req);
    const upload = await Upload.findRecordByUniqueId(id);

    if (!upload) {
      return res.status(404).json({
        success: false,
        error: 'Upload not found',
      });
    }

    const userIsOwner = isOwner(upload, req.user);
    const hasValidDeleteToken = Boolean(
      deleteToken && upload.deleteToken && deleteToken === upload.deleteToken
    );
    const isLegacyUploadWithoutDeleteControls = !upload.ownerId && !upload.deleteToken;

    if (!userIsOwner && !hasValidDeleteToken && !isLegacyUploadWithoutDeleteControls) {
      return res.status(403).json({
        success: false,
        error: 'You are not allowed to delete this upload',
      });
    }

    await Upload.deleteByUniqueId(id);

    if (upload.type === 'file' && upload.filePath) {
      try {
        await fs.unlink(upload.filePath);
      } catch (err) {
        console.error('Error deleting file:', err);
      }
    }

    return res.json({
      success: true,
      message: 'Upload deleted successfully',
    });
  } catch (error) {
    console.error('Delete upload error:', error);
    next(error);
  }
}

export async function checkPassword(req, res, next) {
  try {
    const { id } = req.params;

    const upload = await Upload.findByUniqueId(id);

    if (!upload) {
      return res.status(404).json({
        success: false,
        error: 'Content not found or has expired',
      });
    }

    if (!enforceOwnerAccess(upload, req.user, res)) {
      return null;
    }

    return res.json({
      success: true,
      data: {
        requiresPassword: Boolean(upload.password),
        type: upload.type,
        fileName: upload.type === 'file' ? upload.fileName : null,
        accessLevel: upload.accessLevel,
        isOwnedByCurrentUser: isOwner(upload, req.user),
      },
    });
  } catch (error) {
    console.error('Check password error:', error);
    next(error);
  }
}

export async function listMyUploads(req, res, next) {
  try {
    const uploads = await Upload.findByOwnerId(req.user.userId);

    return res.json({
      success: true,
      data: {
        uploads: uploads.map((upload) => ({
          uniqueId: upload.uniqueId,
          type: upload.type,
          fileName: upload.fileName,
          fileSize: upload.fileSize,
          createdAt: upload.createdAt,
          expiresAt: upload.expiresAt,
          accessLevel: upload.accessLevel,
          maxViews: upload.maxViews,
          viewCount: upload.viewCount,
          oneTimeView: upload.oneTimeView,
          hasPassword: Boolean(upload.password),
        })),
      },
    });
  } catch (error) {
    console.error('List my uploads error:', error);
    next(error);
  }
}
