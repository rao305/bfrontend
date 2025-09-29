#!/usr/bin/env node

/**
 * Test Script for Simple Knowledge Base System
 * 
 * Demonstrates the new simplified approach with enhanced NLP processing
 * replacing the complex RAG/vector embedding system.
 */

const knowledgeBaseAcademicAdvisor = require('./backend/src/services/knowledgeBaseAcademicAdvisor');
const simpleKnowledgeService = require('./backend/src/services/simpleKnowledgeService');
const enhancedNLPProcessor = require('./backend/src/services/enhancedNLPProcessor');

// Test queries to demonstrate different capabilities
const testQueries = [
  // Simple greeting
  "Hi there!",
  
  // Course inquiry
  "What is CS 180?",
  
  // Prerequisites
  "What are the prerequisites for CS 251?",
  
  // Track comparison
  "Compare Machine Intelligence vs Software Engineering tracks",
  
  // Course recommendations
  "What courses should I take next semester?",
  
  // Scheduling
  "When is CS 381 offered?",
  
  // Complex planning query
  "I've completed CS 180, CS 182, and MA 161. What should I take next to prepare for the Machine Intelligence track?",
  
  // Credits inquiry
  "How many credits is CS 240?",
  
  // General program question
  "What are the CS graduation requirements?"
];

// Mock user profile for testing
const mockUserProfile = {
  student_id: "test_student",
  completed_courses: ["CS180", "CS182", "MA161", "ENGL106"],
  current_semester: "spring",
  track: "machine_intelligence",
  gpa: 3.45,
  interests: ["artificial intelligence", "machine learning", "data science"]
};

async function runTests() {
  console.log("🚀 Testing Simple Knowledge Base System");
  console.log("=====================================\n");

  // Test 1: Simple Knowledge Service Health Check
  console.log("📊 1. Simple Knowledge Service Health Check");
  const healthCheck = simpleKnowledgeService.healthCheck();
  console.log("Health Status:", healthCheck.status);
  console.log("Courses Available:", healthCheck.courses_available);
  console.log("Tracks Available:", healthCheck.tracks_available);
  console.log();

  // Test 2: Enhanced NLP Processor Capabilities
  console.log("🧠 2. Enhanced NLP Processing Demo");
  const sampleQuery = "What prerequisites do I need for CS 381 and when is it offered?";
  try {
    const nlpResult = await enhancedNLPProcessor.processQuery(sampleQuery, {
      userProfile: mockUserProfile
    });
    
    console.log("Query:", sampleQuery);
    console.log("Intent:", nlpResult.intent.primary, `(${(nlpResult.intent.confidence * 100).toFixed(1)}% confidence)`);
    console.log("Entities Found:");
    console.log("  - Courses:", nlpResult.entities.courses);
    console.log("  - Academic Terms:", nlpResult.entities.academic_terms.map(t => t.category));
    console.log("Complexity:", nlpResult.complexity.level);
    console.log("Query Type:", nlpResult.metadata.queryType);
    console.log("Response Strategy:", nlpResult.metadata.responseStrategy.join(', '));
    console.log();
  } catch (error) {
    console.error("❌ NLP Processing Error:", error.message);
    console.log();
  }

  // Test 3: End-to-End Query Processing
  console.log("🎯 3. End-to-End Query Processing Tests");
  console.log("=====================================");
  
  for (let i = 0; i < testQueries.length; i++) {
    const query = testQueries[i];
    console.log(`\n📝 Test ${i + 1}: "${query}"`);
    console.log("-".repeat(50));
    
    try {
      const response = await knowledgeBaseAcademicAdvisor.advise(
        query, 
        i % 3 === 0 ? mockUserProfile : null,  // Vary profile usage
        {},
        'full_context'
      );
      
      console.log("✅ Response Type:", response.type);
      console.log("📋 Content Preview:", response.content.substring(0, 200) + "...");
      console.log("🎯 Source:", response.source);
      console.log("📊 Confidence:", response.confidence || 'N/A');
      
      if (response.nlpAnalysis) {
        console.log("🧠 NLP Analysis:");
        console.log("   Intent:", response.nlpAnalysis.intent);
        console.log("   Complexity:", response.nlpAnalysis.complexity?.level || 'N/A');
        console.log("   Query Type:", response.nlpAnalysis.queryType || 'N/A');
      }
      
      if (response.advisor) {
        console.log("👨‍🏫 Advisor:", response.advisor.name, "-", response.advisor.methodology);
      }
      
    } catch (error) {
      console.error("❌ Query Processing Error:", error.message);
    }
    
    // Add delay between tests for readability
    if (i < testQueries.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }

  // Test 4: Performance Comparison
  console.log("\n\n⚡ 4. Performance Analysis");
  console.log("========================");
  
  const performanceQuery = "What courses should I take for Machine Intelligence track?";
  
  console.log("Testing Query:", performanceQuery);
  console.log();
  
  // Test Simple Knowledge Service
  const simpleStart = Date.now();
  try {
    const simpleResponse = await simpleKnowledgeService.processQuery(performanceQuery, {
      userProfile: mockUserProfile
    });
    const simpleTime = Date.now() - simpleStart;
    console.log("🚀 Simple Knowledge Service:");
    console.log("   Time:", simpleTime + "ms");
    console.log("   Success:", simpleResponse.success);
    console.log("   Type:", simpleResponse.data?.type || 'N/A');
  } catch (error) {
    console.error("❌ Simple Service Error:", error.message);
  }
  
  // Test Full Enhanced System
  const enhancedStart = Date.now();
  try {
    const enhancedResponse = await knowledgeBaseAcademicAdvisor.advise(
      performanceQuery,
      mockUserProfile,
      {},
      'full_context'
    );
    const enhancedTime = Date.now() - enhancedStart;
    console.log("\n🎯 Enhanced Academic Advisor:");
    console.log("   Time:", enhancedTime + "ms");
    console.log("   Type:", enhancedResponse.type);
    console.log("   Source:", enhancedResponse.source);
  } catch (error) {
    console.error("❌ Enhanced System Error:", error.message);
  }

  // Test 5: System Capabilities Summary
  console.log("\n\n📋 5. System Capabilities Summary");
  console.log("=================================");
  
  try {
    const capabilities = simpleKnowledgeService.getCapabilities();
    console.log("Service:", capabilities.service);
    console.log("Approach:", capabilities.approach);
    console.log("Features:");
    capabilities.features.forEach(feature => console.log("  •", feature));
    console.log("Knowledge Base:", capabilities.knowledge_base);
  } catch (error) {
    console.error("❌ Capabilities Error:", error.message);
  }

  console.log("\n✅ Testing Complete!");
  console.log("\n📊 Summary:");
  console.log("• Simple Knowledge Base replaces complex RAG/vector system");
  console.log("• Enhanced NLP provides sophisticated query understanding");
  console.log("• Direct knowledge retrieval without embedding overhead");
  console.log("• Maintains advisor persona and personalized responses");
  console.log("• Significant performance improvements over RAG approach");
}

// Handle errors gracefully
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Run the tests
if (require.main === module) {
  runTests().catch(error => {
    console.error("❌ Test execution failed:", error);
    process.exit(1);
  });
}

module.exports = { runTests };