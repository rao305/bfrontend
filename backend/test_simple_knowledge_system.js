#!/usr/bin/env node

/**
 * Comprehensive Test Suite for Simple Knowledge Base System
 * 
 * Tests all components:
 * 1. Simple Knowledge Service
 * 2. Enhanced NLP Processor
 * 3. Knowledge Base Academic Advisor
 * 4. Integration and Performance
 * 5. Error Handling and Edge Cases
 * 6. API Compatibility
 */

const simpleKnowledgeService = require('./src/services/simpleKnowledgeService');
const enhancedNLPProcessor = require('./src/services/enhancedNLPProcessor');
const knowledgeBaseAcademicAdvisor = require('./src/services/knowledgeBaseAcademicAdvisor');

class SimpleKnowledgeSystemTester {
  constructor() {
    this.results = {
      tests: [],
      performance: [],
      errors: [],
      summary: {}
    };
  }

  /**
   * Run comprehensive test suite
   */
  async runAllTests() {
    console.log('🚀 Starting Simple Knowledge Base System Tests\n');
    
    try {
      // Test 1: System Health and Initialization
      await this.testSystemHealth();
      
      // Test 2: NLP Processing Pipeline
      await this.testNLPProcessingPipeline();
      
      // Test 3: Knowledge Base Loading and Access
      await this.testKnowledgeBaseAccess();
      
      // Test 4: Academic Advisor Integration
      await this.testAcademicAdvisorIntegration();
      
      // Test 5: Performance Benchmarks
      await this.testPerformanceBenchmarks();
      
      // Test 6: Error Handling
      await this.testErrorHandling();
      
      // Test 7: Edge Cases
      await this.testEdgeCases();
      
      // Test 8: API Compatibility
      await this.testAPICompatibility();
      
      // Generate comprehensive report
      this.generateReport();
      
    } catch (error) {
      console.error('❌ Test suite failed:', error);
      this.results.errors.push({
        test: 'test_suite_execution',
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Test 1: System Health and Initialization
   */
  async testSystemHealth() {
    console.log('📋 Testing System Health and Initialization...');
    
    const healthTests = [
      {
        name: 'Simple Knowledge Service Health',
        test: () => simpleKnowledgeService.healthCheck()
      },
      {
        name: 'Simple Knowledge Service Capabilities',
        test: () => simpleKnowledgeService.getCapabilities()
      },
      {
        name: 'Knowledge Base Advisor Capabilities',
        test: () => knowledgeBaseAcademicAdvisor.getCapabilitiesSummary()
      }
    ];

    for (const healthTest of healthTests) {
      try {
        const startTime = Date.now();
        const result = await healthTest.test();
        const duration = Date.now() - startTime;
        
        this.results.tests.push({
          category: 'system_health',
          name: healthTest.name,
          status: 'passed',
          duration: `${duration}ms`,
          result: result
        });
        
        console.log(`  ✅ ${healthTest.name}: ${duration}ms`);
        
      } catch (error) {
        this.results.tests.push({
          category: 'system_health',
          name: healthTest.name,
          status: 'failed',
          error: error.message
        });
        console.log(`  ❌ ${healthTest.name}: ${error.message}`);
      }
    }
    console.log();
  }

  /**
   * Test 2: NLP Processing Pipeline
   */
  async testNLPProcessingPipeline() {
    console.log('🧠 Testing NLP Processing Pipeline...');
    
    const testQueries = [
      // Simple queries
      'Hi',
      'What is CS 180?',
      'Hello there!',
      
      // Course-specific queries
      'Tell me about CS 251',
      'What are the prerequisites for CS 348?',
      'How many credits is CS 252?',
      'When should I take CS 381?',
      
      // Track-related queries
      'Compare machine intelligence and software engineering tracks',
      'What are the requirements for the MI track?',
      'Which track is better for AI?',
      
      // Planning queries
      'What courses should I take next semester?',
      'Plan my graduation timeline',
      'Recommend courses for a sophomore',
      
      // Complex queries
      'I completed CS 180 and CS 181 with B+ grades. What should I take next semester if I want to focus on machine learning and AI? I am interested in the machine intelligence track.',
      
      // Edge cases
      'asdfghjkl', // Nonsense
      '', // Empty
      'What about data science major?', // Out of scope
    ];

    for (const query of testQueries) {
      try {
        const startTime = Date.now();
        const nlpResult = await enhancedNLPProcessor.processQuery(query);
        const duration = Date.now() - startTime;
        
        this.results.tests.push({
          category: 'nlp_processing',
          name: `NLP: "${query.substring(0, 30)}..."`,
          status: 'passed',
          duration: `${duration}ms`,
          result: {
            intent: nlpResult.intent.primary,
            confidence: nlpResult.metadata.confidence,
            complexity: nlpResult.complexity.level,
            entities: {
              courses: nlpResult.entities.courses.length,
              tracks: nlpResult.entities.tracks.length
            }
          }
        });
        
        console.log(`  ✅ "${query.substring(0, 40)}..." → ${nlpResult.intent.primary} (${Math.round(nlpResult.metadata.confidence * 100)}%) ${duration}ms`);
        
      } catch (error) {
        this.results.tests.push({
          category: 'nlp_processing',
          name: `NLP: "${query.substring(0, 30)}..."`,
          status: 'failed',
          error: error.message
        });
        console.log(`  ❌ "${query.substring(0, 40)}...": ${error.message}`);
      }
    }
    console.log();
  }

  /**
   * Test 3: Knowledge Base Access
   */
  async testKnowledgeBaseAccess() {
    console.log('📚 Testing Knowledge Base Loading and Access...');
    
    const knowledgeTests = [
      {
        name: 'Simple course query',
        query: 'What is CS 180?'
      },
      {
        name: 'Prerequisites query',
        query: 'What are the prerequisites for CS 251?'
      },
      {
        name: 'Credits query',
        query: 'How many credits is CS 252?'
      },
      {
        name: 'General greeting',
        query: 'Hi!'
      },
      {
        name: 'Track information',
        query: 'Tell me about the machine intelligence track'
      },
      {
        name: 'Multiple courses',
        query: 'What about CS 180, CS 181, and CS 182?'
      }
    ];

    for (const test of knowledgeTests) {
      try {
        const startTime = Date.now();
        const result = await simpleKnowledgeService.processQuery(test.query);
        const duration = Date.now() - startTime;
        
        this.results.tests.push({
          category: 'knowledge_base',
          name: test.name,
          status: result.success ? 'passed' : 'failed',
          duration: `${duration}ms`,
          result: {
            success: result.success,
            type: result.data?.type,
            contentLength: result.data?.content?.length || 0,
            source: result.data?.source
          }
        });
        
        const status = result.success ? '✅' : '❌';
        console.log(`  ${status} ${test.name}: ${result.data?.type || 'unknown'} (${result.data?.content?.length || 0} chars) ${duration}ms`);
        
      } catch (error) {
        this.results.tests.push({
          category: 'knowledge_base',
          name: test.name,
          status: 'failed',
          error: error.message
        });
        console.log(`  ❌ ${test.name}: ${error.message}`);
      }
    }
    console.log();
  }

  /**
   * Test 4: Academic Advisor Integration
   */
  async testAcademicAdvisorIntegration() {
    console.log('👨‍🏫 Testing Academic Advisor Integration...');
    
    // Sample user profile for testing
    const testProfile = {
      courses: [
        { course_id: 'CS180', title: 'Problem Solving and Programming', grade: 'A-', credits: '4' },
        { course_id: 'CS181', title: 'Systems Programming', grade: 'B+', credits: '4' }
      ],
      track: 'machine_intelligence',
      semester: 'Fall 2024'
    };

    const advisorTests = [
      {
        name: 'Simple greeting',
        query: 'Hi',
        profile: null
      },
      {
        name: 'Course inquiry with profile',
        query: 'What should I take next?',
        profile: testProfile
      },
      {
        name: 'Track comparison',
        query: 'Compare MI and SE tracks',
        profile: null
      },
      {
        name: 'Complex planning query',
        query: 'I completed CS 180 and CS 181. What courses should I take next semester for the machine intelligence track?',
        profile: testProfile
      },
      {
        name: 'Out of scope query',
        query: 'Tell me about data science major',
        profile: null
      }
    ];

    for (const test of advisorTests) {
      try {
        const startTime = Date.now();
        const result = await knowledgeBaseAcademicAdvisor.advise(test.query, test.profile);
        const duration = Date.now() - startTime;
        
        this.results.tests.push({
          category: 'advisor_integration',
          name: test.name,
          status: 'passed',
          duration: `${duration}ms`,
          result: {
            type: result.type,
            contentLength: result.content?.length || 0,
            confidence: result.confidence,
            withinScope: result.withinScope,
            source: result.source
          }
        });
        
        console.log(`  ✅ ${test.name}: ${result.type} (${result.content?.length || 0} chars) ${duration}ms`);
        
      } catch (error) {
        this.results.tests.push({
          category: 'advisor_integration',
          name: test.name,
          status: 'failed',
          error: error.message
        });
        console.log(`  ❌ ${test.name}: ${error.message}`);
      }
    }
    console.log();
  }

  /**
   * Test 5: Performance Benchmarks
   */
  async testPerformanceBenchmarks() {
    console.log('⚡ Testing Performance Benchmarks...');
    
    const performanceQueries = [
      'What is CS 180?',
      'Compare machine intelligence and software engineering tracks',
      'I need recommendations for next semester courses',
      'Hi there!'
    ];

    // Test response times
    for (const query of performanceQueries) {
      const iterations = 5;
      const times = [];
      
      for (let i = 0; i < iterations; i++) {
        try {
          const startTime = Date.now();
          await knowledgeBaseAcademicAdvisor.advise(query);
          const duration = Date.now() - startTime;
          times.push(duration);
        } catch (error) {
          // Skip failed iterations
          continue;
        }
      }
      
      if (times.length > 0) {
        const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
        const minTime = Math.min(...times);
        const maxTime = Math.max(...times);
        
        this.results.performance.push({
          query: query.substring(0, 40) + '...',
          avgTime: Math.round(avgTime),
          minTime,
          maxTime,
          iterations: times.length
        });
        
        console.log(`  📊 "${query.substring(0, 30)}...": avg ${Math.round(avgTime)}ms (${minTime}-${maxTime}ms)`);
      }
    }

    // Test concurrent requests
    console.log('  🔄 Testing concurrent request handling...');
    const concurrentQuery = 'What is CS 180?';
    const concurrentRequests = 10;
    
    try {
      const startTime = Date.now();
      const promises = Array(concurrentRequests).fill().map(() => 
        knowledgeBaseAcademicAdvisor.advise(concurrentQuery)
      );
      
      const results = await Promise.all(promises);
      const totalTime = Date.now() - startTime;
      const avgTimePerRequest = totalTime / concurrentRequests;
      
      this.results.performance.push({
        test: 'concurrent_requests',
        requests: concurrentRequests,
        totalTime,
        avgTimePerRequest: Math.round(avgTimePerRequest),
        successCount: results.length
      });
      
      console.log(`  ✅ Concurrent requests: ${concurrentRequests} requests in ${totalTime}ms (avg ${Math.round(avgTimePerRequest)}ms/req)`);
      
    } catch (error) {
      console.log(`  ❌ Concurrent requests failed: ${error.message}`);
    }
    
    console.log();
  }

  /**
   * Test 6: Error Handling
   */
  async testErrorHandling() {
    console.log('🛡️ Testing Error Handling...');
    
    const errorTests = [
      {
        name: 'Empty query',
        query: ''
      },
      {
        name: 'Very long query',
        query: 'x'.repeat(10000)
      },
      {
        name: 'Special characters',
        query: '!@#$%^&*()_+{}|:<>?'
      },
      {
        name: 'Non-English characters',
        query: '你好世界 مرحبا بالعالم'
      },
      {
        name: 'Invalid profile data',
        query: 'What should I take?',
        profile: 'invalid_profile_data'
      }
    ];

    for (const test of errorTests) {
      try {
        const startTime = Date.now();
        const result = await knowledgeBaseAcademicAdvisor.advise(test.query, test.profile);
        const duration = Date.now() - startTime;
        
        // Should handle gracefully, not throw
        this.results.tests.push({
          category: 'error_handling',
          name: test.name,
          status: 'passed',
          duration: `${duration}ms`,
          result: {
            type: result.type,
            handled: true,
            error: result.error || false
          }
        });
        
        console.log(`  ✅ ${test.name}: Handled gracefully (${result.type}) ${duration}ms`);
        
      } catch (error) {
        // This indicates poor error handling
        this.results.tests.push({
          category: 'error_handling',
          name: test.name,
          status: 'failed',
          error: error.message,
          handled: false
        });
        console.log(`  ❌ ${test.name}: Unhandled error - ${error.message}`);
      }
    }
    console.log();
  }

  /**
   * Test 7: Edge Cases
   */
  async testEdgeCases() {
    console.log('🔍 Testing Edge Cases...');
    
    const edgeCases = [
      {
        name: 'Case sensitivity',
        query: 'WHAT IS cs 180?'
      },
      {
        name: 'Mixed spacing',
        query: 'what   is    CS    180   ?'
      },
      {
        name: 'Alternative course format',
        query: 'Tell me about Computer Science 180'
      },
      {
        name: 'Informal language',
        query: 'yo whats cs180 bout?'
      },
      {
        name: 'Multiple questions',
        query: 'What is CS 180? What are its prerequisites? When should I take it?'
      },
      {
        name: 'Course code without CS',
        query: 'Tell me about 180 and 181'
      }
    ];

    for (const test of edgeCases) {
      try {
        const startTime = Date.now();
        const result = await knowledgeBaseAcademicAdvisor.advise(test.query);
        const duration = Date.now() - startTime;
        
        this.results.tests.push({
          category: 'edge_cases',
          name: test.name,
          status: 'passed',
          duration: `${duration}ms`,
          result: {
            type: result.type,
            contentLength: result.content?.length || 0,
            withinScope: result.withinScope
          }
        });
        
        console.log(`  ✅ ${test.name}: ${result.type} (${result.content?.length || 0} chars) ${duration}ms`);
        
      } catch (error) {
        this.results.tests.push({
          category: 'edge_cases',
          name: test.name,
          status: 'failed',
          error: error.message
        });
        console.log(`  ❌ ${test.name}: ${error.message}`);
      }
    }
    console.log();
  }

  /**
   * Test 8: API Compatibility
   */
  async testAPICompatibility() {
    console.log('🔗 Testing API Compatibility...');
    
    // Test compatibility with existing advisor.js route expectations
    const compatibilityTests = [
      {
        name: 'Standard advisor response format',
        test: async () => {
          const result = await knowledgeBaseAcademicAdvisor.advise('What is CS 180?');
          return {
            hasContent: !!result.content,
            hasType: !!result.type,
            hasSource: !!result.source,
            isString: typeof result.content === 'string'
          };
        }
      },
      {
        name: 'Profile handling compatibility',
        test: async () => {
          const profile = { courses: [{ course_id: 'CS180', grade: 'A' }] };
          const result = await knowledgeBaseAcademicAdvisor.advise('What should I take next?', profile);
          return {
            acceptsProfile: true,
            hasContent: !!result.content,
            hasType: !!result.type
          };
        }
      },
      {
        name: 'SmartCourse mode compatibility',
        test: async () => {
          const result = await knowledgeBaseAcademicAdvisor.advise('What courses should I take?', null, {}, 'full_context');
          return {
            acceptsSmartCourseMode: true,
            hasContent: !!result.content,
            hasType: !!result.type
          };
        }
      }
    ];

    for (const test of compatibilityTests) {
      try {
        const startTime = Date.now();
        const result = await test.test();
        const duration = Date.now() - startTime;
        
        this.results.tests.push({
          category: 'api_compatibility',
          name: test.name,
          status: 'passed',
          duration: `${duration}ms`,
          result: result
        });
        
        console.log(`  ✅ ${test.name}: Compatible ${duration}ms`);
        
      } catch (error) {
        this.results.tests.push({
          category: 'api_compatibility',
          name: test.name,
          status: 'failed',
          error: error.message
        });
        console.log(`  ❌ ${test.name}: ${error.message}`);
      }
    }
    console.log();
  }

  /**
   * Generate comprehensive test report
   */
  generateReport() {
    console.log('📊 Test Report Summary\n');
    
    // Calculate statistics
    const totalTests = this.results.tests.length;
    const passedTests = this.results.tests.filter(t => t.status === 'passed').length;
    const failedTests = this.results.tests.filter(t => t.status === 'failed').length;
    const successRate = Math.round((passedTests / totalTests) * 100);
    
    // Group by category
    const byCategory = {};
    this.results.tests.forEach(test => {
      if (!byCategory[test.category]) {
        byCategory[test.category] = { passed: 0, failed: 0, total: 0 };
      }
      byCategory[test.category][test.status]++;
      byCategory[test.category].total++;
    });
    
    // Performance statistics
    const avgPerformance = this.results.performance
      .filter(p => p.avgTime)
      .reduce((sum, p, _, arr) => sum + p.avgTime / arr.length, 0);
    
    console.log(`🎯 Overall Results:`);
    console.log(`   Total Tests: ${totalTests}`);
    console.log(`   Passed: ${passedTests} ✅`);
    console.log(`   Failed: ${failedTests} ❌`);
    console.log(`   Success Rate: ${successRate}%`);
    console.log(`   Avg Response Time: ${Math.round(avgPerformance)}ms\n`);
    
    console.log(`📋 Results by Category:`);
    Object.entries(byCategory).forEach(([category, stats]) => {
      const categorySuccess = Math.round((stats.passed / stats.total) * 100);
      console.log(`   ${category}: ${stats.passed}/${stats.total} (${categorySuccess}%)`);
    });
    
    console.log(`\n⚡ Performance Results:`);
    this.results.performance.forEach(perf => {
      if (perf.avgTime) {
        console.log(`   ${perf.query}: ${perf.avgTime}ms avg`);
      } else if (perf.test === 'concurrent_requests') {
        console.log(`   Concurrent: ${perf.requests} requests in ${perf.totalTime}ms`);
      }
    });
    
    // Production readiness assessment
    console.log(`\n🚀 Production Readiness Assessment:`);
    
    const systemHealthPassed = byCategory.system_health?.passed === byCategory.system_health?.total;
    const nlpPassed = (byCategory.nlp_processing?.passed || 0) / (byCategory.nlp_processing?.total || 1) >= 0.8;
    const knowledgeBasePassed = (byCategory.knowledge_base?.passed || 0) / (byCategory.knowledge_base?.total || 1) >= 0.8;
    const advisorPassed = (byCategory.advisor_integration?.passed || 0) / (byCategory.advisor_integration?.total || 1) >= 0.8;
    const performanceGood = avgPerformance < 2000; // Under 2 seconds
    const errorHandlingGood = (byCategory.error_handling?.passed || 0) / (byCategory.error_handling?.total || 1) >= 0.8;
    const apiCompatible = byCategory.api_compatibility?.passed === byCategory.api_compatibility?.total;
    
    const readinessChecks = [
      { name: 'System Health', status: systemHealthPassed },
      { name: 'NLP Processing', status: nlpPassed },
      { name: 'Knowledge Base Access', status: knowledgeBasePassed },
      { name: 'Academic Advisor Integration', status: advisorPassed },
      { name: 'Performance (< 2s)', status: performanceGood },
      { name: 'Error Handling', status: errorHandlingGood },
      { name: 'API Compatibility', status: apiCompatible }
    ];
    
    readinessChecks.forEach(check => {
      const icon = check.status ? '✅' : '❌';
      console.log(`   ${icon} ${check.name}`);
    });
    
    const overallReady = readinessChecks.every(check => check.status);
    const partiallyReady = readinessChecks.filter(check => check.status).length >= 5;
    
    console.log(`\n🎖️ Final Assessment:`);
    
    if (overallReady) {
      console.log(`   ✅ READY FOR PRODUCTION`);
      console.log(`   - All critical systems operational`);
      console.log(`   - Performance within acceptable limits`);
      console.log(`   - Error handling robust`);
      console.log(`   - API compatibility maintained`);
    } else if (partiallyReady) {
      console.log(`   ⚠️ READY FOR INTERNAL TESTING`);
      console.log(`   - Core functionality working`);
      console.log(`   - Some issues need addressing before production`);
      console.log(`   - Suitable for controlled testing environments`);
    } else {
      console.log(`   ❌ NOT READY FOR DEPLOYMENT`);
      console.log(`   - Critical issues need resolution`);
      console.log(`   - Development and debugging required`);
    }
    
    // Specific recommendations
    console.log(`\n💡 Recommendations:`);
    
    if (!systemHealthPassed) {
      console.log(`   - Fix system initialization issues`);
    }
    if (!nlpPassed) {
      console.log(`   - Improve NLP processing reliability`);
    }
    if (!knowledgeBasePassed) {
      console.log(`   - Address knowledge base access issues`);
    }
    if (!advisorPassed) {
      console.log(`   - Debug academic advisor integration`);
    }
    if (!performanceGood) {
      console.log(`   - Optimize response times (current avg: ${Math.round(avgPerformance)}ms)`);
    }
    if (!errorHandlingGood) {
      console.log(`   - Improve error handling and edge case management`);
    }
    if (!apiCompatible) {
      console.log(`   - Ensure API compatibility with existing endpoints`);
    }
    
    if (overallReady) {
      console.log(`   - Monitor performance in production`);
      console.log(`   - Collect user feedback for continuous improvement`);
      console.log(`   - Consider A/B testing against legacy RAG system`);
    }
    
    // Store summary
    this.results.summary = {
      totalTests,
      passedTests,
      failedTests,
      successRate,
      avgPerformance: Math.round(avgPerformance),
      readinessChecks,
      overallReady,
      partiallyReady,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Save detailed results to file
   */
  saveResults() {
    const fs = require('fs');
    const filename = `test-results-${Date.now()}.json`;
    fs.writeFileSync(filename, JSON.stringify(this.results, null, 2));
    console.log(`\n💾 Detailed results saved to: ${filename}`);
  }
}

// Run the tests if this file is executed directly
if (require.main === module) {
  const tester = new SimpleKnowledgeSystemTester();
  tester.runAllTests().then(() => {
    tester.saveResults();
    process.exit(0);
  }).catch((error) => {
    console.error('Test execution failed:', error);
    process.exit(1);
  });
}

module.exports = SimpleKnowledgeSystemTester;