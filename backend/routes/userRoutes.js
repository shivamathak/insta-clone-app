const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  getUserProfile,
  getUserProfileById,
  updateProfile,
} = require('../controllers/userController');
const auth = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');
const checkDB = require('../middleware/checkDB');

/**
 * User Routes
 * Base path: /api/users
 */

// All routes require authentication
router.use(auth);

// Get current user profile
router.get('/profile', checkDB, getUserProfile);

// Update current user profile
router.put('/profile', checkDB, updateProfile);

// Get all users (admin only)
router.get('/', roleCheck('admin'), checkDB, getAllUsers);

// Get user profile by ID
router.get('/:id/profile', checkDB, getUserProfileById);

// Get user by ID
router.get('/:id', checkDB, getUserById);

module.exports = router;
