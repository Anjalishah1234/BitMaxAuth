const errorHandler = (err, req, res, next) => {
  console.error('Error:', err.message);

  if (err.code === 11000) {
    return res.status(409).json({ message: 'Email or phone already exists' });
  }

  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  res.status(statusCode).json({
    message: err.message || 'Internal Server Error',
  });
};

module.exports = errorHandler;
