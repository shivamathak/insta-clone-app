const express = require('express');
const router = express.Router();
const { signup, login, getMe } = require('../controllers/authController');
const auth = require('../middleware/auth');
const checkDB = require('../middleware/checkDB');

/**
 * Auth Routes
 * Base path: /api/auth
 */

// Public routes
router.post('/signup', checkDB, signup);
router.post('/login', checkDB, login);

// Protected routes
router.get('/me', auth, getMe);

module.exports = router;
