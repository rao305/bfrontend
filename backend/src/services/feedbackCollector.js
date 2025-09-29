const { logger } = require('../utils/logger');
const performanceMonitor = require('./performanceMonitor');

/**
 * Feedback Collection System
 * 
 * Collects user feedback on query responses to improve system performance
 * and identify areas for optimization.
 */
class FeedbackCollector {
  constructor() {
    this.feedback = [];
    this.maxFeedbackEntries = 1000;
    
    // Feedback categories
    this.categories = {
      accuracy: 'Response accuracy and correctness',
      relevance: 'Response relevance to query',
      completeness: 'Response completeness',
      clarity: 'Response clarity and understandability',
      speed: 'Response speed and performance'
    };
    
    // Rating scale: 1-5 (1 = Poor, 5 = Excellent)
    this.ratingScale = {
      1: 'Poor',
      2: 'Below Average', 
      3: 'Average',
      4: 'Good',
      5: 'Excellent'
    };
  }

  /**
   * Collect user feedback for a query response
   */
  collectFeedback(feedbackData) {
    const {
      queryId,
      query,
      response,
      rating,
      category,
      comments,
      helpful,
      suggestions,
      userContext
    } = feedbackData;

    const feedback = {
      id: this.generateFeedbackId(),
      timestamp: new Date().toISOString(),
      queryId: queryId || null,
      query: query ? query.substring(0, 200) : null, // Truncate for privacy
      response: response ? {
        type: response.type,
        source: response.source,
        length: response.content ? response.content.length : 0
      } : null,
      rating: this.validateRating(rating),
      category: this.validateCategory(category),
      helpful: Boolean(helpful),
      comments: comments ? String(comments).substring(0, 1000) : null, // Limit comment length
      suggestions: suggestions ? String(suggestions).substring(0, 1000) : null,
      userContext: userContext ? {
        userAgent: userContext.userAgent?.substring(0, 200),
        sessionId: userContext.sessionId,
        previousQueries: userContext.previousQueries || 0
      } : null
    };

    // Store feedback
    this.feedback.push(feedback);

    // Keep only recent feedback
    if (this.feedback.length > this.maxFeedbackEntries) {
      this.feedback = this.feedback.slice(-this.maxFeedbackEntries);
    }

    // Log feedback for analysis
    logger.info('User feedback collected', {
      feedbackId: feedback.id,
      rating: feedback.rating,
      category: feedback.category,
      helpful: feedback.helpful,
      hasComments: !!feedback.comments,
      hasSuggestions: !!feedback.suggestions
    });

    return feedback;
  }

  /**
   * Get feedback analytics
   */
  getAnalytics() {
    if (this.feedback.length === 0) {
      return {
        totalFeedback: 0,
        averageRating: 0,
        categoryBreakdown: {},
        helpfulnessRate: 0,
        commonIssues: [],
        suggestions: [],
        recentTrends: {}
      };
    }

    const totalFeedback = this.feedback.length;
    const validRatings = this.feedback.filter(f => f.rating !== null);
    const averageRating = validRatings.length > 0 
      ? validRatings.reduce((sum, f) => sum + f.rating, 0) / validRatings.length
      : 0;

    // Category breakdown
    const categoryBreakdown = {};
    this.feedback.forEach(f => {
      if (f.category) {
        if (!categoryBreakdown[f.category]) {
          categoryBreakdown[f.category] = { count: 0, totalRating: 0, averageRating: 0 };
        }
        categoryBreakdown[f.category].count++;
        if (f.rating) {
          categoryBreakdown[f.category].totalRating += f.rating;
          categoryBreakdown[f.category].averageRating = 
            categoryBreakdown[f.category].totalRating / categoryBreakdown[f.category].count;
        }
      }
    });

    // Helpfulness rate
    const helpfulFeedback = this.feedback.filter(f => f.helpful === true).length;
    const helpfulnessRate = totalFeedback > 0 ? helpfulFeedback / totalFeedback : 0;

    // Common issues (low ratings with comments)
    const commonIssues = this.feedback
      .filter(f => f.rating && f.rating <= 2 && f.comments)
      .slice(-20) // Recent issues only
      .map(f => ({
        rating: f.rating,
        category: f.category,
        comment: f.comments,
        timestamp: f.timestamp
      }));

    // Suggestions
    const suggestions = this.feedback
      .filter(f => f.suggestions)
      .slice(-20) // Recent suggestions only
      .map(f => ({
        suggestion: f.suggestions,
        rating: f.rating,
        timestamp: f.timestamp
      }));

    // Recent trends (last 24 hours)
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentFeedback = this.feedback.filter(f => new Date(f.timestamp) > yesterday);
    const recentTrends = {
      count: recentFeedback.length,
      averageRating: recentFeedback.length > 0 
        ? recentFeedback.filter(f => f.rating).reduce((sum, f) => sum + f.rating, 0) / recentFeedback.filter(f => f.rating).length
        : 0,
      helpfulnessRate: recentFeedback.length > 0 
        ? recentFeedback.filter(f => f.helpful).length / recentFeedback.length 
        : 0
    };

    return {
      totalFeedback,
      averageRating: Math.round(averageRating * 100) / 100,
      categoryBreakdown,
      helpfulnessRate: Math.round(helpfulnessRate * 100) / 100,
      commonIssues,
      suggestions,
      recentTrends
    };
  }

  /**
   * Get feedback recommendations for improvement
   */
  getRecommendations() {
    const analytics = this.getAnalytics();
    const recommendations = [];

    // Overall rating recommendations
    if (analytics.averageRating < 3.5) {
      recommendations.push({
        type: 'quality',
        priority: 'high',
        message: `Average rating is ${analytics.averageRating}/5. Focus on improving response quality.`,
        action: 'review_low_rated_responses'
      });
    }

    // Helpfulness recommendations
    if (analytics.helpfulnessRate < 0.7) {
      recommendations.push({
        type: 'relevance',
        priority: 'medium',
        message: `Only ${Math.round(analytics.helpfulnessRate * 100)}% of responses marked as helpful. Review response relevance.`,
        action: 'improve_response_relevance'
      });
    }

    // Category-specific recommendations
    Object.entries(analytics.categoryBreakdown).forEach(([category, stats]) => {
      if (stats.averageRating < 3) {
        recommendations.push({
          type: 'category_specific',
          priority: 'medium',
          message: `${category} category has low rating (${stats.averageRating.toFixed(1)}/5). Needs attention.`,
          action: `improve_${category}_responses`
        });
      }
    });

    // Volume recommendations
    if (analytics.totalFeedback < 10) {
      recommendations.push({
        type: 'data_collection',
        priority: 'low',
        message: 'Low feedback volume. Consider encouraging more user feedback.',
        action: 'increase_feedback_collection'
      });
    }

    // Recent trend recommendations
    if (analytics.recentTrends.count > 0 && analytics.recentTrends.averageRating < analytics.averageRating - 0.5) {
      recommendations.push({
        type: 'trending',
        priority: 'high',
        message: 'Recent feedback shows declining satisfaction. Immediate attention needed.',
        action: 'investigate_recent_issues'
      });
    }

    return recommendations;
  }

  /**
   * Validate rating (1-5 scale)
   */
  validateRating(rating) {
    const parsed = parseInt(rating);
    if (isNaN(parsed) || parsed < 1 || parsed > 5) {
      return null;
    }
    return parsed;
  }

  /**
   * Validate category
   */
  validateCategory(category) {
    if (!category || !this.categories[category]) {
      return null;
    }
    return category;
  }

  /**
   * Generate unique feedback ID
   */
  generateFeedbackId() {
    return `fb_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get recent feedback (last N entries)
   */
  getRecentFeedback(limit = 20) {
    return this.feedback
      .slice(-limit)
      .reverse() // Most recent first
      .map(f => ({
        id: f.id,
        timestamp: f.timestamp,
        rating: f.rating,
        category: f.category,
        helpful: f.helpful,
        hasComments: !!f.comments,
        hasSuggestions: !!f.suggestions
      }));
  }

  /**
   * Export feedback data for analysis
   */
  exportFeedback() {
    return {
      exportTime: new Date().toISOString(),
      totalEntries: this.feedback.length,
      feedback: this.feedback.map(f => ({
        ...f,
        // Remove potentially sensitive data
        query: f.query ? 'REDACTED' : null
      }))
    };
  }

  /**
   * Clear all feedback (admin function)
   */
  clearFeedback() {
    const count = this.feedback.length;
    this.feedback = [];
    
    logger.info('Feedback data cleared', { previousCount: count });
    return count;
  }
}

// Export singleton instance
module.exports = new FeedbackCollector();