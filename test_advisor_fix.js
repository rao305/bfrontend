import axios from 'axios';

async function testAdvisorEndpoint() {
  try {
    console.log('🧪 Testing Academic Advisor Endpoint...\n');

    // Test the enhanced academic advisor
    const response = await axios.post('http://localhost:5001/api/advisor/chat', {
      message: 'What prerequisites do I need for CS 381?',
      userId: 'test-user',
      sessionId: 'test-session'
    }, {
      headers: {
        'Content-Type': 'application/json',
        'X-LLM-Provider': 'gemini',
        'X-LLM-Api-Key': 'test-key',
        'X-LLM-Model': 'gemini-2.0-flash-exp'
      }
    });

    console.log('✅ Response received:');
    console.log('Status:', response.status);
    console.log('Success:', response.data.success);
    console.log('Type:', response.data.data?.type);
    console.log('Advisor Note:', response.data.data?.advisorNote);
    console.log('Has Advisor Info:', !!response.data.data?.advisor);
    
    if (response.data.data?.advisor) {
      console.log('Advisor Info:', response.data.data.advisor);
    }
    
    // Show first 200 characters of the response content
    if (response.data.data?.content) {
      console.log('Content Preview:', response.data.data.content.substring(0, 200) + '...');
    }

  } catch (error) {
    console.error('❌ Test failed:');
    console.error('Error:', error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Response:', error.response.data);
    }
  }
}

// Run the test
testAdvisorEndpoint();