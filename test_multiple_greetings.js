import axios from 'axios';

async function testGreeting(greeting) {
    try {
        console.log(`Testing: "${greeting}"`);
        
        const response = await axios.post('http://localhost:5001/api/advisor/chat', {
            question: greeting,
            userId: "test_user"
        }, {
            headers: {
                'Content-Type': 'application/json',
                'X-LLM-Provider': 'openai',
                'X-LLM-Api-Key': 'dummy-key-for-greeting-test'
            }
        });

        console.log(`  Response: "${response.data.data?.content}"`);
        console.log(`  Type: ${response.data.data?.type}`);
        console.log('');
        
    } catch (error) {
        console.error(`  Error: ${error.response?.data?.error || error.message}`);
    }
}

async function testAllGreetings() {
    const greetings = [
        "Hi there",
        "Hello",
        "Hey",
        "Hi",
        "Good morning",
        "Howdy",
        "What's CS core requirements?",  // Non-greeting should use RAG
        "Hi there!"
    ];

    for (const greeting of greetings) {
        await testGreeting(greeting);
    }
}

testAllGreetings();