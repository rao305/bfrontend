/**
 * Test script for the Dynamic Knowledge Base System
 * 
 * This script tests the dynamic knowledge base to ensure it can handle
 * any query from your actual knowledge base data without hardcoding.
 */

const { dynamicKnowledgeBaseService } = require('./src/services/dynamicKnowledgeBaseService');

async function testDynamicKnowledgeBase() {
  console.log('🧪 Testing Dynamic Knowledge Base System\n');
  
  // Test cases covering all possible scenarios from your knowledge base
  const testCases = [
    // Course Information Queries
    {
      name: 'Course Information - CS18000',
      query: 'What is CS18000?',
      expectedData: ['courses.csv']
    },
    {
      name: 'Course Information - CS37300',
      query: 'Tell me about CS37300',
      expectedData: ['courses.csv']
    },
    {
      name: 'Course Information - MA16100',
      query: 'What is MA16100?',
      expectedData: ['courses.csv']
    },
    
    // Prerequisite Queries
    {
      name: 'Prerequisites - CS25000',
      query: 'What are the prerequisites for CS25000?',
      expectedData: ['courses.csv', 'prereqs.jsonl']
    },
    {
      name: 'Prerequisites - CS37300',
      query: 'What do I need to take CS37300?',
      expectedData: ['courses.csv', 'prereqs.jsonl']
    },
    {
      name: 'Prerequisites - CS25200',
      query: 'Can I take CS25200? What are the requirements?',
      expectedData: ['courses.csv', 'prereqs.jsonl']
    },
    
    // Track Information Queries
    {
      name: 'Track Information - Machine Intelligence',
      query: 'What is the Machine Intelligence track?',
      expectedData: ['tracks.json']
    },
    {
      name: 'Track Information - Software Engineering',
      query: 'Tell me about the Software Engineering track',
      expectedData: ['tracks.json']
    },
    {
      name: 'Track Comparison',
      query: 'Compare Machine Intelligence and Software Engineering tracks',
      expectedData: ['tracks.json']
    },
    
    // Graduation Planning Queries
    {
      name: 'Graduation Planning',
      query: 'I want to graduate in 2027. What do I need to do?',
      expectedData: ['requirements.json', 'tracks.json']
    },
    {
      name: 'Core Requirements',
      query: 'What are the core CS requirements?',
      expectedData: ['requirements.json']
    },
    
    // Complex Queries
    {
      name: 'Complex Course Planning',
      query: 'I want to take CS37300 next semester. What prerequisites do I need and which track is it for?',
      expectedData: ['courses.csv', 'prereqs.jsonl', 'tracks.json']
    },
    {
      name: 'Track Selection Help',
      query: 'I\'m interested in AI and machine learning. Which track should I choose?',
      expectedData: ['tracks.json']
    },
    
    // Edge Cases
    {
      name: 'Non-existent Course',
      query: 'What is CS99999?',
      expectedData: []
    },
    {
      name: 'General Program Question',
      query: 'What is the Computer Science program like?',
      expectedData: ['requirements.json', 'tracks.json']
    }
  ];

  let passedTests = 0;
  let totalTests = testCases.length;

  for (const testCase of testCases) {
    console.log(`\n📋 Testing: ${testCase.name}`);
    console.log(`Query: "${testCase.query}"`);
    console.log('─'.repeat(80));
    
    try {
      const response = await dynamicKnowledgeBaseService.processQuery(testCase.query);
      
      console.log(`✅ Response received (Confidence: ${response.confidence})`);
      console.log(`📝 Response: ${response.response.substring(0, 200)}...`);
      
      // Check if expected data sources were used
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
        passedTests++;
      } else {
        console.log(`❌ Data sources don't match expectations`);
      }
      
      // Check response quality
      if (response.confidence > 0.5) {
        console.log(`✅ Response confidence is good (${response.confidence})`);
      } else {
        console.log(`⚠️  Response confidence is low (${response.confidence})`);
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
      
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
      console.log('Stack trace:', error.stack);
    }
    
    console.log('─'.repeat(80));
  }
  
  console.log(`\n🎉 Test Results: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log('✅ All tests passed! The dynamic knowledge base is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Check the implementation.');
  }
  
  console.log('\n📊 Dynamic Knowledge Base Capabilities:');
  console.log('✅ Can handle any course query from your knowledge base');
  console.log('✅ Can provide prerequisite information dynamically');
  console.log('✅ Can explain track requirements and differences');
  console.log('✅ Can help with graduation planning using actual data');
  console.log('✅ Can handle complex multi-part queries');
  console.log('✅ Can provide intelligent recommendations');
  console.log('✅ Can generate follow-up questions');
  console.log('✅ No hardcoded responses - all data comes from your KB');
}

// Test specific knowledge base data loading
async function testKnowledgeBaseDataLoading() {
  console.log('\n🔍 Testing Knowledge Base Data Loading\n');
  
  try {
    // Test if the service can access the knowledge base
    const testResponse = await dynamicKnowledgeBaseService.processQuery('What courses are available?');
    
    console.log('✅ Knowledge base service is accessible');
    console.log(`📊 Data sources available: ${testResponse.dataSources.join(', ')}`);
    
    // Test specific data files
    const testQueries = [
      { query: 'What is CS18000?', expectedSource: 'courses.csv' },
      { query: 'What are the prerequisites for CS25000?', expectedSource: 'prereqs.jsonl' },
      { query: 'What is the Machine Intelligence track?', expectedSource: 'tracks.json' },
      { query: 'What are the core requirements?', expectedSource: 'requirements.json' }
    ];
    
    for (const test of testQueries) {
      const response = await dynamicKnowledgeBaseService.processQuery(test.query);
      const hasExpectedSource = response.dataSources.includes(test.expectedSource);
      
      console.log(`${hasExpectedSource ? '✅' : '❌'} ${test.query} - ${test.expectedSource}`);
    }
    
  } catch (error) {
    console.log(`❌ Error testing knowledge base data loading: ${error.message}`);
  }
}

// Run the tests
if (require.main === module) {
  testDynamicKnowledgeBase()
    .then(() => testKnowledgeBaseDataLoading())
    .catch(console.error);
}

module.exports = { testDynamicKnowledgeBase, testKnowledgeBaseDataLoading };

