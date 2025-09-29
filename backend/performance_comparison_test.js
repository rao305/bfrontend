#!/usr/bin/env node

/**
 * Performance Comparison Test: Simple Knowledge Base vs Legacy RAG System
 */

const knowledgeBaseAcademicAdvisor = require('./src/services/knowledgeBaseAcademicAdvisor');
const axios = require('axios');

const RAG_SERVICE_URL = process.env.RAG_SERVICE_URL || 'http://127.0.0.1:8000';
const API_GATEWAY_URL = process.env.API_GATEWAY_URL || 'http://127.0.0.1:8001';

class PerformanceComparison {
  constructor() {
    this.results = {
      simpleKnowledge: [],
      legacyRAG: [],
      comparison: {}
    };
  }

  async runComparison() {
    console.log('🔬 Performance Comparison: Simple Knowledge Base vs Legacy RAG\n');

    const testQueries = [
      'What is CS 180?',
      'What are the prerequisites for CS 251?',
      'Compare machine intelligence and software engineering tracks',
      'What courses should I take next semester?',
      'Hi there!'
    ];

    const iterations = 3;

    for (const query of testQueries) {
      console.log(`Testing: "${query}"`);
      
      // Test Simple Knowledge Base System
      const simpleResults = await this.testSimpleKnowledge(query, iterations);
      this.results.simpleKnowledge.push({
        query,
        ...simpleResults
      });

      // Test Legacy RAG System
      const ragResults = await this.testLegacyRAG(query, iterations);
      this.results.legacyRAG.push({
        query,
        ...ragResults
      });

      // Calculate comparison
      const speedup = ragResults.avgTime / simpleResults.avgTime;
      console.log(`  Simple Knowledge: ${simpleResults.avgTime}ms avg`);
      console.log(`  Legacy RAG: ${ragResults.avgTime}ms avg`);
      console.log(`  Speedup: ${speedup.toFixed(2)}x ${speedup > 1 ? '🚀' : speedup < 0.8 ? '🐌' : '⚡'}\n`);
    }

    this.generateComparisonReport();
  }

  async testSimpleKnowledge(query, iterations) {
    const times = [];
    let successCount = 0;
    let lastResponse = null;

    for (let i = 0; i < iterations; i++) {
      try {
        const startTime = Date.now();
        const response = await knowledgeBaseAcademicAdvisor.advise(query);
        const duration = Date.now() - startTime;
        
        times.push(duration);
        successCount++;
        lastResponse = response;
      } catch (error) {
        console.warn(`    Simple Knowledge iteration ${i + 1} failed:`, error.message);
      }
    }

    return {
      avgTime: times.length > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : -1,
      minTime: times.length > 0 ? Math.min(...times) : -1,
      maxTime: times.length > 0 ? Math.max(...times) : -1,
      successCount,
      totalIterations: iterations,
      successRate: successCount / iterations,
      responseLength: lastResponse?.content?.length || 0,
      responseType: lastResponse?.type || 'unknown'
    };
  }

  async testLegacyRAG(query, iterations) {
    const times = [];
    let successCount = 0;
    let lastResponse = null;

    for (let i = 0; i < iterations; i++) {
      try {
        const startTime = Date.now();
        
        // Try RAG service directly first
        try {
          const response = await axios.post(`${RAG_SERVICE_URL}/ask`, {
            query: query,
            user_id: 'performance_test'
          }, {
            headers: { 'Content-Type': 'application/json' },
            timeout: 10000
          });
          
          const duration = Date.now() - startTime;
          
          if (response.data && response.data.success) {
            times.push(duration);
            successCount++;
            lastResponse = response.data.data;
            continue;
          }
        } catch (ragError) {
          // RAG service failed, try API gateway
        }

        // Fallback to API gateway
        try {
          const gatewayResponse = await axios.post(`${API_GATEWAY_URL}/qa`, {
            question: query
          }, {
            headers: { 'Content-Type': 'application/json' },
            timeout: 10000
          });
          
          const duration = Date.now() - startTime;
          
          if (gatewayResponse.data && gatewayResponse.data.success) {
            times.push(duration);
            successCount++;
            lastResponse = gatewayResponse.data;
          }
        } catch (gatewayError) {
          console.warn(`    Legacy RAG iteration ${i + 1} failed:`, gatewayError.message);
        }

      } catch (error) {
        console.warn(`    Legacy RAG iteration ${i + 1} failed:`, error.message);
      }
    }

    return {
      avgTime: times.length > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : -1,
      minTime: times.length > 0 ? Math.min(...times) : -1,
      maxTime: times.length > 0 ? Math.max(...times) : -1,
      successCount,
      totalIterations: iterations,
      successRate: successCount / iterations,
      responseLength: lastResponse?.answer?.length || lastResponse?.data?.content?.length || 0,
      responseType: 'rag_response'
    };
  }

  generateComparisonReport() {
    console.log('📊 Performance Comparison Report\n');

    const simpleAvg = this.results.simpleKnowledge
      .filter(r => r.avgTime > 0)
      .reduce((sum, r, _, arr) => sum + r.avgTime / arr.length, 0);

    const ragAvg = this.results.legacyRAG
      .filter(r => r.avgTime > 0)
      .reduce((sum, r, _, arr) => sum + r.avgTime / arr.length, 0);

    const simpleSuccess = this.results.simpleKnowledge
      .reduce((sum, r, _, arr) => sum + r.successRate / arr.length, 0);

    const ragSuccess = this.results.legacyRAG
      .reduce((sum, r, _, arr) => sum + r.successRate / arr.length, 0);

    const overallSpeedup = ragAvg > 0 ? simpleAvg / ragAvg : 'N/A';

    console.log('🎯 Overall Results:');
    console.log(`   Simple Knowledge Base: ${Math.round(simpleAvg)}ms avg, ${Math.round(simpleSuccess * 100)}% success`);
    console.log(`   Legacy RAG System: ${Math.round(ragAvg)}ms avg, ${Math.round(ragSuccess * 100)}% success`);
    console.log(`   Overall Performance: ${typeof overallSpeedup === 'number' ? overallSpeedup.toFixed(2) + 'x' : overallSpeedup}\n`);

    // Detailed breakdown
    console.log('📋 Query-by-Query Comparison:');
    for (let i = 0; i < this.results.simpleKnowledge.length; i++) {
      const simple = this.results.simpleKnowledge[i];
      const rag = this.results.legacyRAG[i];
      
      const speedup = rag.avgTime > 0 && simple.avgTime > 0 ? 
        (rag.avgTime / simple.avgTime).toFixed(2) + 'x' : 'N/A';
      
      console.log(`   "${simple.query.substring(0, 30)}..."`);
      console.log(`     Simple: ${simple.avgTime}ms (${Math.round(simple.successRate * 100)}% success)`);
      console.log(`     RAG: ${rag.avgTime}ms (${Math.round(rag.successRate * 100)}% success)`);
      console.log(`     Speedup: ${speedup}\n`);
    }

    // Recommendations
    console.log('💡 Recommendations:');
    
    if (typeof overallSpeedup === 'number' && overallSpeedup > 1.5) {
      console.log('   ✅ Simple Knowledge Base shows significant performance improvement');
      console.log('   ✅ Ready for production deployment as primary system');
    } else if (typeof overallSpeedup === 'number' && overallSpeedup > 1.0) {
      console.log('   ⚡ Simple Knowledge Base shows moderate performance improvement');
      console.log('   ✅ Suitable for production deployment');
    } else if (simpleSuccess > ragSuccess + 0.1) {
      console.log('   🎯 Simple Knowledge Base shows better reliability');
      console.log('   ⚠️ Consider reliability benefits vs performance trade-offs');
    } else {
      console.log('   ⚠️ Performance results are mixed');
      console.log('   📝 Consider further optimization or A/B testing');
    }

    if (simpleSuccess >= 0.9) {
      console.log('   ✅ Simple Knowledge Base shows excellent reliability');
    } else if (simpleSuccess >= 0.8) {
      console.log('   ⚡ Simple Knowledge Base shows good reliability');
    } else {
      console.log('   ⚠️ Simple Knowledge Base reliability needs improvement');
    }

    // Store summary
    this.results.comparison = {
      simpleKnowledgeAvg: Math.round(simpleAvg),
      legacyRAGAvg: Math.round(ragAvg),
      overallSpeedup: overallSpeedup,
      simpleSuccessRate: Math.round(simpleSuccess * 100),
      ragSuccessRate: Math.round(ragSuccess * 100),
      timestamp: new Date().toISOString()
    };
  }

  saveResults() {
    const fs = require('fs');
    const filename = `performance-comparison-${Date.now()}.json`;
    fs.writeFileSync(filename, JSON.stringify(this.results, null, 2));
    console.log(`\n💾 Detailed results saved to: ${filename}`);
  }
}

// Run the comparison if this file is executed directly
if (require.main === module) {
  const comparison = new PerformanceComparison();
  comparison.runComparison().then(() => {
    comparison.saveResults();
    process.exit(0);
  }).catch((error) => {
    console.error('Performance comparison failed:', error);
    process.exit(1);
  });
}

module.exports = PerformanceComparison;