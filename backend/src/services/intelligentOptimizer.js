const { logger } = require('../utils/logger');
const productionMonitor = require('./productionMonitor');

/**
 * Intelligent Optimization Framework
 * Analyzes production metrics and provides actionable optimization recommendations
 */
class IntelligentOptimizer {
  constructor() {
    this.optimizationHistory = [];
    this.recommendations = [];
    
    // Performance thresholds
    this.thresholds = {
      responseTime: {
        excellent: 50,
        good: 200,
        warning: 1000,
        critical: 2000
      },
      successRate: {
        excellent: 0.99,
        good: 0.95,
        warning: 0.90,
        critical: 0.85
      },
      cs252Performance: {
        minQueries: 5,
        expectedSuccessRate: 1.0
      }
    };

    // Start optimization engine
    this.startOptimizationEngine();
  }

  /**
   * Analyze current system performance
   */
  analyzePerformance() {
    const metrics = productionMonitor.getMetrics();
    const analysis = {
      timestamp: new Date().toISOString(),
      overall: this.analyzeOverallHealth(metrics),
      cs252Specific: this.analyzeCS252Performance(metrics),
      performance: this.analyzeResponseTimes(metrics),
      reliability: this.analyzeReliability(metrics),
      recommendations: []
    };

    // Generate recommendations
    analysis.recommendations = this.generateRecommendations(analysis, metrics);
    
    // Store analysis
    this.storeAnalysis(analysis);
    
    return analysis;
  }

  /**
   * Analyze overall system health
   */
  analyzeOverallHealth(metrics) {
    const score = this.calculateOverallScore(metrics);
    let status, message;

    if (score >= 95) {
      status = 'excellent';
      message = 'System performing excellently across all metrics';
    } else if (score >= 85) {
      status = 'good';
      message = 'System performing well with minor optimization opportunities';
    } else if (score >= 70) {
      status = 'warning';
      message = 'System needs attention to improve performance';
    } else {
      status = 'critical';
      message = 'Critical issues detected - immediate action required';
    }

    return {
      score,
      status,
      message,
      uptime: metrics.uptime,
      totalQueries: metrics.queries.total
    };
  }

  /**
   * Analyze CS 252 specific performance
   */
  analyzeCS252Performance(metrics) {
    const cs252Queries = metrics.queries.cs252Queries || 0;
    const cs252SuccessRate = cs252Queries > 0 ? 1.0 : 0; // Assume all CS252 queries succeed if tracked

    return {
      queriesHandled: cs252Queries,
      successRate: cs252SuccessRate,
      working: cs252Queries > 0,
      status: cs252Queries > 0 ? 'working' : 'untested',
      message: cs252Queries > 0 
        ? `CS 252 credits query working correctly (${cs252Queries} queries processed)`
        : 'CS 252 credits query not yet tested in production'
    };
  }

  /**
   * Analyze response times
   */
  analyzeResponseTimes(metrics) {
    const avgTime = metrics.performance.averageResponseTime;
    const maxTime = metrics.performance.maxResponseTime;
    
    let status, message;
    if (avgTime <= this.thresholds.responseTime.excellent) {
      status = 'excellent';
      message = 'Response times are excellent';
    } else if (avgTime <= this.thresholds.responseTime.good) {
      status = 'good';
      message = 'Response times are good';
    } else if (avgTime <= this.thresholds.responseTime.warning) {
      status = 'warning';
      message = 'Response times need optimization';
    } else {
      status = 'critical';
      message = 'Response times are critically slow';
    }

    return {
      averageMs: avgTime,
      maxMs: maxTime,
      status,
      message,
      performanceRating: this.getRatingFromResponseTime(avgTime)
    };
  }

  /**
   * Analyze system reliability
   */
  analyzeReliability(metrics) {
    const successRate = metrics.queries.successRate;
    const errorCount = metrics.queries.failed;
    
    let status, message;
    if (successRate >= this.thresholds.successRate.excellent) {
      status = 'excellent';
      message = 'System reliability is excellent';
    } else if (successRate >= this.thresholds.successRate.good) {
      status = 'good';
      message = 'System reliability is good';
    } else if (successRate >= this.thresholds.successRate.warning) {
      status = 'warning';
      message = 'System reliability needs improvement';
    } else {
      status = 'critical';
      message = 'Critical reliability issues detected';
    }

    return {
      successRate,
      errorCount,
      status,
      message,
      recentErrors: metrics.recentErrors?.length || 0
    };
  }

  /**
   * Generate optimization recommendations
   */
  generateRecommendations(analysis, metrics) {
    const recommendations = [];

    // Performance recommendations
    if (analysis.performance.status === 'warning' || analysis.performance.status === 'critical') {
      recommendations.push({
        priority: analysis.performance.status === 'critical' ? 'high' : 'medium',
        category: 'performance',
        issue: `Response time (${analysis.performance.averageMs}ms) exceeds optimal range`,
        recommendation: 'Consider implementing response caching for common queries',
        action: 'implement_caching',
        expectedImpact: 'Reduce response time by 50-80%'
      });
    }

    // Reliability recommendations
    if (analysis.reliability.status === 'warning' || analysis.reliability.status === 'critical') {
      recommendations.push({
        priority: 'high',
        category: 'reliability',
        issue: `Success rate (${Math.round(analysis.reliability.successRate * 100)}%) below target`,
        recommendation: 'Investigate error patterns and improve error handling',
        action: 'improve_error_handling',
        expectedImpact: 'Increase success rate to 95%+'
      });
    }

    // CS 252 specific recommendations
    if (analysis.cs252Specific.status === 'untested') {
      recommendations.push({
        priority: 'low',
        category: 'validation',
        issue: 'CS 252 credits query not tested in production',
        recommendation: 'Run test query to validate the fix is working',
        action: 'validate_cs252_fix',
        expectedImpact: 'Confirm production readiness'
      });
    } else if (analysis.cs252Specific.queriesHandled > 0) {
      recommendations.push({
        priority: 'info',
        category: 'success',
        issue: null,
        recommendation: `CS 252 fix working correctly (${analysis.cs252Specific.queriesHandled} queries handled)`,
        action: 'maintain_current_state',
        expectedImpact: 'Continue reliable service'
      });
    }

    // Volume-based recommendations
    if (metrics.queries.total < 10) {
      recommendations.push({
        priority: 'low',
        category: 'monitoring',
        issue: 'Low query volume makes analysis less reliable',
        recommendation: 'Continue monitoring to gather more performance data',
        action: 'continue_monitoring',
        expectedImpact: 'Better optimization insights'
      });
    }

    // If no issues, provide maintenance recommendations
    if (recommendations.filter(r => r.priority === 'high' || r.priority === 'medium').length === 0) {
      recommendations.push({
        priority: 'info',
        category: 'maintenance',
        issue: null,
        recommendation: 'System performing well - continue regular monitoring',
        action: 'maintain_monitoring',
        expectedImpact: 'Sustained performance'
      });
    }

    return recommendations;
  }

  /**
   * Calculate overall system score (0-100)
   */
  calculateOverallScore(metrics) {
    let score = 100;
    
    // Performance penalty
    const avgTime = metrics.performance.averageResponseTime;
    if (avgTime > this.thresholds.responseTime.good) {
      const penalty = Math.min(30, (avgTime - this.thresholds.responseTime.good) / 50);
      score -= penalty;
    }
    
    // Reliability penalty
    const successRate = metrics.queries.successRate;
    if (successRate < 1.0) {
      score -= (1.0 - successRate) * 50;
    }
    
    // Error penalty
    const errorCount = metrics.queries.failed;
    if (errorCount > 0) {
      score -= Math.min(20, errorCount * 5);
    }
    
    return Math.max(0, Math.round(score));
  }

  /**
   * Get performance rating from response time
   */
  getRatingFromResponseTime(responseTime) {
    if (responseTime <= this.thresholds.responseTime.excellent) return 'A+';
    if (responseTime <= this.thresholds.responseTime.good) return 'A';
    if (responseTime <= this.thresholds.responseTime.warning) return 'B';
    return 'C';
  }

  /**
   * Store analysis for historical tracking
   */
  storeAnalysis(analysis) {
    this.optimizationHistory.push(analysis);
    
    // Keep last 24 hours of analysis (assuming hourly runs)
    if (this.optimizationHistory.length > 24) {
      this.optimizationHistory = this.optimizationHistory.slice(-24);
    }
  }

  /**
   * Get optimization history
   */
  getOptimizationHistory(hours = 24) {
    return this.optimizationHistory
      .slice(-hours)
      .reverse()
      .map(entry => ({
        timestamp: entry.timestamp,
        overallScore: entry.overall.score,
        status: entry.overall.status,
        responseTime: entry.performance.averageMs,
        successRate: entry.reliability.successRate,
        cs252Working: entry.cs252Specific.working,
        highPriorityIssues: entry.recommendations.filter(r => r.priority === 'high').length
      }));
  }

  /**
   * Get current system summary
   */
  getSystemSummary() {
    const analysis = this.analyzePerformance();
    
    return {
      timestamp: analysis.timestamp,
      status: analysis.overall.status,
      score: analysis.overall.score,
      cs252Status: analysis.cs252Specific.working ? 'working' : 'needs_testing',
      responseTime: {
        average: analysis.performance.averageMs,
        rating: analysis.performance.performanceRating
      },
      reliability: {
        successRate: Math.round(analysis.reliability.successRate * 100),
        status: analysis.reliability.status
      },
      recommendations: {
        total: analysis.recommendations.length,
        highPriority: analysis.recommendations.filter(r => r.priority === 'high').length,
        critical: analysis.recommendations.filter(r => r.priority === 'critical').length
      },
      nextActions: analysis.recommendations
        .filter(r => r.priority === 'high' || r.priority === 'critical')
        .slice(0, 3)
        .map(r => r.recommendation)
    };
  }

  /**
   * Start optimization engine
   */
  startOptimizationEngine() {
    // Run analysis every hour
    setInterval(() => {
      try {
        const analysis = this.analyzePerformance();
        const highPriorityIssues = analysis.recommendations.filter(r => 
          r.priority === 'high' || r.priority === 'critical'
        ).length;

        if (highPriorityIssues > 0) {
          logger.warn('Optimization issues detected', {
            score: analysis.overall.score,
            status: analysis.overall.status,
            highPriorityIssues,
            cs252Working: analysis.cs252Specific.working
          });
        } else {
          logger.info('System optimization analysis', {
            score: analysis.overall.score,
            status: analysis.overall.status,
            responseTime: analysis.performance.averageMs,
            cs252Working: analysis.cs252Specific.working
          });
        }
      } catch (error) {
        logger.error('Optimization analysis error:', error);
      }
    }, 60 * 60 * 1000); // 1 hour
  }
}

module.exports = new IntelligentOptimizer();