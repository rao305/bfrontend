const { logger } = require('../utils/logger');
const performanceMonitor = require('./performanceMonitor');
const feedbackCollector = require('./feedbackCollector');

/**
 * Optimization Framework
 * 
 * Analyzes performance metrics and user feedback to automatically identify
 * and suggest optimization strategies for the Simple Knowledge Base System.
 */
class OptimizationFramework {
  constructor() {
    this.optimizationHistory = [];
    this.maxHistoryEntries = 100;
    
    // Optimization thresholds
    this.thresholds = {
      performance: {
        criticalResponseTime: 2000, // 2 seconds
        warningResponseTime: 1000, // 1 second
        minSuccessRate: 0.95, // 95%
        maxErrorRate: 0.05 // 5%
      },
      feedback: {
        minAverageRating: 4.0, // 4.0/5.0
        minHelpfulnessRate: 0.8, // 80%
        minFeedbackVolume: 20 // minimum feedback entries for reliable analysis
      },
      system: {
        minKnowledgeBaseEffectiveness: 0.9, // 90%
        maxRagFallbackRate: 0.2, // 20%
        courseNormalizationThreshold: 0.1 // 10% of queries should use normalization
      }
    };

    // Start optimization analysis
    this.startOptimizationEngine();
  }

  /**
   * Perform comprehensive system analysis
   */
  analyzeSystem() {
    const performanceMetrics = performanceMonitor.getMetrics();
    const feedbackAnalytics = feedbackCollector.getAnalytics();
    
    const analysis = {
      timestamp: new Date().toISOString(),
      performance: this.analyzePerformance(performanceMetrics),
      feedback: this.analyzeFeedback(feedbackAnalytics),
      system: this.analyzeSystemHealth(performanceMetrics),
      correlations: this.analyzeCorrelations(performanceMetrics, feedbackAnalytics)
    };

    // Generate optimization recommendations
    const optimizations = this.generateOptimizations(analysis);
    
    // Store analysis
    this.storeAnalysis({
      analysis,
      optimizations,
      timestamp: analysis.timestamp
    });

    return {
      analysis,
      optimizations,
      summary: this.generateOptimizationSummary(analysis, optimizations)
    };
  }

  /**
   * Analyze performance metrics
   */
  analyzePerformance(metrics) {
    const issues = [];
    const recommendations = [];
    
    // Response time analysis
    if (metrics.performance.avgResponseTime > this.thresholds.performance.criticalResponseTime) {
      issues.push({
        type: 'critical',
        category: 'response_time',
        message: `Critical response time: ${metrics.performance.avgResponseTime}ms (threshold: ${this.thresholds.performance.criticalResponseTime}ms)`
      });
      recommendations.push({
        priority: 'high',
        action: 'optimize_query_processing',
        description: 'Implement caching, optimize NLP processing, or add query parallelization'
      });
    } else if (metrics.performance.avgResponseTime > this.thresholds.performance.warningResponseTime) {
      issues.push({
        type: 'warning',
        category: 'response_time',
        message: `Elevated response time: ${metrics.performance.avgResponseTime}ms`
      });
      recommendations.push({
        priority: 'medium',
        action: 'monitor_response_time_trend',
        description: 'Monitor response time trends and investigate specific slow queries'
      });
    }

    // Success rate analysis
    if (metrics.summary.successRate < this.thresholds.performance.minSuccessRate) {
      issues.push({
        type: 'critical',
        category: 'reliability',
        message: `Low success rate: ${Math.round(metrics.summary.successRate * 100)}%`
      });
      recommendations.push({
        priority: 'high',
        action: 'improve_error_handling',
        description: 'Investigate common failure patterns and improve error recovery'
      });
    }

    // Error rate analysis
    if (metrics.summary.errorRate > this.thresholds.performance.maxErrorRate) {
      issues.push({
        type: 'warning',
        category: 'errors',
        message: `High error rate: ${Math.round(metrics.summary.errorRate * 100)}%`
      });
      recommendations.push({
        priority: 'medium',
        action: 'analyze_error_patterns',
        description: 'Identify most common error types and implement targeted fixes'
      });
    }

    return {
      score: this.calculatePerformanceScore(metrics),
      issues,
      recommendations,
      trends: this.analyzePerformanceTrends(metrics)
    };
  }

  /**
   * Analyze feedback metrics
   */
  analyzeFeedback(analytics) {
    const issues = [];
    const recommendations = [];

    // Rating analysis
    if (analytics.totalFeedback >= this.thresholds.feedback.minFeedbackVolume) {
      if (analytics.averageRating < this.thresholds.feedback.minAverageRating) {
        issues.push({
          type: 'warning',
          category: 'satisfaction',
          message: `Low average rating: ${analytics.averageRating}/5.0`
        });
        recommendations.push({
          priority: 'high',
          action: 'improve_response_quality',
          description: 'Analyze low-rated responses and improve content quality'
        });
      }

      // Helpfulness analysis
      if (analytics.helpfulnessRate < this.thresholds.feedback.minHelpfulnessRate) {
        issues.push({
          type: 'warning',
          category: 'relevance',
          message: `Low helpfulness rate: ${Math.round(analytics.helpfulnessRate * 100)}%`
        });
        recommendations.push({
          priority: 'medium',
          action: 'improve_response_relevance',
          description: 'Review response generation logic and improve query understanding'
        });
      }
    } else {
      issues.push({
        type: 'info',
        category: 'data_collection',
        message: `Low feedback volume: ${analytics.totalFeedback} entries (need ${this.thresholds.feedback.minFeedbackVolume})`
      });
      recommendations.push({
        priority: 'low',
        action: 'increase_feedback_collection',
        description: 'Implement feedback prompts and incentivize user feedback'
      });
    }

    // Category-specific analysis
    Object.entries(analytics.categoryBreakdown).forEach(([category, stats]) => {
      if (stats.averageRating < 3.5) {
        issues.push({
          type: 'warning',
          category: `category_${category}`,
          message: `Low ${category} rating: ${stats.averageRating.toFixed(1)}/5.0`
        });
        recommendations.push({
          priority: 'medium',
          action: `improve_${category}`,
          description: `Focus on improving ${category} of responses`
        });
      }
    });

    return {
      score: this.calculateFeedbackScore(analytics),
      issues,
      recommendations,
      categoryInsights: this.analyzeCategoryTrends(analytics)
    };
  }

  /**
   * Analyze system health metrics
   */
  analyzeSystemHealth(metrics) {
    const issues = [];
    const recommendations = [];

    // Knowledge base effectiveness
    if (metrics.systemHealth.knowledgeBaseEffectiveness < this.thresholds.system.minKnowledgeBaseEffectiveness) {
      issues.push({
        type: 'warning',
        category: 'knowledge_base',
        message: `Low knowledge base effectiveness: ${Math.round(metrics.systemHealth.knowledgeBaseEffectiveness * 100)}%`
      });
      recommendations.push({
        priority: 'medium',
        action: 'expand_knowledge_base',
        description: 'Add more course data or improve course code normalization'
      });
    }

    // RAG fallback rate
    if (metrics.systemHealth.ragFallbackRate > this.thresholds.system.maxRagFallbackRate) {
      issues.push({
        type: 'info',
        category: 'system_design',
        message: `High RAG fallback rate: ${Math.round(metrics.systemHealth.ragFallbackRate * 100)}%`
      });
      recommendations.push({
        priority: 'medium',
        action: 'expand_simple_knowledge_capabilities',
        description: 'Expand simple knowledge system to handle more query types'
      });
    }

    // Course normalization usage
    const normalizationRate = metrics.systemHealth.courseNormalizationUsage / Math.max(metrics.summary.totalQueries, 1);
    if (normalizationRate > this.thresholds.system.courseNormalizationThreshold) {
      recommendations.push({
        priority: 'low',
        action: 'optimize_course_normalization',
        description: 'Course code normalization is working well, consider documenting patterns'
      });
    }

    return {
      score: this.calculateSystemHealthScore(metrics),
      issues,
      recommendations,
      systemInsights: {
        knowledgeBaseEffectiveness: metrics.systemHealth.knowledgeBaseEffectiveness,
        ragFallbackRate: metrics.systemHealth.ragFallbackRate,
        normalizationRate
      }
    };
  }

  /**
   * Analyze correlations between performance and feedback
   */
  analyzeCorrelations(performanceMetrics, feedbackAnalytics) {
    const correlations = [];

    // Response time vs satisfaction correlation
    if (feedbackAnalytics.totalFeedback > 5) {
      if (performanceMetrics.performance.avgResponseTime > 500 && feedbackAnalytics.averageRating < 4.0) {
        correlations.push({
          type: 'negative',
          factors: ['response_time', 'satisfaction'],
          insight: 'Slower response times may be correlating with lower satisfaction ratings',
          recommendation: 'Prioritize performance optimization to improve user satisfaction'
        });
      }
    }

    // Success rate vs helpfulness correlation
    if (performanceMetrics.summary.successRate < 0.9 && feedbackAnalytics.helpfulnessRate < 0.7) {
      correlations.push({
        type: 'negative',
        factors: ['success_rate', 'helpfulness'],
        insight: 'Low success rate appears to correlate with low helpfulness ratings',
        recommendation: 'Focus on improving system reliability to increase perceived helpfulness'
      });
    }

    return correlations;
  }

  /**
   * Generate optimization recommendations
   */
  generateOptimizations(analysis) {
    const optimizations = [];
    
    // Collect all recommendations
    const allRecommendations = [
      ...analysis.performance.recommendations,
      ...analysis.feedback.recommendations,
      ...analysis.system.recommendations
    ];

    // Group by priority and create optimization strategies
    const highPriority = allRecommendations.filter(r => r.priority === 'high');
    const mediumPriority = allRecommendations.filter(r => r.priority === 'medium');
    const lowPriority = allRecommendations.filter(r => r.priority === 'low');

    // Create optimization phases
    if (highPriority.length > 0) {
      optimizations.push({
        phase: 'immediate',
        priority: 'high',
        title: 'Critical Issues - Immediate Action Required',
        actions: highPriority,
        estimatedImpact: 'high',
        timeframe: '1-3 days'
      });
    }

    if (mediumPriority.length > 0) {
      optimizations.push({
        phase: 'short_term',
        priority: 'medium',
        title: 'Performance Improvements',
        actions: mediumPriority,
        estimatedImpact: 'medium',
        timeframe: '1-2 weeks'
      });
    }

    if (lowPriority.length > 0) {
      optimizations.push({
        phase: 'long_term',
        priority: 'low',
        title: 'Enhancement Opportunities',
        actions: lowPriority,
        estimatedImpact: 'low',
        timeframe: '1-4 weeks'
      });
    }

    return optimizations;
  }

  /**
   * Calculate performance score (0-100)
   */
  calculatePerformanceScore(metrics) {
    let score = 100;
    
    // Response time penalty
    if (metrics.performance.avgResponseTime > this.thresholds.performance.warningResponseTime) {
      const penalty = Math.min(30, (metrics.performance.avgResponseTime - this.thresholds.performance.warningResponseTime) / 100);
      score -= penalty;
    }
    
    // Success rate penalty
    if (metrics.summary.successRate < 1.0) {
      score -= (1.0 - metrics.summary.successRate) * 50;
    }
    
    // Error rate penalty
    score -= metrics.summary.errorRate * 100;
    
    return Math.max(0, Math.round(score));
  }

  /**
   * Calculate feedback score (0-100)
   */
  calculateFeedbackScore(analytics) {
    if (analytics.totalFeedback < this.thresholds.feedback.minFeedbackVolume) {
      return 50; // Neutral score for insufficient data
    }
    
    let score = 0;
    
    // Rating component (60% weight)
    score += (analytics.averageRating / 5.0) * 60;
    
    // Helpfulness component (40% weight)
    score += analytics.helpfulnessRate * 40;
    
    return Math.round(score);
  }

  /**
   * Calculate system health score (0-100)
   */
  calculateSystemHealthScore(metrics) {
    let score = 0;
    
    // Knowledge base effectiveness (50% weight)
    score += metrics.systemHealth.knowledgeBaseEffectiveness * 50;
    
    // RAG fallback rate (30% weight) - lower is better
    score += Math.max(0, 1 - metrics.systemHealth.ragFallbackRate) * 30;
    
    // General system stability (20% weight)
    score += Math.max(0, 1 - metrics.summary.errorRate) * 20;
    
    return Math.round(score);
  }

  /**
   * Generate optimization summary
   */
  generateOptimizationSummary(analysis, optimizations) {
    const totalIssues = analysis.performance.issues.length + 
                       analysis.feedback.issues.length + 
                       analysis.system.issues.length;

    const criticalIssues = [
      ...analysis.performance.issues,
      ...analysis.feedback.issues,
      ...analysis.system.issues
    ].filter(issue => issue.type === 'critical').length;

    const overallScore = Math.round((
      analysis.performance.score + 
      analysis.feedback.score + 
      analysis.system.score
    ) / 3);

    return {
      overallScore,
      healthStatus: this.getHealthStatus(overallScore),
      totalIssues,
      criticalIssues,
      optimizationPhases: optimizations.length,
      nextAction: optimizations.length > 0 ? optimizations[0].actions[0] : null,
      recommendation: this.getOverallRecommendation(overallScore, criticalIssues)
    };
  }

  /**
   * Get health status based on score
   */
  getHealthStatus(score) {
    if (score >= 90) return 'excellent';
    if (score >= 80) return 'good';
    if (score >= 70) return 'fair';
    if (score >= 60) return 'poor';
    return 'critical';
  }

  /**
   * Get overall recommendation
   */
  getOverallRecommendation(score, criticalIssues) {
    if (criticalIssues > 0) {
      return 'Address critical issues immediately to maintain system reliability.';
    }
    if (score < 70) {
      return 'System needs attention. Focus on performance and user satisfaction improvements.';
    }
    if (score < 85) {
      return 'System is performing well with room for optimization.';
    }
    return 'System is performing excellently. Continue monitoring and maintain current standards.';
  }

  /**
   * Store analysis for historical tracking
   */
  storeAnalysis(analysisData) {
    this.optimizationHistory.push(analysisData);
    
    if (this.optimizationHistory.length > this.maxHistoryEntries) {
      this.optimizationHistory = this.optimizationHistory.slice(-this.maxHistoryEntries);
    }
  }

  /**
   * Start optimization engine
   */
  startOptimizationEngine() {
    // Run optimization analysis every 30 minutes
    setInterval(() => {
      try {
        const analysis = this.analyzeSystem();
        
        if (analysis.summary.criticalIssues > 0) {
          logger.warn('Critical optimization issues detected', {
            criticalIssues: analysis.summary.criticalIssues,
            overallScore: analysis.summary.overallScore,
            nextAction: analysis.summary.nextAction?.action
          });
        } else {
          logger.info('Optimization analysis complete', {
            overallScore: analysis.summary.overallScore,
            healthStatus: analysis.summary.healthStatus,
            totalIssues: analysis.summary.totalIssues
          });
        }
      } catch (error) {
        logger.error('Optimization analysis error:', error);
      }
    }, 30 * 60 * 1000); // 30 minutes
  }

  // Additional helper methods for trend analysis
  analyzePerformanceTrends(metrics) {
    // Placeholder for trend analysis
    return {
      responseTimeTrend: 'stable',
      successRateTrend: 'stable',
      errorRateTrend: 'stable'
    };
  }

  analyzeCategoryTrends(analytics) {
    // Placeholder for category trend analysis
    return Object.keys(analytics.categoryBreakdown).reduce((trends, category) => {
      trends[category] = 'stable';
      return trends;
    }, {});
  }

  /**
   * Get optimization history
   */
  getOptimizationHistory(limit = 10) {
    return this.optimizationHistory
      .slice(-limit)
      .reverse() // Most recent first
      .map(entry => ({
        timestamp: entry.timestamp,
        overallScore: entry.analysis.performance.score,
        criticalIssues: entry.optimizations.filter(opt => opt.priority === 'high').length,
        recommendations: entry.optimizations.length
      }));
  }
}

// Export singleton instance
module.exports = new OptimizationFramework();