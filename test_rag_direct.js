import axios from 'axios';

async function testRAGDirect() {
    try {
        console.log('Testing RAG service directly with "Hi there"...\n');
        
        const response = await axios.post('http://localhost:8000/ask', {
            query: "Hi there",
            reasoning_level: "surface"
        });

        console.log('=== RAG RESPONSE ===');
        console.log('Success:', response.data.success);
        console.log('Answer:', response.data.data?.answer);
        console.log('Reasoning Level:', response.data.data?.reasoning_level);
        console.log('Confidence:', response.data.data?.confidence);
        console.log('\n=== FULL RESPONSE ===');
        console.log(JSON.stringify(response.data, null, 2));
        
    } catch (error) {
        console.error('Error:', error.response?.data || error.message);
    }
}

testRAGDirect();