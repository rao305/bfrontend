const { logger } = require('../utils/logger');

/**
 * Performance Monitoring Service
 * 
 * Tracks query performance, response times, success rates, and user interactions
 * for continuous optimization of the Simple Knowledge Base System.
 */
class PerformanceMonitor {
  constructor() {
    this.metrics = {
      totalQueries: 0,
      successfulQueries: 0,
      failedQueries: 0,
      responseTimeSum: 0,
      queryTypes: {},
      courseCodeNormalizations: 0,
      knowledgeBaseHits: 0,
      knowledgeBaseMisses: 0,
      intentClassificationStats: {},
      ragFallbackCount: 0
    };

    this.recentQueries = [];
    this.maxRecentQueries = 100;
    
    this.performanceThresholds = {
      maxResponseTime: 1000, // 1 second
      minSuccessRate: 0.95, // 95%
      maxErrorRate: 0.05 // 5%
    };

    // Start periodic reporting
    this.startPeriodicReporting();
  }

  /**
   * Track a query execution
   */
  trackQuery(queryData) {
    const {
      query,
      intent,
      responseTime,
      success,
      source,
      courseCodesFound,
      normalizedCourses,
      fallbackToRag,
      errorType
    } = queryData;

    // Update basic metrics
    this.metrics.totalQueries++;
    this.metrics.responseTimeSum += responseTime;

    if (success) {
      this.metrics.successfulQueries++;
    } else {
      this.metrics.failedQueries++;
    }

    // Track query types
    if (intent) {
      this.metrics.queryTypes[intent] = (this.metrics.queryTypes[intent] || 0) + 1;
    }

    // Track intent classification performance
    if (intent && queryData.intentConfidence !== undefined) {
      if (!this.metrics.intentClassificationStats[intent]) {
        this.metrics.intentClassificationStats[intent] = {
          count: 0,
          totalConfidence: 0,
          avgConfidence: 0
        };
      }
      
      const stats = this.metrics.intentClassificationStats[intent];
      stats.count++;
      stats.totalConfidence += queryData.intentConfidence;
      stats.avgConfidence = stats.totalConfidence / stats.count;
    }

    // Track course code normalization
    if (normalizedCourses && normalizedCourses.length > 0) {
      this.metrics.courseCodeNormalizations++;
    }

    // Track knowledge base effectiveness
    if (courseCodesFound && courseCodesFound.length > 0) {
      this.metrics.knowledgeBaseHits++;
    } else if (normalizedCourses && normalizedCourses.length > 0) {
      this.metrics.knowledgeBaseMisses++;
    }

    // Track RAG fallback usage
    if (fallbackToRag) {
      this.metrics.ragFallbackCount++;
    }

    // Store recent query for analysis
    this.recentQueries.push({
      timestamp: new Date().toISOString(),
      query: query.substring(0, 100), // Truncate for privacy
      intent,
      responseTime,
      success,
      source,
      errorType
    });

    // Keep only recent queries
    if (this.recentQueries.length > this.maxRecentQueries) {
      this.recentQueries = this.recentQueries.slice(-this.maxRecentQueries);
    }

    // Check for performance alerts
    this.checkPerformanceAlerts(queryData);
  }

  /**
   * Get current performance metrics
   */
  getMetrics() {
    const avgResponseTime = this.metrics.totalQueries > 0 
      ? Math.round(this.metrics.responseTimeSum / this.metrics.totalQueries)
      : 0;

    const successRate = this.metrics.totalQueries > 0
      ? this.metrics.successfulQueries / this.metrics.totalQueries
      : 1;

    const errorRate = this.metrics.totalQueries > 0
      ? this.metrics.failedQueries / this.metrics.totalQueries
      : 0;

    return {
      summary: {
        totalQueries: this.metrics.totalQueries,
        successfulQueries: this.metrics.successfulQueries,
        failedQueries: this.metrics.failedQueries,
        successRate: Math.round(successRate * 100) / 100,
        errorRate: Math.round(errorRate * 100) / 100,
        avgResponseTime
      },
      performance: {
        avgResponseTime,
        withinThreshold: avgResponseTime <= this.performanceThresholds.maxResponseTime,
        successRateHealthy: successRate >= this.performanceThresholds.minSuccessRate,
        errorRateHealthy: errorRate <= this.performanceThresholds.maxErrorRate
      },
      systemHealth: {
        knowledgeBaseEffectiveness: this.metrics.knowledgeBaseHits / Math.max(this.metrics.knowledgeBaseHits + this.metrics.knowledgeBaseMisses, 1),
        courseNormalizationUsage: this.metrics.courseCodeNormalizations,
        ragFallbackRate: this.metrics.ragFallbackCount / Math.max(this.metrics.totalQueries, 1)
      },
      queryTypes: this.metrics.queryTypes,
      intentClassification: this.metrics.intentClassificationStats,
      recentQueries: this.recentQueries.slice(-10) // Last 10 queries
    };
  }

  /**
   * Get performance report for specific time period
   */
  getPerformanceReport() {
    const metrics = this.getMetrics();
    
    return {
      timestamp: new Date().toISOString(),
      reportType: 'performance_summary',
      ...metrics,
      recommendations: this.generateRecommendations(metrics),
      alerts: this.getActiveAlerts()
    };
  }

  /**
   * Generate optimization recommendations based on metrics
   */
  generateRecommendations(metrics) {
    const recommendations = [];

    // Performance recommendations
    if (metrics.performance.avgResponseTime > 500) {
      recommendations.push({
        type: 'performance',
        priority: 'medium',
        message: 'Average response time is above 500ms. Consider optimizing query processing.',
        action: 'review_query_optimization'
      });
    }

    // Success rate recommendations
    if (metrics.performance.successRateHealthy === false) {
      recommendations.push({
        type: 'reliability',
        priority: 'high',
        message: 'Success rate below 95%. Investigate error patterns.',
        action: 'review_error_handling'
      });
    }

    // Knowledge base effectiveness
    if (metrics.systemHealth.knowledgeBaseEffectiveness < 0.8) {
      recommendations.push({
        type: 'knowledge_base',
        priority: 'medium',
        message: 'Knowledge base effectiveness below 80%. Consider expanding course data.',
        action: 'expand_knowledge_base'
      });
    }

    // RAG fallback rate
    if (metrics.systemHealth.ragFallbackRate > 0.3) {
      recommendations.push({
        type: 'system_design',
        priority: 'medium',
        message: 'High RAG fallback rate (>30%). Simple knowledge system may need expansion.',
        action: 'expand_simple_knowledge_capabilities'
      });
    }

    // Intent classification accuracy
    Object.entries(metrics.intentClassification).forEach(([intent, stats]) => {
      if (stats.avgConfidence < 0.6) {
        recommendations.push({
          type: 'nlp',
          priority: 'low',
          message: `Low confidence for "${intent}" intent (${Math.round(stats.avgConfidence * 100)}%). Consider improving pattern matching.`,
          action: `improve_${intent}_classification`
        });
      }
    });

    return recommendations;
  }

  /**
   * Check for performance alerts
   */
  checkPerformanceAlerts(queryData) {
    const alerts = [];

    // Response time alert
    if (queryData.responseTime > this.performanceThresholds.maxResponseTime) {
      logger.warn('Performance Alert: Slow query detected', {
        query: queryData.query.substring(0, 50),
        responseTime: queryData.responseTime,
        threshold: this.performanceThresholds.maxResponseTime
      });
    }

    // Error rate spike detection
    const recentErrorRate = this.calculateRecentErrorRate();
    if (recentErrorRate > this.performanceThresholds.maxErrorRate * 2) {
      logger.warn('Performance Alert: Error rate spike detected', {
        recentErrorRate,
        threshold: this.performanceThresholds.maxErrorRate
      });
    }
  }

  /**
   * Calculate recent error rate (last 20 queries)
   */
  calculateRecentErrorRate() {
    const recentCount = Math.min(20, this.recentQueries.length);
    if (recentCount === 0) return 0;

    const recentErrors = this.recentQueries.slice(-recentCount)
      .filter(q => !q.success).length;

    return recentErrors / recentCount;
  }

  /**
   * Get active performance alerts
   */
  getActiveAlerts() {
    const alerts = [];
    const metrics = this.getMetrics();

    if (!metrics.performance.withinThreshold) {
      alerts.push({
        type: 'performance',
        severity: 'warning',
        message: `Average response time (${metrics.performance.avgResponseTime}ms) exceeds threshold`
      });
    }

    if (!metrics.performance.successRateHealthy) {
      alerts.push({
        type: 'reliability',
        severity: 'critical',
        message: `Success rate (${metrics.summary.successRate * 100}%) below threshold`
      });
    }

    if (!metrics.performance.errorRateHealthy) {
      alerts.push({
        type: 'errors',
        severity: 'warning', 
        message: `Error rate (${metrics.summary.errorRate * 100}%) above threshold`
      });
    }

    return alerts;
  }

  /**
   * Start periodic performance reporting
   */
  startPeriodicReporting() {
    // Log performance summary every 5 minutes
    setInterval(() => {
      if (this.metrics.totalQueries > 0) {
        const report = this.getPerformanceReport();
        logger.info('Performance Report', {
          totalQueries: report.summary.totalQueries,
          successRate: report.summary.successRate,
          avgResponseTime: report.summary.avgResponseTime,
          alertCount: report.alerts.length,
          recommendationCount: report.recommendations.length
        });
      }
    }, 5 * 60 * 1000); // 5 minutes
  }

  /**
   * Reset metrics (for testing or periodic resets)
   */
  resetMetrics() {
    this.metrics = {
      totalQueries: 0,
      successfulQueries: 0,
      failedQueries: 0,
      responseTimeSum: 0,
      queryTypes: {},
      courseCodeNormalizations: 0,
      knowledgeBaseHits: 0,
      knowledgeBaseMisses: 0,
      intentClassificationStats: {},
      ragFallbackCount: 0
    };
    this.recentQueries = [];
    
    logger.info('Performance metrics reset');
  }
}

// Export singleton instance
module.exports = new PerformanceMonitor();