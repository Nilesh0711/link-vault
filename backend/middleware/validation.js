const ACCESS_LEVELS = ['link', 'owner'];

function normalizeBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    if (value === 'true') return true;
    if (value === 'false') return false;
  }
  return null;
}

function validateUploadOptions(req, errors) {
  const { expiresAt, password, maxViews, oneTimeView, accessLevel } = req.body;

  if (expiresAt) {
    const parsedDate = new Date(expiresAt);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.push('Expiry date must be a valid date-time value');
    } else if (parsedDate <= new Date()) {
      errors.push('Expiry date must be in the future');
    }
  }

  if (password !== undefined && password !== null && password !== '') {
    if (typeof password !== 'string') {
      errors.push('Password must be a string');
    } else if (password.length < 4 || password.length > 128) {
      errors.push('Password must be between 4 and 128 characters');
    }
  }

  if (maxViews !== undefined && maxViews !== null && maxViews !== '') {
    const parsedViews = Number(maxViews);
    if (!Number.isInteger(parsedViews) || parsedViews < 1 || parsedViews > 100000) {
      errors.push('Maximum views must be an integer between 1 and 100000');
    }
  }

  if (oneTimeView !== undefined && oneTimeView !== null && oneTimeView !== '') {
    const normalized = normalizeBoolean(oneTimeView);
    if (normalized === null) {
      errors.push('oneTimeView must be true or false');
    }
  }

  if (accessLevel !== undefined && accessLevel !== null && accessLevel !== '') {
    if (!ACCESS_LEVELS.includes(accessLevel)) {
      errors.push(`accessLevel must be one of: ${ACCESS_LEVELS.join(', ')}`);
    }
  }
}

export function validateTextUpload(req, res, next) {
  const { content } = req.body;
  const errors = [];

  if (!content || content.trim() === '') {
    errors.push('Content is required for text uploads');
  }

  if (content && content.length > 1024 * 1024) {
    errors.push('Text content exceeds maximum length (1MB)');
  }

  validateUploadOptions(req, errors);

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      errors,
    });
  }

  return next();
}

export function validateFileUpload(req, res, next) {
  const errors = [];

  if (!req.file) {
    errors.push('File is required for file uploads');
  }

  validateUploadOptions(req, errors);

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      errors,
    });
  }

  return next();
}

export function validateUniqueId(req, res, next) {
  const { id } = req.params;

  if (!id || id.trim() === '') {
    return res.status(400).json({
      success: false,
      error: 'Invalid or missing ID',
    });
  }

  if (!/^[a-zA-Z0-9_-]{12}$/.test(id)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid ID format',
    });
  }

  return next();
}

export function validateRegistration(req, res, next) {
  const { name, email, password } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
    errors.push('Name must be between 2 and 60 characters');
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || typeof email !== 'string' || !emailRegex.test(email.trim())) {
    errors.push('A valid email is required');
  }

  if (!password || typeof password !== 'string' || password.length < 8 || password.length > 128) {
    errors.push('Password must be between 8 and 128 characters');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      errors,
    });
  }

  return next();
}

export function validateLogin(req, res, next) {
  const { email, password } = req.body;
  const errors = [];

  if (!email || typeof email !== 'string' || email.trim() === '') {
    errors.push('Email is required');
  }

  if (!password || typeof password !== 'string' || password.trim() === '') {
    errors.push('Password is required');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      errors,
    });
  }

  return next();
}
