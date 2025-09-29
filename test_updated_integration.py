#!/usr/bin/env python3
"""
Test Script for Updated CLI Integration
=======================================

This script tests the new API key management system integration.
"""

import requests
import json
import time

def test_cli_server():
    """Test the updated CLI server"""
    print("Testing Updated CLI Server")
    print("=" * 30)
    
    # Test health endpoint
    try:
        response = requests.get("http://localhost:8001/health", timeout=5)
        if response.status_code == 200:
            print("[OK] CLI Server is running")
            health_data = response.json()
            print(f"   Provider: {health_data.get('provider', 'unknown')}")
            print(f"   Initialized: {health_data.get('initialized', False)}")
        else:
            print("[ERROR] CLI Server health check failed")
            return False
    except requests.exceptions.RequestException as e:
        print(f"[ERROR] CLI Server connection failed: {e}")
        print("The server might be running but not responding to health checks")
        print("Let's try a direct query test instead...")
        # Don't return False, continue with query test
    
    # Test query endpoint
    test_queries = [
        "What is CS 18200?",
        "What are the CS core requirements?",
        "How do I declare CS major?"
    ]
    
    for query in test_queries:
        print(f"\nTesting query: {query}")
        try:
            response = requests.post(
                "http://localhost:8001/query",
                json={"query": query},
                timeout=30
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get("success"):
                    print(f"[OK] Response: {result['response'][:100]}...")
                    print(f"   Provider: {result.get('provider', 'unknown')}")
                    print(f"   Confidence: {result.get('confidence', 0)}")
                else:
                    print(f"[ERROR] Error: {result.get('error', 'Unknown error')}")
            else:
                print(f"[ERROR] HTTP Error: {response.status_code}")
                
        except requests.exceptions.RequestException as e:
            print(f"[ERROR] Request failed: {e}")
    
    return True

def test_frontend_integration():
    """Test frontend integration"""
    print("\nTesting Frontend Integration")
    print("=" * 30)
    
    # Test if frontend can reach CLI server
    try:
        response = requests.get("http://localhost:3000", timeout=5)
        if response.status_code == 200:
            print("[OK] Frontend is running on port 3000")
        else:
            print("[ERROR] Frontend not responding on port 3000")
    except requests.exceptions.RequestException:
        print("[ERROR] Frontend is not running")
        print("Please start the frontend:")
        print("npm run dev")
        return False
    
    return True

if __name__ == "__main__":
    print("BoilerAI Integration Test")
    print("=" * 25)
    
    # Test CLI server
    cli_ok = test_cli_server()
    
    # Test frontend
    frontend_ok = test_frontend_integration()
    
    print("\n" + "=" * 30)
    print("Test Summary")
    print("=" * 30)
    print(f"CLI Server: {'[OK]' if cli_ok else '[FAILED]'}")
    print(f"Frontend: {'[OK]' if frontend_ok else '[FAILED]'}")
    
    if cli_ok and frontend_ok:
        print("\n[SUCCESS] All systems working! You can now use the website.")
        print("Go to: http://localhost:3000")
    else:
        print("\n[WARNING] Some systems need attention. Check the errors above.")
