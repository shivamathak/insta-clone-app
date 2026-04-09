import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { postsAPI } from '../services/api';

/**
 * CommentSection Component
 * Displays and manages comments for a post
 */
const CommentSection = ({ postId, comments, onAddComment, onDeleteComment }) => {
  const { user, isAdmin } = useAuth();
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);

  /**
   * Handle submit new comment
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      setLoading(true);
      const res = await postsAPI.addComment(postId, newComment.trim());
      
      // Get the new comment from the response
      const updatedPost = res.data.data;
      const addedComment = updatedPost.comments[updatedPost.comments.length - 1];
      
      onAddComment && onAddComment(addedComment);
      setNewComment('');
    } catch (err) {
      console.error('Add comment error:', err);
      alert('Failed to add comment');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle delete comment
   */
  const handleDelete = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;

    try {
      await postsAPI.deleteComment(postId, commentId);
      onDeleteComment && onDeleteComment(commentId);
    } catch (err) {
      console.error('Delete comment error:', err);
      alert('Failed to delete comment');
    }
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
    <div className="px-4 py-3 border-t border-gray-100">
      {/* Comment List */}
      <div className="space-y-3 max-h-60 overflow-y-auto mb-4">
        {comments.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">
            No comments yet. Be the first to comment!
          </p>
        ) : (
          comments.map((comment) => {
            const commentUserId = comment.userId?._id || comment.userId;
            const isOwner = commentUserId === user?._id;
            const canDelete = isOwner || isAdmin();

            return (
              <div key={comment._id} className="flex space-x-2 group">
                <img
                  src={comment.userId?.profilePic || 'https://via.placeholder.com/24'}
                  alt={comment.userId?.name}
                  className="w-6 h-6 rounded-full object-cover flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <span className="font-semibold text-sm text-gray-900 mr-2">
                        {comment.userId?.name || 'Unknown User'}
                      </span>
                      <span className="text-sm text-gray-700 break-words">
                        {comment.text}
                      </span>
                    </div>
                    {canDelete && (
                      <button
                        onClick={() => handleDelete(comment._id)}
                        className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-all ml-2"
                        title="Delete comment"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {formatDate(comment.createdAt)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Comment Form */}
      <form onSubmit={handleSubmit} className="flex items-center space-x-2">
        <img
          src={user?.profilePic || 'https://via.placeholder.com/24'}
          alt={user?.name}
          className="w-8 h-8 rounded-full object-cover"
        />
        <div className="flex-1 relative">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment..."
            className="w-full bg-gray-100 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 pr-12"
            maxLength={500}
          />
          <button
            type="submit"
            disabled={loading || !newComment.trim()}
            className="absolute right-1 top-1/2 -translate-y-1/2 text-purple-500 font-semibold text-sm px-3 py-1 disabled:opacity-50 hover:text-purple-600 transition-colors"
          >
            {loading ? '...' : 'Post'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CommentSection;
