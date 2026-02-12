import express from 'express';
import upload from '../config/multer.js';
import {
  createTextUpload,
  createFileUpload,
  getUpload,
  downloadFile,
  deleteUpload,
  checkPassword,
  listMyUploads
} from '../controllers/uploadController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import {
  validateTextUpload,
  validateFileUpload,
  validateUniqueId
} from '../middleware/validation.js';

const router = express.Router();

router.get('/my', requireAuth, listMyUploads);

router.post('/text', optionalAuth, validateTextUpload, createTextUpload);
router.post('/file', optionalAuth, upload.single('file'), validateFileUpload, createFileUpload);
router.get('/:id', optionalAuth, validateUniqueId, getUpload);
router.get('/:id/download', optionalAuth, validateUniqueId, downloadFile);
router.get('/:id/check', optionalAuth, validateUniqueId, checkPassword);
router.delete('/:id', optionalAuth, validateUniqueId, deleteUpload);

export default router;
