const redis = require('../config/redis');
const { v4: uuidv4 } = require('uuid');

const FEEDBACK_KEY_PREFIX = 'feedback:';
const ALL_FEEDBACK_IDS_KEY = 'all_feedback_ids';
const FEEDBACK_STATUS_SORTED_SET = 'feedback_status_sorted_set'; // For sorting by status

// Status order for sorting: approved (0), flagged (1), pending (2)
const STATUS_SCORES = {
    'approved': 0,
    'flagged': 1,
    'pending': 2,
};

const feedbackService = {
    async addFeedback(content) {
        const id = uuidv4();
        const newFeedback = {
            id,
            content,
            status: 'pending',
        };

        // Store feedback as a Hash
        await redis.hset(`${FEEDBACK_KEY_PREFIX}${id}`, newFeedback);

        // Add ID to the list of all feedback IDs
        await redis.lpush(ALL_FEEDBACK_IDS_KEY, id);

        // Add to sorted set for status-based sorting
        await redis.zadd(FEEDBACK_STATUS_SORTED_SET, STATUS_SCORES[newFeedback.status], id);

        return newFeedback;
    },

    async getFeedbackById(id) {
        const feedback = await redis.hgetall(`${FEEDBACK_KEY_PREFIX}${id}`);
        return Object.keys(feedback).length > 0 ? feedback : null;
    },

    async getAllFeedback() {
        const feedbackIds = await redis.zrange(FEEDBACK_STATUS_SORTED_SET, 0, -1, 'WITHSCORES');
        const feedbackList = [];

        for (let i = 0; i < feedbackIds.length; i += 2) {
            const id = feedbackIds[i];
            const score = parseInt(feedbackIds[i+1]);
            const feedback = await this.getFeedbackById(id);
            if (feedback) {
                // Reconstruct status from score for consistency, though it should already be correct
                const status = Object.keys(STATUS_SCORES).find(key => STATUS_SCORES[key] === score);
                feedback.status = status || feedback.status; // Fallback if score doesn't map directly
                feedbackList.push(feedback);
            }
        }
        return feedbackList;
    },

    async updateFeedbackStatus(id, status) {
        const feedbackKey = `${FEEDBACK_KEY_PREFIX}${id}`;
        const exists = await redis.exists(feedbackKey);
        if (!exists) {
            return null; // Feedback not found
        }

        await redis.hset(feedbackKey, 'status', status);
        await redis.zadd(FEEDBACK_STATUS_SORTED_SET, STATUS_SCORES[status], id);

        return this.getFeedbackById(id);
    },

    async deleteFeedback(id) {
        const feedbackKey = `${FEEDBACK_KEY_PREFIX}${id}`;
        const deletedCount = await redis.del(feedbackKey);

        if (deletedCount > 0) {
            // Remove from the list of all feedback IDs
            await redis.lrem(ALL_FEEDBACK_IDS_KEY, 0, id);
            // Remove from sorted set
            await redis.zrem(FEEDBACK_STATUS_SORTED_SET, id);
            return true;
        }
        return false;
    },
};

module.exports = feedbackService;
