#!/usr/bin/env python3
"""
Quick health check for CLI server after Windows compatibility fix
"""

import requests
import json

def test_cli_server():
    """Test if CLI server is running and responding"""

    base_url = "http://localhost:8001"

    print("CLI Server Health Check")
    print("=" * 40)

    # Test 1: Health endpoint
    try:
        print("1. Testing health endpoint...")
        health_response = requests.get(f"{base_url}/health", timeout=5)

        if health_response.status_code == 200:
            health_data = health_response.json()
            print(f"   [OK] Server status: {health_data.get('status', 'unknown')}")
            print(f"   [OK] Provider: {health_data.get('provider', 'unknown')}")
            print(f"   [OK] Initialized: {health_data.get('initialized', False)}")
        else:
            print(f"   [ERROR] Health check failed: {health_response.status_code}")
            return False

    except requests.exceptions.ConnectionError:
        print("   [ERROR] CLI server not running on localhost:8001")
        print("   Please start the CLI server first with: python start_cli.py")
        return False
    except Exception as e:
        print(f"   [ERROR] Health check error: {e}")
        return False

    # Test 2: Simple query
    try:
        print("2. Testing simple query...")
        query_data = {"query": "Hello"}
        query_response = requests.post(f"{base_url}/query", json=query_data, timeout=10)

        if query_response.status_code == 200:
            response_data = query_response.json()
            if response_data.get('success'):
                print(f"   [OK] Query successful")
                print(f"   [OK] Response: {response_data.get('response', '')[:50]}...")
                print(f"   [OK] Provider: {response_data.get('provider', 'unknown')}")
                return True
            else:
                print(f"   [ERROR] Query failed: {response_data.get('error', 'unknown')}")
                return False
        else:
            print(f"   [ERROR] Query endpoint failed: {query_response.status_code}")
            print(f"   Response: {query_response.text[:200]}...")
            return False

    except Exception as e:
        print(f"   [ERROR] Query test error: {e}")
        return False

if __name__ == "__main__":
    success = test_cli_server()

    print("\n" + "=" * 40)
    if success:
        print("[SUCCESS] CLI server is working correctly!")
        print("The Windows compatibility fix was successful.")
    else:
        print("[FAILURE] CLI server has issues.")
        print("Check the error messages above.")