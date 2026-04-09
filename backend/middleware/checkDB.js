const mongoose = require('mongoose');

/**
 * Middleware to check database connection
 * Returns 503 if database is not connected
 */
const checkDatabaseConnection = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Database not connected. Please ensure MongoDB is running.',
    });
  }
  next();
};

module.exports = checkDatabaseConnection;