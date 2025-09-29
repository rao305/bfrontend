#!/usr/bin/env python3
"""
CLI Integration Test Script for BoilerAI
========================================

This script tests your CLI integration with the BoilerAI system.
Run this to verify your CLI is properly integrated.

Usage:
    python test_cli_integration.py
"""

import sys
import os
import json
from typing import Dict, Any

def test_cli_integration():
    """Test CLI integration with BoilerAI"""
    print("BoilerAI CLI Integration Test")
    print("=" * 50)
    
    # Add CLI path
    cli_path = r"C:\Users\raoro\OneDrive\Desktop\clitest1-main\my_cli_bot"
    if cli_path not in sys.path:
        sys.path.insert(0, cli_path)
        print(f"📁 Added CLI path: {cli_path}")
    
    try:
        # Try to import CLI agents
        cli_agent = None
        cli_type = None
        
        # Try different CLI agents
        try:
            from simple_boiler_ai import SimpleBoilerAI
            cli_agent = SimpleBoilerAI()
            cli_type = "SimpleBoilerAI"
            print(f"✅ Successfully imported {cli_type}")
        except ImportError:
            try:
                from intelligent_academic_advisor import IntelligentAcademicAdvisor
                cli_agent = IntelligentAcademicAdvisor()
                cli_type = "IntelligentAcademicAdvisor"
                print(f"✅ Successfully imported {cli_type}")
            except ImportError:
                try:
                    from chat import ChatInterface
                    cli_agent = ChatInterface()
                    cli_type = "ChatInterface"
                    print(f"✅ Successfully imported {cli_type}")
                except ImportError as e:
                    print(f"❌ Failed to import any CLI agent: {e}")
                    return False
        
        # Test queries
        test_queries = [
            "What are the CS core requirements?",
            "How do I plan my CS degree?",
            "What courses should I take next semester?",
            "Tell me about Machine Intelligence track",
            "What are the prerequisites for CS 180?"
        ]
        
        print(f"\n🔍 Testing {cli_type} with {len(test_queries)} queries...")
        print("=" * 50)
        
        success_count = 0
        total_tests = len(test_queries)
        
        for i, query in enumerate(test_queries, 1):
            print(f"\n📝 Test {i}/{total_tests}: {query}")
            print("-" * 40)
            
            try:
                # Test the process_query method
                result = cli_agent.process_query(query)
                
                # Validate result format
                if isinstance(result, dict):
                    response = result.get('response', result.get('answer', ''))
                    thinking = result.get('thinking', result.get('reasoning', ''))
                    sources = result.get('sources', result.get('source_documents', []))
                    confidence = result.get('confidence', result.get('confidence_score', None))
                    
                    print(f"✅ Response: {response[:100]}{'...' if len(response) > 100 else ''}")
                    
                    if thinking:
                        print(f"🧠 Thinking: {thinking[:50]}{'...' if len(thinking) > 50 else ''}")
                    
                    if sources:
                        print(f"📚 Sources: {len(sources)} source(s)")
                    
                    if confidence is not None:
                        print(f"🎯 Confidence: {confidence}")
                    
                    # Check if response is meaningful
                    if len(response) > 10:
                        success_count += 1
                        print("✅ Test PASSED")
                    else:
                        print("⚠️  Test WARNING: Response too short")
                else:
                    print(f"⚠️  Non-dict result: {type(result)}")
                    print(f"📄 Content: {str(result)[:100]}...")
                    
                    # If it's a string, treat it as a response
                    if isinstance(result, str) and len(result) > 10:
                        success_count += 1
                        print("✅ Test PASSED (string response)")
                    
            except Exception as e:
                print(f"❌ Test FAILED: {e}")
        
        # Summary
        print("\n" + "=" * 50)
        print("📊 TEST SUMMARY")
        print("=" * 50)
        print(f"✅ Passed: {success_count}/{total_tests}")
        print(f"❌ Failed: {total_tests - success_count}/{total_tests}")
        print(f"📈 Success Rate: {(success_count/total_tests)*100:.1f}%")
        
        if success_count == total_tests:
            print("\n🎉 ALL TESTS PASSED! Your CLI is ready for BoilerAI integration.")
            return True
        elif success_count > total_tests // 2:
            print("\n⚠️  MOSTLY WORKING: Your CLI is mostly ready, but some issues need fixing.")
            return True
        else:
            print("\n❌ NEEDS WORK: Your CLI needs significant updates for BoilerAI integration.")
            return False
            
    except Exception as e:
        print(f"❌ Test Error: {e}")
        return False

def test_server_integration():
    """Test server integration with CLI"""
    print("\n🌐 Testing Server Integration...")
    print("=" * 50)
    
    try:
        import requests
        
        # Test the server endpoint
        response = requests.post(
            "http://localhost:8000/qa",
            json={
                "question": "What are the CS core requirements?",
                "api_key": "test"
            },
            timeout=10
        )
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Server integration working")
            print(f"📄 Response: {result.get('answer', 'No answer')[:100]}...")
            print(f"🔧 Mode: {result.get('mode', 'Unknown')}")
            return True
        else:
            print(f"❌ Server error: {response.status_code}")
            return False
            
    except requests.exceptions.ConnectionError:
        print("❌ Server not running. Start with: python -m uvicorn api_gateway.main:app --reload --port 8000")
        return False
    except Exception as e:
        print(f"❌ Server test error: {e}")
        return False

def main():
    """Main test function"""
    print("BoilerAI CLI Integration Test Suite")
    print("=" * 60)
    
    # Test CLI integration
    cli_success = test_cli_integration()
    
    # Test server integration
    server_success = test_server_integration()
    
    # Final summary
    print("\n" + "=" * 60)
    print("🏁 FINAL RESULTS")
    print("=" * 60)
    
    if cli_success and server_success:
        print("🎉 ALL SYSTEMS GO! Your CLI is fully integrated with BoilerAI.")
        print("\n📋 Next Steps:")
        print("1. Start the frontend: npm run dev")
        print("2. Visit: http://localhost:3001")
        print("3. Test queries in the AI Assistant")
    elif cli_success:
        print("✅ CLI is ready, but server needs attention.")
        print("🔧 Start server: python -m uvicorn api_gateway.main:app --reload --port 8000")
    else:
        print("❌ CLI needs updates. Check the CLI_INTEGRATION_GUIDE.md")
        print("🔧 Update your CLI file with the required interface")

if __name__ == "__main__":
    main()
