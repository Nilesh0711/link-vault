import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB, isDBHealthy } from './config/database.js';
import uploadRoutes from './routes/uploadRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { startCleanupJob } from './services/cleanupService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', async (req, res) => {
  const dbHealthy = await isDBHealthy();
  
  res.json({
    success: true,
    status: 'OK',
    timestamp: new Date().toISOString(),
    database: dbHealthy ? 'Connected' : 'Disconnected'
  });
});

app.use('/api/uploads', uploadRoutes);
app.use('/api/auth', authRoutes);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'LinkVault API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      uploads: '/api/uploads',
      auth: '/api/auth',
    },
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
    startCleanupJob();
    
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`API: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

process.on('SIGINT', async () => {
  console.log('\Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\Shutting down gracefully...');
  process.exit(0);
});

startServer();
