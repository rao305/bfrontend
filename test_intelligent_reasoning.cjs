const axios = require('axios');

/**
 * Test script for the new Intelligent Reasoning Engine
 * Tests the AI agent heartbeat loop: Input → Model → Tool → Result → Model → Output
 */

const BASE_URL = 'http://localhost:5002';

// Test queries of varying complexity
const testQueries = [
  {
    name: 'Simple Greeting',
    query: 'Hi there!',
    expectedBehavior: 'Should respond conversationally without complex reasoning'
  },
  {
    name: 'Course Information',
    query: 'Tell me about CS 180',
    expectedBehavior: 'Should use knowledge lookup tool and provide course details'
  },
  {
    name: 'Complex Academic Planning',
    query: 'I want to specialize in machine learning. What courses should I take and in what order, considering I\'ve already completed CS 180 and Math 161?',
    expectedBehavior: 'Should trigger deep thinking, use multiple tools, and provide comprehensive guidance'
  },
  {
    name: 'Track Comparison',
    query: 'Compare Machine Intelligence and Software Engineering tracks - which would be better for someone interested in AI research?',
    expectedBehavior: 'Should require deep analysis and synthesis of multiple data sources'
  },
  {
    name: 'Prerequisite Chain',
    query: 'What math courses do I need for computer science and when should I take them?',
    expectedBehavior: 'Should analyze prerequisites and provide sequencing advice'
  }
];

async function testIntelligentReasoning() {
  console.log('🧠 Testing Intelligent Reasoning Engine\n');
  console.log('Testing the Agent Heartbeat Loop: Input → Model → Tool → Result → Model → Output\n');

  // Use proper header format for LLM configuration
  const headers = {
    'Content-Type': 'application/json',
    'X-LLM-Provider': 'gemini',
    'X-LLM-Api-Key': process.env.GEMINI_API_KEY || 'test_key_placeholder', // Use environment variable or replace with actual key
    'X-LLM-Model': 'gemini-1.5-flash'
  };

  for (let i = 0; i < testQueries.length; i++) {
    const test = testQueries[i];
    
    console.log(`\n📝 Test ${i + 1}: ${test.name}`);
    console.log(`Query: "${test.query}"`);
    console.log(`Expected: ${test.expectedBehavior}`);
    console.log('─'.repeat(60));

    try {
      const startTime = Date.now();
      
      const response = await axios.post(`${BASE_URL}/api/advisor/chat`, {
        message: test.query,
        profile: null
      }, { headers });

      const endTime = Date.now();
      const processingTime = endTime - startTime;

      if (response.data && response.data.success) {
        const data = response.data.data;
        
        console.log('✅ Response received successfully');
        console.log(`⏱️  Processing time: ${processingTime}ms`);
        
        // Analyze response structure for intelligent reasoning indicators
        if (data.metadata) {
          console.log(`🔍 Response type: ${data.metadata.responseType}`);
          console.log(`🎯 Confidence: ${data.confidence || 'N/A'}`);
          console.log(`📊 Complexity: ${data.metadata.complexityLevel || 'N/A'}`);
          console.log(`🛠️  Data sources: ${data.metadata.dataSources?.length || 0}`);
          console.log(`🧠 Reasoning steps: ${data.metadata.reasoningSteps || 0}`);
          console.log(`⚡ Processing time: ${data.metadata.processingTime || 0}ms`);
          
          // Check if intelligent reasoning was used
          if (data.metadata.responseType === 'intelligent_reasoning') {
            console.log('🎉 INTELLIGENT REASONING DETECTED!');
            console.log(`   → Tools used: ${data.metadata.dataSources?.join(', ') || 'None'}`);
            console.log(`   → Reasoning quality: ${data.metadata.quality || 'Unknown'}`);
          } else {
            console.log('⚠️  Fallback system used (original knowledge base)');
          }
        }
        
        // Show response preview
        console.log(`\n💬 Response preview:`);
        console.log(`"${data.response?.substring(0, 200)}${data.response?.length > 200 ? '...' : ''}"`);
        
        // Show follow-up questions if provided
        if (data.followUpQuestions && data.followUpQuestions.length > 0) {
          console.log(`\n❓ Follow-up questions: ${data.followUpQuestions.length}`);
          data.followUpQuestions.forEach((q, idx) => {
            console.log(`   ${idx + 1}. ${q}`);
          });
        }

      } else {
        console.log('❌ No successful response received');
        console.log(`Response:`, response.data);
      }

    } catch (error) {
      console.log('💥 Test failed with error:');
      console.log(`   ${error.message}`);
      if (error.response) {
        console.log(`   Status: ${error.response.status}`);
        console.log(`   Response: ${JSON.stringify(error.response.data, null, 2)}`);
      }
    }

    console.log('\n');
  }
}

async function checkSystemStatus() {
  try {
    console.log('🔍 Checking system status...');
    
    const response = await axios.get(`${BASE_URL}/api/monitoring/status`);
    
    if (response.data) {
      console.log('✅ Backend is running');
      console.log(`📊 System status: ${JSON.stringify(response.data, null, 2)}`);
    }
  } catch (error) {
    console.log('❌ Backend status check failed:', error.message);
    console.log('Make sure the backend is running on port 5002');
  }
}

// Run the tests
async function runTests() {
  await checkSystemStatus();
  await testIntelligentReasoning();
  
  console.log('\n🎯 Test Summary:');
  console.log('─'.repeat(60));
  console.log('Look for these indicators of successful intelligent reasoning:');
  console.log('✅ Response type: "intelligent_reasoning"');
  console.log('✅ Reasoning steps > 0');
  console.log('✅ Data sources > 0');
  console.log('✅ Confidence scores');
  console.log('✅ Processing time metrics');
  console.log('✅ Quality indicators');
  console.log('\nIf you see fallback responses, check:');
  console.log('• API key configuration');
  console.log('• Server logs for errors');
  console.log('• Network connectivity');
}

// Check if we're running this directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { testIntelligentReasoning, checkSystemStatus };