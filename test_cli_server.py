#!/usr/bin/env python3
"""
Test CLI Server for automated testing
=====================================
This server variant can be started with environment variables for testing.
"""

import sys
import os
import json
import time
from typing import Dict, Any
from http.server import HTTPServer, BaseHTTPRequestHandler

# Ensure we can import from the CLI directory
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Add the external CLI path for accessing the working CLI
cli_path = r"C:\Users\raoro\OneDrive\Desktop\clitest1-main\my_cli_bot"
if cli_path not in sys.path:
    sys.path.insert(0, cli_path)

class TestBoilerAICLIServer:
    """Test CLI Server with automatic configuration"""

    def __init__(self):
        self.api_key = None
        self.provider = None
        self.cli_agent = None
        self.initialized = False

    def setup_api_key_from_env(self):
        """Setup API key from environment variables for testing"""
        print("=" * 50)
        print("BoilerAI Test CLI Server")
        print("=" * 50)

        # Check for environment variables first
        gemini_key = os.environ.get('GEMINI_API_KEY')
        openai_key = os.environ.get('OPENAI_API_KEY')

        if gemini_key:
            self.api_key = gemini_key
            self.provider = "gemini"
            print(f"[AUTO] Using Gemini API key from environment: {self.api_key[:10]}...")
        elif openai_key:
            self.api_key = openai_key
            self.provider = "openai"
            print(f"[AUTO] Using OpenAI API key from environment: {self.api_key[:10]}...")
        else:
            # Use the provided API key for testing
            print("[TEST] No API keys found in environment")
            print("[TEST] Using provided API key with Gemini")
            self.api_key = "AIzaSyCWxJokrDelM0AqONl5Xswva5NRcR4sCqQ"
            self.provider = "gemini"

        # Set environment variables
        if self.provider == "openai":
            os.environ["OPENAI_API_KEY"] = self.api_key
            os.environ["LLM_PROVIDER"] = "openai"
        else:
            os.environ["GEMINI_API_KEY"] = self.api_key
            os.environ["LLM_PROVIDER"] = "gemini"

        print(f"[OK] {self.provider} API key configured for testing")
        return True

    def create_working_agent(self):
        """Create the CLI agent using the fixed code"""
        try:
            print("[INIT] Initializing CLI with fixed code...")

            # Change to CLI directory so relative imports work
            original_cwd = os.getcwd()
            os.chdir(cli_path)
            print(f"[OK] Changed to CLI directory: {cli_path}")

            # Set up environment variables for the CLI
            if self.provider == "gemini":
                os.environ["GEMINI_API_KEY"] = self.api_key
                os.environ["LLM_PROVIDER"] = "gemini"
                print("[OK] Set Gemini API key and provider")
            else:
                os.environ["OPENAI_API_KEY"] = self.api_key
                os.environ["LLM_PROVIDER"] = "openai"
                print("[OK] Set OpenAI API key and provider")

            print("[LOAD] Loading CLI components with fixed code...")

            # Import the FIXED CLI
            from simple_boiler_ai import SimpleBoilerAI

            # Create CLI instance with API key
            print("[CREATE] Creating SimpleBoilerAI instance with fixed code...")
            self.cli_agent = SimpleBoilerAI(api_key=self.api_key)

            print("[OK] CLI SYSTEMS LOADED WITH FIXES")

            # Test with a simple query
            print("[TEST] Testing fixed CLI...")
            test_query = "What is CS 18000?"
            test_result = self.cli_agent.process_query(test_query)

            # Change back to original directory
            os.chdir(original_cwd)

            if isinstance(test_result, dict) and test_result.get('response'):
                print("[SUCCESS] Fixed CLI agent initialized!")
                print(f"Provider: {self.provider}")
                print(f"Test response: {test_result.get('response', '')[:150]}...")
                print(f"Confidence: {test_result.get('confidence', 'N/A')}")
                self.initialized = True
                return True
            else:
                print("[WARNING] CLI test returned unexpected format, but continuing...")
                self.initialized = True
                return True

        except Exception as e:
            print(f"[ERROR] Failed to initialize CLI: {e}")
            import traceback
            traceback.print_exc()

            # Change back to original directory if needed
            try:
                os.chdir(original_cwd)
            except:
                pass

            print("[FALLBACK] Creating fallback agent...")
            self.cli_agent = TestFallbackAgent(self.provider)
            self.initialized = True
            print("[WARNING] Fallback agent created")
            return True

    def process_query(self, query: str) -> Dict[str, Any]:
        """Process query using the fixed CLI agent"""
        if not self.initialized or not self.cli_agent:
            return {
                "error": "CLI not initialized",
                "response": "CLI server not ready. Please restart.",
                "success": False
            }

        try:
            print(f"[PROCESS] Processing query with FIXED CLI: {query[:50]}...")
            result = self.cli_agent.process_query(query)

            # Ensure proper format
            if isinstance(result, dict):
                print(f"[OK] FIXED CLI response received: {len(result.get('response', ''))} chars")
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
                print(f"[WARNING] CLI returned non-dict: {type(result)}")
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
            print(f"[ERROR] CLI error: {e}")
            import traceback
            traceback.print_exc()
            return {
                "success": False,
                "error": str(e),
                "response": f"CLI processing error: {str(e)}",
                "provider": self.provider,
                "cli_processed": False
            }

class TestFallbackAgent:
    """Simple fallback agent for testing"""

    def __init__(self, provider: str):
        self.provider = provider

    def process_query(self, query: str) -> Dict[str, Any]:
        return {
            "response": f"Test fallback response for: {query}",
            "thinking": "Using test fallback",
            "sources": ["Test fallback"],
            "confidence": 0.5
        }

class TestCLIRequestHandler(BaseHTTPRequestHandler):
    """HTTP handler for test CLI server"""

    def do_POST(self):
        """Handle POST requests from frontend"""
        if self.path == '/query':
            try:
                # Read request data
                content_length = int(self.headers['Content-Length'])
                post_data = self.rfile.read(content_length)
                data = json.loads(post_data.decode('utf-8'))

                query = data.get('query', '').strip()

                if not query:
                    raise Exception("No query provided")

                print(f"[REQUEST] Received test query: {query[:50]}...")

                # Process query with test CLI server instance
                global test_cli_server
                result = test_cli_server.process_query(query)

                print(f"[RESPONSE] Sending test response: {len(str(result))} chars")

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
                print(f"[ERROR] Request error: {e}")
                import traceback
                traceback.print_exc()
                self.send_response(500)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                error_response = json.dumps({"error": str(e)})
                self.wfile.write(error_response.encode('utf-8'))

    def do_GET(self):
        """Handle GET requests"""
        if self.path == '/health':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()

            global test_cli_server
            health_response = json.dumps({
                "status": "healthy",
                "provider": getattr(test_cli_server, 'provider', 'test'),
                "initialized": getattr(test_cli_server, 'initialized', False),
                "server": "Test BoilerAI CLI Server",
                "fixed": True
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

# Global test CLI server instance
test_cli_server = TestBoilerAICLIServer()

def start_test_cli_server():
    """Start the test CLI server"""
    try:
        # Setup API key from environment
        if not test_cli_server.setup_api_key_from_env():
            print("Failed to setup API key")
            return False

        # Initialize AI agent
        if not test_cli_server.create_working_agent():
            print("Failed to initialize AI agent")
            return False

        # Start HTTP server
        server_address = ('localhost', 8001)
        httpd = HTTPServer(server_address, TestCLIRequestHandler)

        print("\n" + "=" * 50)
        print("Test BoilerAI CLI Server Started!")
        print("=" * 50)
        print(f"Server running on: http://localhost:8001")
        print(f"Provider: {test_cli_server.provider}")
        print(f"API Key: {test_cli_server.api_key[:10]}...")
        print("Ready to serve AI requests with FIXED code!")
        print("\nPress Ctrl+C to stop the server")
        print("=" * 50)

        # Start server
        httpd.serve_forever()

    except KeyboardInterrupt:
        print("\n\nShutting down test CLI server...")
        if 'httpd' in locals():
            httpd.shutdown()
        print("Test CLI server stopped.")
    except Exception as e:
        print(f"Server error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    start_test_cli_server()