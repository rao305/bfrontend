const { logger } = require('../utils/logger');

/**
 * Production Performance Monitor
 * Tracks key metrics for the Simple Knowledge Base System
 */
class ProductionMonitor {
  constructor() {
    this.metrics = {
      queries: {
        total: 0,
        successful: 0,
        failed: 0,
        cs252Queries: 0
      },
      performance: {
        totalResponseTime: 0,
        averageResponseTime: 0,
        maxResponseTime: 0
      },
      queryTypes: {},
      errors: [],
      startTime: Date.now()
    };
    
    // Start periodic reporting
    this.startReporting();
  }

  /**
   * Track a query
   */
  trackQuery(queryData) {
    const { query, success, responseTime, queryType, error } = queryData;
    
    // Update basic metrics
    this.metrics.queries.total++;
    if (success) {
      this.metrics.queries.successful++;
    } else {
      this.metrics.queries.failed++;
      if (error) {
        this.metrics.errors.push({
          timestamp: new Date().toISOString(),
          query: query?.substring(0, 50),
          error: error.message || error,
          type: error.type || 'unknown'
        });
        // Keep only last 10 errors
        if (this.metrics.errors.length > 10) {
          this.metrics.errors = this.metrics.errors.slice(-10);
        }
      }
    }
    
    // Track CS 252 queries specifically
    if (query && query.toLowerCase().includes('cs 252')) {
      this.metrics.queries.cs252Queries++;
    }
    
    // Track performance
    if (responseTime !== undefined) {
      this.metrics.performance.totalResponseTime += responseTime;
      this.metrics.performance.averageResponseTime = 
        Math.round(this.metrics.performance.totalResponseTime / this.metrics.queries.total);
      
      if (responseTime > this.metrics.performance.maxResponseTime) {
        this.metrics.performance.maxResponseTime = responseTime;
      }
    }
    
    // Track query types
    if (queryType) {
      this.metrics.queryTypes[queryType] = (this.metrics.queryTypes[queryType] || 0) + 1;
    }
  }

  /**
   * Get current metrics
   */
  getMetrics() {
    const uptime = Date.now() - this.metrics.startTime;
    const successRate = this.metrics.queries.total > 0 
      ? this.metrics.queries.successful / this.metrics.queries.total 
      : 0;

    return {
      timestamp: new Date().toISOString(),
      uptime: Math.round(uptime / 1000), // seconds
      queries: {
        ...this.metrics.queries,
        successRate: Math.round(successRate * 100) / 100,
        errorRate: Math.round((1 - successRate) * 100) / 100
      },
      performance: {
        ...this.metrics.performance,
        averageResponseTime: this.metrics.performance.averageResponseTime
      },
      queryTypes: this.metrics.queryTypes,
      recentErrors: this.metrics.errors.slice(-5),
      status: this.getSystemStatus()
    };
  }

  /**
   * Get system status
   */
  getSystemStatus() {
    const successRate = this.metrics.queries.total > 0 
      ? this.metrics.queries.successful / this.metrics.queries.total 
      : 1;
    
    const avgResponseTime = this.metrics.performance.averageResponseTime;
    
    if (successRate < 0.9 || avgResponseTime > 2000) {
      return 'critical';
    } else if (successRate < 0.95 || avgResponseTime > 1000) {
      return 'warning';
    } else {
      return 'healthy';
    }
  }

  /**
   * Start periodic reporting
   */
  startReporting() {
    // Log summary every 10 minutes
    setInterval(() => {
      if (this.metrics.queries.total > 0) {
        const summary = this.getMetrics();
        logger.info('Production Monitor Summary', {
          totalQueries: summary.queries.total,
          successRate: summary.queries.successRate,
          avgResponseTime: summary.performance.averageResponseTime,
          cs252Queries: summary.queries.cs252Queries,
          status: summary.status
        });
      }
    }, 10 * 60 * 1000); // 10 minutes
  }

  /**
   * Reset metrics
   */
  reset() {
    this.metrics = {
      queries: { total: 0, successful: 0, failed: 0, cs252Queries: 0 },
      performance: { totalResponseTime: 0, averageResponseTime: 0, maxResponseTime: 0 },
      queryTypes: {},
      errors: [],
      startTime: Date.now()
    };
    logger.info('Production monitor metrics reset');
  }
}

module.exports = new ProductionMonitor();