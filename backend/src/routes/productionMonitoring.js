const express = require('express');
const productionMonitor = require('../services/productionMonitor');
const intelligentOptimizer = require('../services/intelligentOptimizer');
const { logger } = require('../utils/logger');

const router = express.Router();

/**
 * GET /api/production/metrics
 * Get current production metrics
 */
router.get('/metrics', (req, res) => {
  try {
    const metrics = productionMonitor.getMetrics();
    
    res.json({
      success: true,
      data: metrics
    });
  } catch (error) {
    logger.error('Error fetching production metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch metrics',
      message: error.message
    });
  }
});

/**
 * GET /api/production/health
 * Get system health status
 */
router.get('/health', (req, res) => {
  try {
    const metrics = productionMonitor.getMetrics();
    
    res.json({
      success: true,
      data: {
        status: metrics.status,
        uptime: metrics.uptime,
        queries: {
          total: metrics.queries.total,
          successRate: metrics.queries.successRate,
          cs252Working: metrics.queries.cs252Queries > 0
        },
        performance: {
          averageResponseTime: metrics.performance.averageResponseTime,
          maxResponseTime: metrics.performance.maxResponseTime
        },
        timestamp: metrics.timestamp
      }
    });
  } catch (error) {
    logger.error('Error checking system health:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check health',
      message: error.message
    });
  }
});

/**
 * POST /api/production/feedback
 * Submit user feedback
 */
router.post('/feedback', (req, res) => {
  try {
    const { query, rating, helpful, comments } = req.body;
    
    // Simple feedback logging for Phase 2
    logger.info('User Feedback Received', {
      query: query?.substring(0, 50),
      rating,
      helpful,
      hasComments: !!comments,
      timestamp: new Date().toISOString()
    });
    
    res.json({
      success: true,
      data: {
        message: 'Feedback received successfully',
        feedbackId: `fb_${Date.now()}`
      }
    });
  } catch (error) {
    logger.error('Error processing feedback:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process feedback',
      message: error.message
    });
  }
});

/**
 * POST /api/production/reset
 * Reset production metrics (admin only)
 */
router.post('/reset', (req, res) => {
  try {
    productionMonitor.reset();
    
    res.json({
      success: true,
      data: {
        message: 'Production metrics reset successfully'
      }
    });
  } catch (error) {
    logger.error('Error resetting metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reset metrics',
      message: error.message
    });
  }
});

/**
 * GET /api/production/optimization/analyze
 * Run intelligent optimization analysis
 */
router.get('/optimization/analyze', (req, res) => {
  try {
    const analysis = intelligentOptimizer.analyzePerformance();
    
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
 * GET /api/production/optimization/summary
 * Get system optimization summary
 */
router.get('/optimization/summary', (req, res) => {
  try {
    const summary = intelligentOptimizer.getSystemSummary();
    
    res.json({
      success: true,
      data: summary
    });
  } catch (error) {
    logger.error('Error getting optimization summary:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get optimization summary',
      message: error.message
    });
  }
});

/**
 * GET /api/production/optimization/history
 * Get optimization history
 */
router.get('/optimization/history', (req, res) => {
  try {
    const hours = parseInt(req.query.hours) || 24;
    const history = intelligentOptimizer.getOptimizationHistory(hours);
    
    res.json({
      success: true,
      data: {
        history,
        period: `${hours} hours`
      }
    });
  } catch (error) {
    logger.error('Error getting optimization history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get optimization history',
      message: error.message
    });
  }
});

module.exports = router;