import axios from 'axios';

// Base URL for API requests
const API_URL = 'http://localhost:5000/api';

/**
 * Create axios instance with default config
 */
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Request interceptor to add auth token
 */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Response interceptor to handle errors
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle 401 Unauthorized errors
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ==================== AUTH API ====================

export const authAPI = {
  /**
   * Register a new user
   */
  signup: (userData) => api.post('/auth/signup', userData),

  /**
   * Login user
   */
  login: (credentials) => api.post('/auth/login', credentials),

  /**
   * Get current user
   */
  getMe: () => api.get('/auth/me'),
};

// ==================== POSTS API ====================

export const postsAPI = {
  /**
   * Get all posts with pagination
   */
  getAllPosts: (page = 1, limit = 10) =>
    api.get(`/posts?page=${page}&limit=${limit}`),

  /**
   * Get single post by ID
   */
  getPostById: (id) => api.get(`/posts/${id}`),

  /**
   * Create new post with image
   */
  createPost: (formData) =>
    api.post('/posts', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),

  /**
   * Update post caption
   */
  updatePost: (id, caption) => api.put(`/posts/${id}`, { caption }),

  /**
   * Delete post
   */
  deletePost: (id) => api.delete(`/posts/${id}`),

  /**
   * Like/unlike post
   */
  likePost: (id) => api.post(`/posts/${id}/like`),

  /**
   * Dislike/undislike post
   */
  dislikePost: (id) => api.post(`/posts/${id}/dislike`),

  /**
   * Add comment to post
   */
  addComment: (id, text) => api.post(`/posts/${id}/comment`, { text }),

  /**
   * Delete comment from post
   */
  deleteComment: (postId, commentId) =>
    api.delete(`/posts/${postId}/comment/${commentId}`),
};

// ==================== USERS API ====================

export const usersAPI = {
  /**
   * Get all users (admin only)
   */
  getAllUsers: () => api.get('/users'),

  /**
   * Get user by ID
   */
  getUserById: (id) => api.get(`/users/${id}`),

  /**
   * Get current user profile with posts
   */
  getUserProfile: () => api.get('/users/profile'),

  /**
   * Get user profile by ID with posts
   */
  getUserProfileById: (id) => api.get(`/users/${id}/profile`),

  /**
   * Update user profile
   */
  updateProfile: (data) => api.put('/users/profile', data),
};

export default api;
