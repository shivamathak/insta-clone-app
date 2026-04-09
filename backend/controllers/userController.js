const User = require('../models/User');
const Post = require('../models/Post');

/**
 * @desc    Get all users
 * @route   GET /api/users
 * @access  Private (Admin only)
 */
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user by ID
 * @route   GET /api/users/:id
 * @access  Private
 */
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current user profile with their posts
 * @route   GET /api/users/profile
 * @access  Private
 */
const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Get user's posts
    const posts = await Post.find({ userId: req.user._id })
      .populate('userId', 'name profilePic')
      .populate('comments.userId', 'name profilePic')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        user,
        posts,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user profile by ID with their posts
 * @route   GET /api/users/:id/profile
 * @access  Private
 */
const getUserProfileById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Get user's posts
    const posts = await Post.find({ userId: req.params.id })
      .populate('userId', 'name profilePic')
      .populate('comments.userId', 'name profilePic')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        user,
        posts,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user profile
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name, profilePic } = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (profilePic) updateData.profilePic = profilePic;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  getUserProfile,
  getUserProfileById,
  updateProfile,
};
