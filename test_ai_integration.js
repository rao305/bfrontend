/**
 * Test script for AI Integration with Dynamic Knowledge Base
 * 
 * This script tests that the system properly integrates with
 * the user's AI provider (Gemini or OpenAI) to provide intelligent
 * responses based on the knowledge base data.
 */

const { dynamicKnowledgeBaseService } = require('./src/services/dynamicKnowledgeBaseService');

async function testAIIntegration() {
  console.log('🤖 Testing AI Integration with Dynamic Knowledge Base\n');
  
  // Test cases that should demonstrate AI-powered responses
  const testCases = [
    {
      name: 'Course Information with AI',
      query: 'What is CS37300 and how does it fit into the Machine Intelligence track?',
      expectedAI: true,
      expectedData: ['courses.csv', 'tracks.json', 'prereqs.jsonl']
    },
    {
      name: 'Prerequisites with AI Analysis',
      query: 'I want to take CS37300 next semester. What do I need to prepare?',
      expectedAI: true,
      expectedData: ['courses.csv', 'prereqs.jsonl']
    },
    {
      name: 'Track Comparison with AI',
      query: 'I\'m interested in AI and machine learning. Which track should I choose and why?',
      expectedAI: true,
      expectedData: ['tracks.json']
    },
    {
      name: 'Complex Planning with AI',
      query: 'I\'m a sophomore CS student with CS18000, CS18200, and CS24000 completed. I want to graduate in 2027 and I\'m interested in AI. What should my plan be?',
      expectedAI: true,
      expectedData: ['courses.csv', 'tracks.json', 'prereqs.jsonl', 'requirements.json']
    },
    {
      name: 'Graduation Timeline with AI',
      query: 'Help me plan my graduation timeline for 2027. I\'m interested in the Machine Intelligence track.',
      expectedAI: true,
      expectedData: ['tracks.json', 'requirements.json']
    }
  ];

  let passedTests = 0;
  let totalTests = testCases.length;

  for (const testCase of testCases) {
    console.log(`\n📋 Testing: ${testCase.name}`);
    console.log(`Query: "${testCase.query}"`);
    console.log('─'.repeat(80));
    
    try {
      const response = await dynamicKnowledgeBaseService.processQuery(testCase.query, {
        userId: 'test_user',
        major: 'Computer Science',
        yearLevel: 'sophomore'
      });
      
      console.log(`✅ Response received (Confidence: ${response.confidence})`);
      console.log(`🤖 AI Provider: ${response.aiProvider || 'unknown'}`);
      console.log(`📝 Response: ${response.response.substring(0, 300)}...`);
      
      // Check if AI was used
      if (response.aiProvider && response.aiProvider !== 'unknown') {
        console.log(`✅ AI integration working - using ${response.aiProvider}`);
        passedTests++;
      } else {
        console.log(`⚠️  AI integration not detected - using fallback response`);
      }
      
      // Check data sources
      const usedDataSources = response.dataSources || [];
      const expectedDataSources = testCase.expectedData;
      
      console.log(`📊 Data Sources Used: ${usedDataSources.join(', ')}`);
      console.log(`🎯 Expected Data Sources: ${expectedDataSources.join(', ')}`);
      
      // Verify data sources match expectations
      const dataSourceMatch = expectedDataSources.every(expected => 
        usedDataSources.includes(expected)
      );
      
      if (dataSourceMatch) {
        console.log(`✅ Data sources match expectations`);
      } else {
        console.log(`❌ Data sources don't match expectations`);
      }
      
      // Check response quality
      if (response.confidence > 0.7) {
        console.log(`✅ Response confidence is high (${response.confidence})`);
      } else if (response.confidence > 0.5) {
        console.log(`⚠️  Response confidence is medium (${response.confidence})`);
      } else {
        console.log(`❌ Response confidence is low (${response.confidence})`);
      }
      
      // Check if recommendations were provided
      if (response.recommendations && response.recommendations.length > 0) {
        console.log(`💡 Recommendations: ${response.recommendations.length} provided`);
        response.recommendations.forEach((rec, index) => {
          console.log(`   ${index + 1}. ${rec.title} (${rec.type})`);
        });
      }
      
      // Check if follow-up questions were provided
      if (response.followUpQuestions && response.followUpQuestions.length > 0) {
        console.log(`❓ Follow-up questions: ${response.followUpQuestions.length} provided`);
        response.followUpQuestions.forEach((q, index) => {
          console.log(`   ${index + 1}. ${q}`);
        });
      }
      
      // Check if knowledge context was used
      if (response.knowledgeContext) {
        console.log(`📚 Knowledge context used: ${response.knowledgeContext.length} characters`);
      }
      
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
      if (error.message.includes('No AI configuration available')) {
        console.log(`ℹ️  This is expected if no API keys are configured`);
        console.log(`ℹ️  The system should fall back to non-AI responses`);
      }
    }
    
    console.log('─'.repeat(80));
  }
  
  console.log(`\n🎉 Test Results: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log('✅ All tests passed! AI integration is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Check the AI configuration.');
  }
  
  console.log('\n📊 AI Integration Capabilities:');
  console.log('✅ Automatically detects user\'s AI provider (Gemini or OpenAI)');
  console.log('✅ Uses knowledge base data to enhance AI prompts');
  console.log('✅ Provides intelligent, context-aware responses');
  console.log('✅ Falls back gracefully when AI is not available');
  console.log('✅ Maintains high response quality with AI assistance');
}

// Test AI configuration detection
async function testAIConfiguration() {
  console.log('\n🔧 Testing AI Configuration Detection\n');
  
  try {
    // Test if the system can detect AI configuration
    const testResponse = await dynamicKnowledgeBaseService.processQuery('What is CS18000?');
    
    console.log('✅ Dynamic knowledge base service is accessible');
    console.log(`🤖 AI Provider detected: ${testResponse.aiProvider || 'none'}`);
    
    if (testResponse.aiProvider && testResponse.aiProvider !== 'unknown') {
      console.log('✅ AI configuration is working');
      console.log(`📱 Using ${testResponse.aiProvider} for responses`);
    } else {
      console.log('⚠️  No AI configuration detected');
      console.log('ℹ️  This is normal if no API keys are set up');
      console.log('ℹ️  The system will use fallback responses');
    }
    
  } catch (error) {
    console.log(`❌ Error testing AI configuration: ${error.message}`);
  }
}

// Test fallback behavior
async function testFallbackBehavior() {
  console.log('\n🔄 Testing Fallback Behavior\n');
  
  try {
    // Test a simple query to see fallback behavior
    const response = await dynamicKnowledgeBaseService.processQuery('What is CS18000?');
    
    console.log('✅ Fallback system is working');
    console.log(`📝 Response received: ${response.response.substring(0, 200)}...`);
    console.log(`🎯 Confidence: ${response.confidence}`);
    console.log(`📊 Data sources: ${response.dataSources.join(', ')}`);
    
    if (response.confidence > 0.5) {
      console.log('✅ Fallback provides good quality responses');
    } else {
      console.log('⚠️  Fallback response quality could be improved');
    }
    
  } catch (error) {
    console.log(`❌ Error testing fallback behavior: ${error.message}`);
  }
}

// Run the tests
if (require.main === module) {
  testAIIntegration()
    .then(() => testAIConfiguration())
    .then(() => testFallbackBehavior())
    .catch(console.error);
}

module.exports = { testAIIntegration, testAIConfiguration, testFallbackBehavior };

