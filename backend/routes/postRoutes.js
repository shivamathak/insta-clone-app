const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const {
  createPost,
  getAllPosts,
  getPostById,
  updatePost,
  deletePost,
  likePost,
  dislikePost,
  addComment,
  deleteComment,
} = require('../controllers/postController');
const auth = require('../middleware/auth');
const checkDB = require('../middleware/checkDB');

/**
 * Configure Multer for local file storage
 * Used when Cloudinary is not configured
 */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'post-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept only image files
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

/**
 * Post Routes
 * Base path: /api/posts
 */

// All routes require authentication
router.use(auth);

// Routes
router.route('/')
  .get(checkDB, getAllPosts)           // Get all posts
  .post(auth, upload.single('image'), checkDB, createPost);  // Create post with image upload

router.route('/:id')
  .get(checkDB, getPostById)           // Get single post
  .put(auth, checkDB, updatePost)            // Update post
  .delete(auth, checkDB, deletePost);        // Delete post

// Social interaction routes
router.post('/:id/like', auth, checkDB, likePost);
router.post('/:id/dislike', auth, checkDB, dislikePost);
router.post('/:id/comment', auth, checkDB, addComment);
router.delete('/:id/comment/:commentId', auth, checkDB, deleteComment);

module.exports = router;
