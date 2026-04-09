import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { postsAPI } from '../services/api';
import CommentSection from './CommentSection';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getImageUrl = (image) => {
  if (!image) return image;
  return image.startsWith('/uploads/') ? `${API_BASE_URL}${image}` : image;
};

/**
 * PostCard Component
 * Displays a single post with all social features
 */
const PostCard = ({ post, onDelete, onUpdate }) => {
  const { user, isAdmin } = useAuth();
  const [likes, setLikes] = useState(post.likes?.length || 0);
  const [dislikes, setDislikes] = useState(post.dislikes?.length || 0);
  const [isLiked, setIsLiked] = useState(
    post.likes?.some((id) => id === user?._id || id?._id === user?._id)
  );
  const [isDisliked, setIsDisliked] = useState(
    post.dislikes?.some((id) => id === user?._id || id?._id === user?._id)
  );
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState(post.comments || []);
  const [isEditing, setIsEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption || '');
  const [shareMsg, setShareMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const isOwner = post.userId?._id === user?._id;
  const canEdit = isOwner || isAdmin();

  /**
   * Handle like post
   */
  const handleLike = async () => {
    try {
      const res = await postsAPI.likePost(post._id);
      setLikes(res.data.data.likes);
      setDislikes(res.data.data.dislikes);
      setIsLiked(res.data.data.liked);
      if (res.data.data.liked) setIsDisliked(false);
    } catch (err) {
      console.error('Like error:', err);
    }
  };

  /**
   * Handle dislike post
   */
  const handleDislike = async () => {
    try {
      const res = await postsAPI.dislikePost(post._id);
      setLikes(res.data.data.likes);
      setDislikes(res.data.data.dislikes);
      setIsDisliked(res.data.data.disliked);
      if (res.data.data.disliked) setIsLiked(false);
    } catch (err) {
      console.error('Dislike error:', err);
    }
  };

  /**
   * Handle delete post
   */
  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    try {
      await postsAPI.deletePost(post._id);
      onDelete && onDelete(post._id);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  /**
   * Handle save edit
   */
  const handleSaveEdit = async () => {
    try {
      setLoading(true);
      const res = await postsAPI.updatePost(post._id, editCaption);
      onUpdate && onUpdate(res.data.data);
      setIsEditing(false);
    } catch (err) {
      console.error('Update error:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle share post (copy link to clipboard)
   */
  const handleShare = async () => {
    const url = `${window.location.origin}/post/${post._id}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareMsg('Link copied!');
      setTimeout(() => setShareMsg(''), 2000);
    } catch {
      setShareMsg('Copy failed');
      setTimeout(() => setShareMsg(''), 2000);
    }
  };

  const handleAddComment = (newComment) => {
    setComments((prev) => [...prev, newComment]);
  };

  const handleDeleteComment = (commentId) => {
    setComments((prev) => prev.filter((c) => c._id !== commentId));
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6 max-w-xl w-full mx-auto">
      {/* Post Header */}
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center space-x-3">
          <Link to={`/user/${post.userId?._id}`}>
            <img
              src={post.userId?.profilePic || 'https://via.placeholder.com/40'}
              alt={post.userId?.name}
              className="w-10 h-10 rounded-full object-cover border-2 border-purple-200"
            />
          </Link>
          <div>
            <Link
              to={`/user/${post.userId?._id}`}
              className="font-semibold text-gray-900 hover:text-purple-600 transition-colors"
            >
              {post.userId?.name}
            </Link>
            <p className="text-xs text-gray-400">{formatDate(post.createdAt)}</p>
          </div>
        </div>

        {/* Edit/Delete Actions */}
        {canEdit && (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="text-xs text-blue-500 hover:text-blue-700 font-medium px-2 py-1 rounded hover:bg-blue-50 transition"
              title="Edit caption"
            >
              Edit
            </button>
            <button
              onClick={handleDelete}
              className="text-xs text-red-500 hover:text-red-700 font-medium px-2 py-1 rounded hover:bg-red-50 transition"
              title="Delete post"
            >
              Delete
            </button>
          </div>
        )}
      </div>

      {/* Post Image */}
      <div className="relative">
        <img
          src={getImageUrl(post.image)}
          alt="Post"
          className="w-full object-cover max-h-96"
          style={{ aspectRatio: '1/1', objectFit: 'cover' }}
          onError={(e) => {
            e.target.src = 'https://via.placeholder.com/600x600?text=Image+Not+Found';
          }}
        />
      </div>

      {/* Action Buttons */}
      <div className="px-4 pt-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {/* Like Button */}
            <button
              onClick={handleLike}
              className={`flex items-center space-x-1 transition-all ${
                isLiked ? 'text-red-500' : 'text-gray-500 hover:text-red-500'
              }`}
            >
              <svg
                className={`w-7 h-7 ${isLiked ? 'fill-current' : ''}`}
                fill={isLiked ? 'currentColor' : 'none'}
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={isLiked ? 0 : 2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              <span className="text-sm font-medium">{likes}</span>
            </button>

            {/* Dislike Button */}
            <button
              onClick={handleDislike}
              className={`flex items-center space-x-1 transition-all ${
                isDisliked ? 'text-blue-600' : 'text-gray-500 hover:text-blue-600'
              }`}
            >
              <svg
                className="w-7 h-7"
                fill={isDisliked ? 'currentColor' : 'none'}
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.715.211-1.413.608-2.008L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
              </svg>
              <span className="text-sm font-medium">{dislikes}</span>
            </button>

            {/* Comment Button */}
            <button
              onClick={() => setShowComments(!showComments)}
              className="flex items-center space-x-1 text-gray-500 hover:text-gray-700 transition-all"
            >
              <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <span className="text-sm font-medium">{comments.length}</span>
            </button>
          </div>

          {/* Share Button */}
          <div className="relative">
            <button
              onClick={handleShare}
              className="text-gray-500 hover:text-gray-700 transition-all"
              title="Share post"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
            </button>
            {shareMsg && (
              <span className="absolute -top-8 right-0 bg-gray-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                {shareMsg}
              </span>
            )}
          </div>
        </div>

        {/* Caption */}
        <div className="mt-3">
          {isEditing ? (
            <div className="space-y-2">
              <textarea
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                className="w-full border rounded-lg p-2 text-sm focus:outline-none focus:border-purple-400 resize-none"
                rows={3}
              />
              <div className="flex space-x-2">
                <button
                  onClick={handleSaveEdit}
                  disabled={loading}
                  className="px-3 py-1 bg-purple-500 text-white text-sm rounded-lg hover:bg-purple-600 disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save'}
                </button>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setEditCaption(post.caption || '');
                  }}
                  className="px-3 py-1 bg-gray-200 text-gray-700 text-sm rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            post.caption && (
              <p className="text-sm text-gray-800">
                <span className="font-semibold mr-1">{post.userId?.name}</span>
                {post.caption}
              </p>
            )
          )}
        </div>
      </div>

      {/* Comments Section */}
      {showComments && (
        <CommentSection
          postId={post._id}
          comments={comments}
          onAddComment={handleAddComment}
          onDeleteComment={handleDeleteComment}
        />
      )}

      <div className="h-2"></div>
    </div>
  );
};

export default PostCard;
