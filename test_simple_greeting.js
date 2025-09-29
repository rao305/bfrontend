import axios from 'axios';

async function testSimpleGreeting() {
    try {
        console.log('Testing simple greeting "Hi there" to BoilerAI...\n');
        
        const response = await axios.post('http://localhost:5001/api/advisor/chat', {
            question: "Hi there",
            userId: "test_user"
        }, {
            headers: {
                'Content-Type': 'application/json',
                'X-LLM-Provider': 'openai',
                'X-LLM-Api-Key': 'dummy-key-for-greeting-test'
            }
        });

        console.log('=== RESPONSE RECEIVED ===');
        console.log('Success:', response.data.success);
        console.log('Type:', response.data.data?.type);
        console.log('Content (first 500 chars):');
        console.log(response.data.data?.content?.substring(0, 500) + '...');
        console.log('\n=== FULL RESPONSE FOR ANALYSIS ===');
        console.log(JSON.stringify(response.data, null, 2));
        
    } catch (error) {
        console.error('Error:', error.response?.data || error.message);
    }
}

testSimpleGreeting();