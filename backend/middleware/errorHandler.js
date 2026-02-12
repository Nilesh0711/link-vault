export function notFoundHandler(req, res, next) {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
}

export function errorHandler(err, req, res, next) {
  console.error('Error:', err);
  
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File size exceeds the maximum limit (10MB)'
      });
    }
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }
  
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }
  
  if (err.name === 'MongoError' || err.name === 'MongoServerError') {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        error: 'Duplicate value violates unique constraint'
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Database error occurred'
    });
  }
  
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    error: err.message || 'Internal server error'
  });
}
