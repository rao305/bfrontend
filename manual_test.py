#!/usr/bin/env python3
"""
Simple Manual Test for CLI Server
=================================

This script manually tests if the CLI server is working.
"""

import requests
import json

def test_server_manually():
    """Manual test of the CLI server"""
    print("Manual CLI Server Test")
    print("=" * 25)
    
    # Test 1: Health check
    print("1. Testing health endpoint...")
    try:
        response = requests.get("http://localhost:8001/health", timeout=5)
        print(f"   Status Code: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"   ✅ Health check passed!")
            print(f"   Provider: {data.get('provider', 'unknown')}")
            print(f"   Initialized: {data.get('initialized', False)}")
        else:
            print(f"   ❌ Health check failed: {response.status_code}")
    except Exception as e:
        print(f"   ❌ Health check error: {e}")
    
    print()
    
    # Test 2: Query test
    print("2. Testing query endpoint...")
    try:
        test_query = "What is CS 18200?"
        print(f"   Sending query: {test_query}")
        
        response = requests.post(
            "http://localhost:8001/query",
            json={"query": test_query},
            timeout=30
        )
        
        print(f"   Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"   ✅ Query test passed!")
            print(f"   Success: {data.get('success', False)}")
            print(f"   Response: {data.get('response', 'No response')[:100]}...")
            print(f"   Provider: {data.get('provider', 'unknown')}")
        else:
            print(f"   ❌ Query test failed: {response.status_code}")
            print(f"   Response: {response.text}")
            
    except Exception as e:
        print(f"   ❌ Query test error: {e}")
    
    print()
    print("=" * 25)
    print("Manual test complete!")

if __name__ == "__main__":
    test_server_manually()






