/**
 * Test Script for LLM-Centric Advisor Integration
 * Tests the new LLM-Centric advisor endpoints and functionality
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3001';
const LLM_ADVISOR_URL = `${BASE_URL}/api/llm-advisor`;

// Test data
const testSessionId = `test_session_${Date.now()}`;
const testUserId = 'test_user_123';

async function testLLMCentricIntegration() {
  console.log('🚀 Testing LLM-Centric Advisor Integration\n');

  try {
    // Test 1: Health Check
    console.log('1. Testing Health Check...');
    const healthResponse = await axios.get(`${LLM_ADVISOR_URL}/health`);
    console.log('✅ Health Check:', healthResponse.data);
    console.log('');

    // Test 2: Basic Chat
    console.log('2. Testing Basic Chat...');
    const chatResponse = await axios.post(`${LLM_ADVISOR_URL}/chat`, {
      message: 'What are the prerequisites for CS25100?',
      userId: testUserId,
      sessionId: testSessionId,
      includeReasoning: true
    });
    console.log('✅ Chat Response:', {
      success: chatResponse.data.success,
      hasContent: !!chatResponse.data.data?.content,
      hasFollowUps: chatResponse.data.data?.followUpQuestions?.length > 0,
      hasActionItems: chatResponse.data.data?.actionItems?.length > 0,
      confidence: chatResponse.data.data?.confidence
    });
    console.log('Content Preview:', chatResponse.data.data?.content?.substring(0, 100) + '...');
    console.log('');

    // Test 3: Session Context
    console.log('3. Testing Session Context...');
    const contextResponse = await axios.get(`${LLM_ADVISOR_URL}/session/${testSessionId}/context`);
    console.log('✅ Session Context:', contextResponse.data);
    console.log('');

    // Test 4: Conversation History
    console.log('4. Testing Conversation History...');
    const historyResponse = await axios.get(`${LLM_ADVISOR_URL}/session/${testSessionId}/history?limit=5`);
    console.log('✅ Conversation History:', {
      totalMessages: historyResponse.data.data?.totalMessages,
      historyLength: historyResponse.data.data?.history?.length
    });
    console.log('');

    // Test 5: Follow-up Chat
    console.log('5. Testing Follow-up Chat...');
    const followUpResponse = await axios.post(`${LLM_ADVISOR_URL}/chat`, {
      message: 'What courses should I take next semester?',
      userId: testUserId,
      sessionId: testSessionId,
      chatHistory: [
        {
          user: 'What are the prerequisites for CS25100?',
          ai: chatResponse.data.data?.content || 'Previous response',
          timestamp: new Date().toISOString()
        }
      ]
    });
    console.log('✅ Follow-up Response:', {
      success: followUpResponse.data.success,
      hasContent: !!followUpResponse.data.data?.content,
      personalization: followUpResponse.data.data?.personalization
    });
    console.log('Content Preview:', followUpResponse.data.data?.content?.substring(0, 100) + '...');
    console.log('');

    // Test 6: Feedback Submission
    console.log('6. Testing Feedback Submission...');
    const feedbackResponse = await axios.post(`${LLM_ADVISOR_URL}/feedback`, {
      sessionId: testSessionId,
      messageId: 'test_message_123',
      helpful: true,
      feedback: 'Great response!',
      rating: 5
    });
    console.log('✅ Feedback Submitted:', feedbackResponse.data);
    console.log('');

    // Test 7: Session Clear
    console.log('7. Testing Session Clear...');
    const clearResponse = await axios.delete(`${LLM_ADVISOR_URL}/session/${testSessionId}`);
    console.log('✅ Session Cleared:', clearResponse.data);
    console.log('');

    console.log('🎉 All tests completed successfully!');
    console.log('\n📊 Integration Summary:');
    console.log('- ✅ Health check working');
    console.log('- ✅ Chat functionality working');
    console.log('- ✅ Session management working');
    console.log('- ✅ Conversation history working');
    console.log('- ✅ Follow-up conversations working');
    console.log('- ✅ Feedback system working');
    console.log('- ✅ Session cleanup working');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    
    if (error.response?.status === 404) {
      console.log('\n💡 Make sure the backend server is running on port 3001');
      console.log('   Run: cd backend && npm start');
    }
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Make sure the backend server is running');
      console.log('   Run: cd backend && npm start');
    }
  }
}

// Test specific endpoint
async function testSpecificEndpoint(endpoint, method = 'GET', data = null) {
  try {
    console.log(`Testing ${method} ${endpoint}...`);
    
    const config = {
      method,
      url: `${LLM_ADVISOR_URL}${endpoint}`,
      data
    };
    
    const response = await axios(config);
    console.log('✅ Response:', response.data);
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

// Run tests
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.length > 0) {
    // Test specific endpoint
    const endpoint = args[0];
    const method = args[1] || 'GET';
    const data = args[2] ? JSON.parse(args[2]) : null;
    
    testSpecificEndpoint(endpoint, method, data);
  } else {
    // Run all tests
    testLLMCentricIntegration();
  }
}

module.exports = {
  testLLMCentricIntegration,
  testSpecificEndpoint
};

