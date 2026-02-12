import cron from 'node-cron';
import { Upload } from '../models/Upload.js';
import fs from 'fs/promises';

async function cleanupExpiredUploads() {
  try {
    console.log('Starting cleanup of expired uploads...');
    
    const expiredUploads = await Upload.deleteExpired();
    
    if (expiredUploads.length === 0) {
      console.log('No expired uploads to clean up');
      return;
    }
    
    let filesDeleted = 0;
    for (const upload of expiredUploads) {
      if (upload.type === 'file' && upload.filePath) {
        try {
          await fs.unlink(upload.filePath);
          filesDeleted++;
        } catch (err) {
          console.error(`Error deleting file ${upload.filePath}:`, err.message);
        }
      }
    }
    
    console.log(`Cleanup completed: ${expiredUploads.length} uploads deleted, ${filesDeleted} files removed`);
  } catch (error) {
    console.error('Error during cleanup:', error);
  }
}

export function startCleanupJob() {
  cron.schedule('*/5 * * * *', cleanupExpiredUploads);
  
  console.log('Cleanup cron job started (runs every 5 minutes)');
  
  cleanupExpiredUploads();
}

export { cleanupExpiredUploads };
