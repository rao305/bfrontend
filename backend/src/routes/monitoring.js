const express = require('express');
const performanceMonitor = require('../services/performanceMonitor');
const feedbackCollector = require('../services/feedbackCollector');
const optimizationFramework = require('../services/optimizationFramework');
const { logger } = require('../utils/logger');

const router = express.Router();

/**
 * GET /api/monitoring/performance
 * Get current performance metrics
 */
router.get('/performance', (req, res) => {
  try {
    const metrics = performanceMonitor.getMetrics();
    
    res.json({
      success: true,
      data: metrics,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error fetching performance metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch performance metrics',
      message: error.message
    });
  }
});

/**
 * GET /api/monitoring/report
 * Get comprehensive performance report with recommendations
 */
router.get('/report', (req, res) => {
  try {
    const report = performanceMonitor.getPerformanceReport();
    
    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    logger.error('Error generating performance report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate performance report',
      message: error.message
    });
  }
});

/**
 * GET /api/monitoring/health
 * Get system health status
 */
router.get('/health', (req, res) => {
  try {
    const metrics = performanceMonitor.getMetrics();
    const alerts = performanceMonitor.getActiveAlerts();
    
    const healthStatus = {
      status: alerts.length === 0 ? 'healthy' : 'warning',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      performance: {
        avgResponseTime: metrics.performance.avgResponseTime,
        successRate: metrics.summary.successRate,
        errorRate: metrics.summary.errorRate
      },
      alerts: alerts,
      totalQueries: metrics.summary.totalQueries
    };
    
    res.json({
      success: true,
      data: healthStatus
    });
  } catch (error) {
    logger.error('Error checking system health:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check system health',
      message: error.message
    });
  }
});

/**
 * POST /api/monitoring/reset
 * Reset performance metrics (admin only)
 */
router.post('/reset', (req, res) => {
  try {
    // In production, add admin authentication here
    performanceMonitor.resetMetrics();
    
    logger.info('Performance metrics reset by request');
    
    res.json({
      success: true,
      message: 'Performance metrics reset successfully'
    });
  } catch (error) {
    logger.error('Error resetting performance metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reset performance metrics',
      message: error.message
    });
  }
});

/**
 * GET /api/monitoring/alerts
 * Get current performance alerts
 */
router.get('/alerts', (req, res) => {
  try {
    const alerts = performanceMonitor.getActiveAlerts();
    
    res.json({
      success: true,
      data: {
        alerts,
        count: alerts.length,
        severity: alerts.reduce((max, alert) => {
          const severityLevels = { info: 1, warning: 2, critical: 3 };
          const alertLevel = severityLevels[alert.severity] || 1;
          const maxLevel = severityLevels[max] || 0;
          return alertLevel > maxLevel ? alert.severity : max;
        }, 'info')
      }
    });
  } catch (error) {
    logger.error('Error fetching alerts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch alerts',
      message: error.message
    });
  }
});

/**
 * POST /api/monitoring/feedback
 * Submit user feedback for a query response
 */
router.post('/feedback', (req, res) => {
  try {
    const {
      queryId,
      query,
      response,
      rating,
      category,
      comments,
      helpful,
      suggestions
    } = req.body;

    // Validate required fields
    if (!rating && !helpful && !comments && !suggestions) {
      return res.status(400).json({
        success: false,
        error: 'At least one feedback field (rating, helpful, comments, or suggestions) is required'
      });
    }

    const userContext = {
      userAgent: req.headers['user-agent'],
      sessionId: req.headers['x-session-id'] || 'anonymous',
      previousQueries: parseInt(req.headers['x-query-count']) || 0
    };

    const feedback = feedbackCollector.collectFeedback({
      queryId,
      query,
      response,
      rating,
      category,
      comments,
      helpful,
      suggestions,
      userContext
    });

    res.json({
      success: true,
      data: {
        feedbackId: feedback.id,
        message: 'Feedback collected successfully'
      }
    });
  } catch (error) {
    logger.error('Error collecting feedback:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to collect feedback',
      message: error.message
    });
  }
});

/**
 * GET /api/monitoring/feedback/analytics
 * Get feedback analytics and insights
 */
router.get('/feedback/analytics', (req, res) => {
  try {
    const analytics = feedbackCollector.getAnalytics();
    const recommendations = feedbackCollector.getRecommendations();
    
    res.json({
      success: true,
      data: {
        analytics,
        recommendations,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Error fetching feedback analytics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch feedback analytics',
      message: error.message
    });
  }
});

/**
 * GET /api/monitoring/feedback/recent
 * Get recent feedback entries
 */
router.get('/feedback/recent', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const recentFeedback = feedbackCollector.getRecentFeedback(limit);
    
    res.json({
      success: true,
      data: {
        feedback: recentFeedback,
        total: recentFeedback.length
      }
    });
  } catch (error) {
    logger.error('Error fetching recent feedback:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch recent feedback',
      message: error.message
    });
  }
});

/**
 * GET /api/monitoring/optimization/analyze
 * Run comprehensive system optimization analysis
 */
router.get('/optimization/analyze', (req, res) => {
  try {
    const analysis = optimizationFramework.analyzeSystem();
    
    res.json({
      success: true,
      data: analysis
    });
  } catch (error) {
    logger.error('Error running optimization analysis:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to run optimization analysis',
      message: error.message
    });
  }
});

/**
 * GET /api/monitoring/optimization/history
 * Get optimization analysis history
 */
router.get('/optimization/history', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const history = optimizationFramework.getOptimizationHistory(limit);
    
    res.json({
      success: true,
      data: {
        history,
        total: history.length
      }
    });
  } catch (error) {
    logger.error('Error fetching optimization history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch optimization history',
      message: error.message
    });
  }
});

module.exports = router;