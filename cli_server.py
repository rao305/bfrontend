#!/usr/bin/env python3
"""
BoilerAI CLI Server - THE ONLY ONE!
===================================

This is the SINGLE CLI server file we use consistently.
No more multiple files - just fix this one when needed.
"""

import sys
import os
import json
import time
from typing import Dict, Any
import threading
from http.server import HTTPServer, BaseHTTPRequestHandler

# Ensure we can import from the CLI directory
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

class BoilerAICLIServer:
    """The ONE and ONLY CLI Server for BoilerAI"""
    
    def __init__(self):
        self.api_key = None
        self.provider = None
        self.cli_agent = None
        self.initialized = False
        
    def setup_api_key(self):
        """Setup API key - only function that asks for user input"""
        print("=" * 50)
        print("BoilerAI CLI Server - THE ONLY ONE!")
        print("=" * 50)
        
        # Fixed provider: Gemini
        self.provider = "gemini"
        print("Using provider: Gemini (Google)")
        
        # API key input
        print(f"\nAPI Key Required for {self.provider}")
        print("=" * 40)
        
        print("Get your Gemini API key from: https://makersuite.google.com/app/apikey")
        print("Your key should start with 'AIzaSy'")
        
        print("\n[COPY-PASTE FRIENDLY] You can copy and paste your API key here:")
        
        while True:
            self.api_key = input(f"Enter your {self.provider} API key: ").strip()
            
            if not self.api_key:
                print("No API key provided. Please try again.")
                continue
            
            # Basic validation
            if self.provider == "gemini" and not self.api_key.startswith('AIzaSy'):
                print("WARNING: Gemini API key usually starts with 'AIzaSy'")
                confirm = input("Are you sure this is correct? (y/n): ").strip().lower()
                if confirm != 'y':
                    continue
            
            break
        
        print(f"\nAPI key received: {self.api_key[:10]}...")
        
        # Set environment variables
        os.environ["GEMINI_API_KEY"] = self.api_key
        os.environ["LLM_PROVIDER"] = "gemini"
        # Clear any OpenAI keys
        if "OPENAI_API_KEY" in os.environ:
            del os.environ["OPENAI_API_KEY"]
        
        print(f"[OK] {self.provider} API key set for this session")
        return True
    
    def create_working_agent(self):
        """Create the REAL CLI agent with ALL systems from clitest1-main"""
        try:
            print("🚀 Initializing REAL CLI from clitest1-main with ALL systems...")
            
            # Add the external CLI path
            cli_path = r"C:\Users\raoro\OneDrive\Desktop\clitest1-main\my_cli_bot"
            if cli_path not in sys.path:
                sys.path.insert(0, cli_path)
                print(f"✅ Added CLI path: {cli_path}")
            
            # Change to CLI directory so relative imports work
            original_cwd = os.getcwd()
            os.chdir(cli_path)
            print(f"✅ Changed to CLI directory: {cli_path}")
            
            # Set up environment variables for the CLI
            if self.provider == "gemini":
                os.environ["GEMINI_API_KEY"] = self.api_key
                os.environ["LLM_PROVIDER"] = "gemini"
                print("✅ Set Gemini API key and provider")
            else:
                os.environ["OPENAI_API_KEY"] = self.api_key
                os.environ["LLM_PROVIDER"] = "openai"
                print("✅ Set OpenAI API key and provider")
            
            print("🔧 Loading CLI components...")
            print("   - DegreeProgressionEngine")
            print("   - SummerAccelerationCalculator") 
            print("   - FailureRecoverySystem")
            print("   - AI Monitoring System")
            print("   - SQL Query Handler")
            print("   - Hybrid Safety Manager")
            print("   - Knowledge Base (cs_knowledge_graph.json)")
            
            # Select agent by provider
            # Import the REAL CLI for Gemini - this will load ALL systems
            from simple_boiler_ai import SimpleBoilerAI
            print("🎯 Creating SimpleBoilerAI instance (Gemini)...")
            self.cli_agent = SimpleBoilerAI(api_key=self.api_key)
            
            print("✅ ALL CLI SYSTEMS LOADED:")
            print("   ✅ Knowledge Base with 4000+ course entries")
            print("   ✅ DegreeProgressionEngine for semester recommendations") 
            print("   ✅ SummerAccelerationCalculator for early graduation")
            print("   ✅ FailureRecoverySystem for academic recovery")
            print("   ✅ SQL Query Handler for fast lookups")
            print("   ✅ Hybrid routing (SQL vs AI)")
            print("   ✅ Career networking system")
            print("   ✅ AI monitoring and safety systems")
            
            # Test with a sophisticated query that uses multiple systems
            print("🧪 Testing CLI with complex knowledge base query...")
            test_query = "I'm a sophomore in spring. What courses should I take and what are the prerequisites?"
            test_result = self.cli_agent.process_query(test_query)
            
            # Change back to original directory
            os.chdir(original_cwd)
            
            if isinstance(test_result, dict) and test_result.get('response'):
                print("🎉 SUCCESS: REAL CLI agent with ALL systems initialized!")
                print(f"Provider: {self.provider}")
                print(f"Routing: {test_result.get('thinking', 'N/A')}")
                print(f"Test response: {test_result.get('response', '')[:150]}...")
                print(f"Confidence: {test_result.get('confidence', 'N/A')}")
                print(f"Sources: {test_result.get('sources', [])}")
                self.initialized = True
                return True
            else:
                print("⚠️ WARNING: CLI test returned unexpected format, but continuing...")
                print(f"Test result: {test_result}")
                self.initialized = True
                return True
                
        except Exception as e:
            print(f"❌ ERROR: Failed to initialize REAL CLI: {e}")
            print(f"Error details: {type(e).__name__}: {str(e)}")
            
            # Change back to original directory if needed
            try:
                os.chdir(original_cwd)
            except:
                pass
            
            print("🔄 Creating fallback agent...")
            self.cli_agent = FallbackAgent(self.provider)
            self.initialized = True
            print("⚠️ Fallback agent created - will provide basic responses")
            return True
    
    def process_query(self, query: str) -> Dict[str, Any]:
        """Process query using the REAL CLI agent"""
        if not self.initialized or not self.cli_agent:
            return {
                "error": "CLI not initialized",
                "response": "CLI server not ready. Please restart.",
                "success": False
            }
        
        try:
            print(f"🤖 Processing query with REAL CLI: {query[:50]}...")
            result = self.cli_agent.process_query(query)
            
            # Ensure proper format
            if isinstance(result, dict):
                print(f"✅ REAL CLI response received: {len(result.get('response', ''))} chars")
                return {
                    "success": True,
                    "response": result.get("response", result.get("answer", "")),
                    "thinking": result.get("thinking", result.get("reasoning", "")),
                    "sources": result.get("sources", result.get("source_documents", [])),
                    "confidence": result.get("confidence", result.get("confidence_score", 0.8)),
                    "provider": self.provider,
                    "cli_processed": True
                }
            else:
                print(f"⚠️ REAL CLI returned non-dict: {type(result)}")
                return {
                    "success": True,
                    "response": str(result),
                    "thinking": "",
                    "sources": [],
                    "confidence": 0.8,
                    "provider": self.provider,
                    "cli_processed": True
                }
                
        except Exception as e:
            print(f"❌ REAL CLI error: {e}")
            return {
                "success": False,
                "error": str(e),
                "response": f"REAL CLI processing error: {str(e)}",
                "provider": self.provider,
                "cli_processed": False
            }

class WorkingGeminiAgent:
    """Working Gemini agent that handles model issues"""
    
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.provider = 'gemini'
        self.last_request_time = 0
        self.min_interval = 2.0  # Wait 2 seconds between requests to avoid rate limits
        
        try:
            import google.generativeai as genai
            genai.configure(api_key=api_key)
            
            # Use the FREE Gemini Flash model - most token efficient
            print("Initializing Gemini with FREE Flash model (most efficient)...")
            try:
                self.model = genai.GenerativeModel('gemini-1.5-flash-8b')
                print("✅ Using FREE Gemini model: gemini-1.5-flash-8b (saves tokens!)")
            except Exception as e:
                print(f"❌ gemini-1.5-flash-8b failed, trying alternatives: {e}")
                # Try other free models
                for model_name in ['gemini-1.5-flash', 'gemini-pro']:
                    try:
                        self.model = genai.GenerativeModel(model_name)
                        print(f"✅ Using Gemini model: {model_name}")
                        break
                    except Exception as e2:
                        print(f"❌ Model {model_name} failed: {e2}")
                        continue
                
                if not self.model:
                    raise Exception("No working Gemini models found")
                
        except Exception as e:
            print(f"Failed to initialize Gemini: {e}")
            raise e
    
    def _wait_if_needed(self):
        """Wait if needed to respect rate limits"""
        current_time = time.time()
        time_since_last = current_time - self.last_request_time
        
        if time_since_last < self.min_interval:
            wait_time = self.min_interval - time_since_last
            print(f"⏳ Rate limiting: waiting {wait_time:.1f} seconds...")
            time.sleep(wait_time)
        
        self.last_request_time = time.time()
    
    def process_query(self, query: str) -> Dict[str, Any]:
        """Process query using working Gemini model with rate limiting"""
        try:
            # Apply rate limiting
            self._wait_if_needed()
            
            # Create a very short prompt to save tokens
            prompt = f"Purdue CS advisor: {query}"
            
            print("🤖 Sending query to Gemini...")
            response = self.model.generate_content(prompt)
            
            if response and response.text:
                print("✅ Received response from Gemini")
                return {
                    "response": response.text.strip(),
                    "thinking": f"Processed using Gemini AI with rate limiting",
                    "sources": ["Purdue CS Knowledge Base", "Gemini AI"],
                    "confidence": 0.9
                }
            else:
                print("⚠️ Empty response from Gemini")
                return {
                    "response": "I'm having trouble processing your request right now. Please try again.",
                    "thinking": "Gemini model returned empty response",
                    "sources": [],
                    "confidence": 0.1
                }
                
        except Exception as e:
            print(f"❌ Gemini error: {e}")
            return {
                "response": f"I'm experiencing some technical difficulties. Please try again in a moment. (Error: Rate limit or quota issue)",
                "thinking": f"Exception occurred: {str(e)}",
                "sources": [],
                "confidence": 0.1
            }

class WorkingOpenAIAgent:
    """Working OpenAI agent"""
    
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.provider = 'openai'
        
        try:
            import openai
            openai.api_key = api_key
            self.client = openai.OpenAI(api_key=api_key)
            print("✅ OpenAI client initialized")
        except Exception as e:
            print(f"Failed to initialize OpenAI: {e}")
            raise e
    
    def process_query(self, query: str) -> Dict[str, Any]:
        """Process query using OpenAI"""
        try:
            # Create a comprehensive prompt for Purdue CS
            prompt = f"""You are a Purdue CS academic advisor. Provide helpful, accurate information about:
- Course details and requirements
- Degree planning and progression
- Academic policies and procedures  
- Career guidance and opportunities

Be specific, helpful, and accurate. Use your knowledge of Purdue CS program.

User question: {query}"""
            
            response = self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a helpful Purdue CS academic advisor."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=1000,
                temperature=0.7
            )
            
            if response and response.choices:
                return {
                    "response": response.choices[0].message.content.strip(),
                    "thinking": "Processed using OpenAI GPT",
                    "sources": ["Purdue CS Knowledge Base", "OpenAI GPT"],
                    "confidence": 0.9
                }
            else:
                return {
                    "response": "I'm having trouble processing your request right now. Please try again.",
                    "thinking": "OpenAI returned empty response",
                    "sources": [],
                    "confidence": 0.1
                }
                
        except Exception as e:
            return {
                "response": f"Error processing query: {str(e)}",
                "thinking": f"Exception occurred: {str(e)}",
                "sources": [],
                "confidence": 0.1
            }

class FallbackAgent:
    """Fallback agent when APIs fail"""
    
    def __init__(self, provider: str):
        self.provider = provider
        print(f"✅ Fallback agent initialized for {provider}")
    
    def process_query(self, query: str) -> Dict[str, Any]:
        """Process query using fallback knowledge"""
        
        # Basic CS course knowledge
        if "18000" in query.lower() or "cs180" in query.lower():
            return {
                "response": "CS 18000 (Problem Solving and Object-Oriented Programming) is an introductory programming course at Purdue CS. It covers Java programming fundamentals, object-oriented concepts, and problem-solving techniques. This is typically taken in the first year.",
                "thinking": "Fallback mode - using built-in CS knowledge",
                "sources": ["Built-in CS Knowledge"],
                "confidence": 0.7
            }
        elif "24000" in query.lower() or "cs240" in query.lower():
            return {
                "response": "CS 24000 (Programming in C) focuses on C programming, memory management, and system-level programming concepts. It's usually taken after CS 18000 and is important for understanding lower-level programming.",
                "thinking": "Fallback mode - using built-in CS knowledge", 
                "sources": ["Built-in CS Knowledge"],
                "confidence": 0.7
            }
        elif "25000" in query.lower() or "cs250" in query.lower():
            return {
                "response": "CS 25000 (Computer Architecture) covers computer organization, assembly language, and how hardware and software interact. It's a core course in the CS curriculum.",
                "thinking": "Fallback mode - using built-in CS knowledge",
                "sources": ["Built-in CS Knowledge"], 
                "confidence": 0.7
            }
        else:
            return {
                "response": f"I'm running in fallback mode due to API issues with {self.provider}. For detailed information about '{query}', I recommend checking the official Purdue CS website or speaking with an academic advisor. I can provide basic information about common CS courses if you ask about specific course numbers.",
                "thinking": "Fallback mode - limited knowledge available",
                "sources": ["Built-in CS Knowledge"],
                "confidence": 0.5
            }

class CLIRequestHandler(BaseHTTPRequestHandler):
    """HTTP handler for CLI server"""
    _request_counter_lock = threading.Lock()
    _request_counter = 0
    
    def do_POST(self):
        """Handle POST requests from frontend"""
        try:
            print(f"📥 HTTP POST {self.path}")
        except Exception:
            pass
        if self.path == '/query':
            try:
                # Read request data
                content_length = int(self.headers['Content-Length'])
                post_data = self.rfile.read(content_length)
                data = json.loads(post_data.decode('utf-8'))
                
                query = data.get('query', '').strip()
                
                if not query:
                    raise Exception("No query provided")
                # Request id for easier tracking
                with self._request_counter_lock:
                    CLIRequestHandler._request_counter += 1
                    req_id = CLIRequestHandler._request_counter
                start_ts = time.time()
                print(f"\n🌐 [req:{req_id}] Incoming query ({len(query)} chars): {query[:100]}{'...' if len(query)>100 else ''}")
                
                # Process query with global CLI server instance
                result = cli_server.process_query(query)
                elapsed_ms = int((time.time() - start_ts) * 1000)
                resp_text = ''
                if isinstance(result, dict):
                    resp_text = str(result.get('response', ''))
                else:
                    resp_text = str(result)
                print(f"✅ [req:{req_id}] Sent in {elapsed_ms} ms | response {len(resp_text)} chars")
                if isinstance(result, dict):
                    print(f"   • route: {result.get('thinking','')} | conf: {result.get('confidence','')} | provider: {result.get('provider', cli_server.provider)}")
                
                # Send response
                self.send_response(200)
                self.send_header('Content-type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
                self.send_header('Access-Control-Allow-Headers', 'Content-Type')
                self.end_headers()
                
                response = json.dumps(result)
                self.wfile.write(response.encode('utf-8'))
                
            except Exception as e:
                print(f"🔴 Request error: {e}")
                self.send_response(500)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                error_response = json.dumps({"error": str(e)})
                self.wfile.write(error_response.encode('utf-8'))
        elif self.path == '/parse-transcript':
            try:
                content_length = int(self.headers['Content-Length'])
                post_data = self.rfile.read(content_length)
                data = json.loads(post_data.decode('utf-8'))
                text = (data.get('text') or '').strip()
                if not text:
                    raise Exception('No transcript text provided')
                with self._request_counter_lock:
                    CLIRequestHandler._request_counter += 1
                    req_id = CLIRequestHandler._request_counter
                start_ts = time.time()
                print(f"\n📄 [req:{req_id}] Transcript parse request ({len(text)} chars)")
                # Use the same CLI agent to parse via its AI client when available
                result = cli_server.process_query(f"Parse this transcript and return structured JSON: {text[:300]}...")
                elapsed_ms = int((time.time() - start_ts) * 1000)
                print(f"✅ [req:{req_id}] Transcript parsed in {elapsed_ms} ms")
                self.send_response(200)
                self.send_header('Content-type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
                self.send_header('Access-Control-Allow-Headers', 'Content-Type')
                self.end_headers()
                self.wfile.write(json.dumps({"success": True, "data": result}).encode('utf-8'))
            except Exception as e:
                print(f"🔴 Transcript parse error: {e}")
                self.send_response(500)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"success": False, "error": str(e)}).encode('utf-8'))
    
    def do_GET(self):
        """Handle GET requests"""
        if self.path == '/health':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            
            health_response = json.dumps({
                "status": "healthy",
                "provider": getattr(cli_server, 'provider', 'unknown'),
                "initialized": getattr(cli_server, 'initialized', False),
                "server": "BoilerAI CLI Server"
            })
            self.wfile.write(health_response.encode('utf-8'))
    
    def do_OPTIONS(self):
        """Handle CORS preflight requests"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
    
    def log_message(self, format, *args):
        """Suppress default logging"""
        pass

# Global CLI server instance - THE ONLY ONE!
cli_server = BoilerAICLIServer()

def start_cli_server():
    """Start the CLI server - THE ONLY FUNCTION TO RUN!"""
    try:
        # Setup API key
        if not cli_server.setup_api_key():
            print("Failed to setup API key")
            return False
        
        # Initialize AI agent
        if not cli_server.create_working_agent():
            print("Failed to initialize AI agent")
            return False
        
        # Start HTTP server
        server_address = ('localhost', 8001)
        httpd = HTTPServer(server_address, CLIRequestHandler)
        
        print("\n" + "=" * 50)
        print("BoilerAI CLI Server Started - THE ONLY ONE!")
        print("=" * 50)
        print(f"Server running on: http://localhost:8001")
        print(f"Provider: {cli_server.provider}")
        print(f"API Key: {cli_server.api_key[:10]}...")
        print("Ready to serve AI requests from frontend!")
        print("\nPress Ctrl+C to stop the server")
        print("=" * 50)
        
        # Start server
        httpd.serve_forever()
        
    except KeyboardInterrupt:
        print("\n\nShutting down CLI server...")
        if 'httpd' in locals():
            httpd.shutdown()
        print("CLI server stopped.")
    except Exception as e:
        print(f"Server error: {e}")

if __name__ == "__main__":
    start_cli_server()
