const mongoose = require('mongoose');
const Post = require('../models/Post');
const User = require('../models/User');
const { uploadToCloudinary, isCloudinaryConfigured } = require('../utils/cloudinary');
const fs = require('fs');

/**
 * @desc    Create a new post
 * @route   POST /api/posts
 * @access  Private
 */
const createPost = async (req, res, next) => {
  try {
    const { caption } = req.body;
    
    // Get image URL from uploaded file
    let imageUrl;
    if (req.file) {
      // Check if Cloudinary is configured
      if (isCloudinaryConfigured()) {
        try {
          // Upload to Cloudinary
          imageUrl = await uploadToCloudinary(req.file.path);
          // Delete local file after upload
          fs.unlinkSync(req.file.path);
        } catch (cloudinaryError) {
          console.error('Cloudinary upload failed, using local storage:', cloudinaryError);
          imageUrl = `/uploads/${req.file.filename}`;
        }
      } else {
        // Use local storage
        imageUrl = `/uploads/${req.file.filename}`;
      }
    }

    if (!imageUrl) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image',
      });
    }

    const post = await Post.create({
      userId: req.user._id,
      image: imageUrl,
      caption: caption || '',
      likes: [],
      dislikes: [],
      comments: [],
    });

    // Populate user info before sending response
    const populatedPost = await Post.findById(post._id).populate(
      'userId',
      'name profilePic'
    );

    res.status(201).json({
      success: true,
      message: 'Post created successfully',
      data: populatedPost,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all posts
 * @route   GET /api/posts
 * @access  Private
 */
const getAllPosts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const posts = await Post.find()
      .populate('userId', 'name profilePic')
      .populate('comments.userId', 'name profilePic')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Post.countDocuments();

    res.status(200).json({
      success: true,
      count: posts.length,
      total,
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      data: posts,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single post by ID
 * @route   GET /api/posts/:id
 * @access  Private
 */
const getPostById = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('userId', 'name profilePic')
      .populate('comments.userId', 'name profilePic');

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }

    res.status(200).json({
      success: true,
      data: post,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update post caption
 * @route   PUT /api/posts/:id
 * @access  Private (Owner or Admin)
 */
const updatePost = async (req, res, next) => {
  try {
    const { caption } = req.body;

    let post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }

    // Check if user is authorized to update (owner or admin)
    if (
      post.userId.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this post',
      });
    }

    post = await Post.findByIdAndUpdate(
      req.params.id,
      { caption },
      { new: true, runValidators: true }
    )
      .populate('userId', 'name profilePic')
      .populate('comments.userId', 'name profilePic');

    res.status(200).json({
      success: true,
      message: 'Post updated successfully',
      data: post,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete post
 * @route   DELETE /api/posts/:id
 * @access  Private (Owner or Admin)
 */
const deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }

    // Check if user is authorized to delete (owner or admin)
    if (
      post.userId.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this post',
      });
    }

    await post.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Post deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Like or unlike a post
 * @route   POST /api/posts/:id/like
 * @access  Private
 */
const likePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }

    const userId = req.user._id;

    // Check if already liked
    const alreadyLiked = post.likes.includes(userId);

    if (alreadyLiked) {
      // Unlike: Remove user from likes array
      post.likes = post.likes.filter(
        (id) => id.toString() !== userId.toString()
      );
    } else {
      // Like: Add user to likes array
      post.likes.push(userId);
      
      // Remove from dislikes if present
      post.dislikes = post.dislikes.filter(
        (id) => id.toString() !== userId.toString()
      );
    }

    await post.save();

    res.status(200).json({
      success: true,
      message: alreadyLiked ? 'Post unliked' : 'Post liked',
      data: {
        likes: post.likes.length,
        dislikes: post.dislikes.length,
        liked: !alreadyLiked,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Dislike or undislike a post
 * @route   POST /api/posts/:id/dislike
 * @access  Private
 */
const dislikePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }

    const userId = req.user._id;

    // Check if already disliked
    const alreadyDisliked = post.dislikes.includes(userId);

    if (alreadyDisliked) {
      // Undislike: Remove user from dislikes array
      post.dislikes = post.dislikes.filter(
        (id) => id.toString() !== userId.toString()
      );
    } else {
      // Dislike: Add user to dislikes array
      post.dislikes.push(userId);
      
      // Remove from likes if present
      post.likes = post.likes.filter(
        (id) => id.toString() !== userId.toString()
      );
    }

    await post.save();

    res.status(200).json({
      success: true,
      message: alreadyDisliked ? 'Post undisliked' : 'Post disliked',
      data: {
        likes: post.likes.length,
        dislikes: post.dislikes.length,
        disliked: !alreadyDisliked,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add comment to post
 * @route   POST /api/posts/:id/comment
 * @access  Private
 */
const addComment = async (req, res, next) => {
  try {
    const { text } = req.body;

    if (!text || text.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Please provide comment text',
      });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }

    const newComment = {
      userId: req.user._id,
      text: text.trim(),
    };

    post.comments.push(newComment);
    await post.save();

    // Populate and return the updated post
    const updatedPost = await Post.findById(req.params.id)
      .populate('userId', 'name profilePic')
      .populate('comments.userId', 'name profilePic');

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: updatedPost,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete comment from post
 * @route   DELETE /api/posts/:id/comment/:commentId
 * @access  Private (Comment owner or Admin)
 */
const deleteComment = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }

    // Find the comment
    const comment = post.comments.id(req.params.commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found',
      });
    }

    // Check if user is authorized (comment owner or admin)
    if (
      comment.userId.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this comment',
      });
    }

    // Remove comment using pull
    post.comments.pull(req.params.commentId);
    await post.save();

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPost,
  getAllPosts,
  getPostById,
  updatePost,
  deletePost,
  likePost,
  dislikePost,
  addComment,
  deleteComment,
};
