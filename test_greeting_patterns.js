// Test the greeting pattern matching

function isSimpleGreeting(query) {
    const normalizedQuery = query.trim().toLowerCase();
    const greetingPatterns = [
      /^(hi|hello|hey)(\s+there)?[\s!]*$/,
      /^(good\s+(morning|afternoon|evening))[\s!]*$/,
      /^(what's up|whats up|sup)[\s!]*$/,
      /^(howdy)[\s!]*$/,
      /^(greetings?)[\s!]*$/
    ];
    
    return greetingPatterns.some(pattern => pattern.test(normalizedQuery));
}

const testQueries = ["Hi there", "Hi", "Hello", "Hey", "Good morning", "Howdy", "Hi there!!!", "hello world"];

testQueries.forEach(query => {
    console.log(`"${query}": ${isSimpleGreeting(query)}`);
});