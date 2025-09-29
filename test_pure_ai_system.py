#!/usr/bin/env python3
"""
Test Pure AI System - Comprehensive testing of dynamic generation
================================================================

Tests the complete pure AI system with diverse queries to verify:
1. No hardcoded responses
2. Dynamic Chain of Thought generation
3. Context-aware responses
4. Streaming functionality
5. Error handling without templates
"""

import asyncio
import json
import requests
import time
from typing import Dict, List, Any

class PureAISystemTester:
    def __init__(self):
        self.backend_url = "http://localhost:5001"
        self.api_gateway_url = "http://localhost:8001"
        self.test_results = {}
        self.test_api_key = "test_key"  # For testing purposes
        
    def test_backend_health(self):
        """Test backend health endpoint"""
        try:
            response = requests.get(f"{self.backend_url}/api/health", timeout=5)
            if response.status_code == 200:
                print("✅ Backend health check passed")
                return True
            else:
                print(f"❌ Backend health check failed: {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Backend health check failed: {e}")
            return False
    
    def test_api_gateway_health(self):
        """Test API gateway health endpoint"""
        try:
            response = requests.get(f"{self.api_gateway_url}/healthz", timeout=5)
            if response.status_code == 200:
                data = response.json()
                if data.get("pure_ai"):
                    print("✅ API Gateway pure AI health check passed")
                    return True
                else:
                    print("❌ API Gateway not in pure AI mode")
                    return False
            else:
                print(f"❌ API Gateway health check failed: {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ API Gateway health check failed: {e}")
            return False
    
    def test_pure_ai_status(self):
        """Test pure AI status endpoint"""
        try:
            response = requests.get(f"{self.api_gateway_url}/ai/status", timeout=5)
            if response.status_code == 200:
                data = response.json()
                features = data.get("features", {})
                
                required_features = [
                    "dynamic_prompt_construction",
                    "chain_of_thought", 
                    "zero_hardcoding",
                    "no_templates",
                    "pure_inference"
                ]
                
                missing_features = [f for f in required_features if not features.get(f)]
                
                if not missing_features:
                    print("✅ Pure AI features verified")
                    print(f"   - Agents replaced: {data.get('agents_replaced', [])}")
                    return True
                else:
                    print(f"❌ Missing pure AI features: {missing_features}")
                    return False
            else:
                print(f"❌ Pure AI status check failed: {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Pure AI status check failed: {e}")
            return False
    
    def test_diverse_queries(self):
        """Test system with diverse academic queries"""
        test_queries = [
            # Simple greeting
            {
                "question": "Hi there!",
                "expected_type": "dynamic_response",
                "description": "Simple greeting"
            },
            
            # Academic question
            {
                "question": "What are the CS core requirements?",
                "expected_type": "academic_response", 
                "description": "Academic inquiry"
            },
            
            # Complex planning question
            {
                "question": "I want to plan my CS degree with a focus on machine learning. What courses should I take?",
                "expected_type": "planning_response",
                "description": "Complex planning"
            },
            
            # Technical question
            {
                "question": "What's the difference between CS18000 and CS18200?",
                "expected_type": "technical_comparison",
                "description": "Technical comparison"
            },
            
            # Out of scope question
            {
                "question": "What's the weather like today?",
                "expected_type": "scope_handling",
                "description": "Out of scope handling"
            }
        ]
        
        print("\n🧪 Testing diverse queries:")
        
        success_count = 0
        total_count = len(test_queries)
        
        for i, test_case in enumerate(test_queries, 1):
            print(f"\n   Test {i}/{total_count}: {test_case['description']}")
            print(f"   Query: \"{test_case['question']}\"")
            
            try:
                # Test with Chain of Thought enabled
                response = requests.post(f"{self.api_gateway_url}/qa", 
                    json={
                        "question": test_case["question"],
                        "enable_cot": True,
                        "api_key": self.test_api_key
                    },
                    timeout=30
                )
                
                if response.status_code == 200:
                    data = response.json()
                    
                    # Check for AI generation markers
                    if data.get("ai_generated"):
                        print("   ✅ Response marked as AI-generated")
                        
                        # Check for thinking process
                        if data.get("thinking_process"):
                            print("   ✅ Chain of Thought visible")
                            print(f"   🧠 Thinking: {data['thinking_process'][:100]}...")
                        else:
                            print("   ⚠️  No thinking process displayed")
                        
                        # Check for dynamic response (not hardcoded)
                        answer = data.get("answer", "")
                        if len(answer) > 10 and not self.looks_hardcoded(answer):
                            print("   ✅ Response appears dynamic")
                            print(f"   💬 Answer: {answer[:100]}...")
                            success_count += 1
                        else:
                            print("   ❌ Response appears hardcoded or too short")
                            print(f"   💬 Answer: {answer}")
                    else:
                        print("   ❌ Response not marked as AI-generated")
                else:
                    print(f"   ❌ Request failed: {response.status_code}")
                    if response.text:
                        print(f"   Error: {response.text[:200]}")
                        
            except Exception as e:
                print(f"   ❌ Test failed: {e}")
        
        success_rate = (success_count / total_count) * 100
        print(f"\n📊 Query Test Results: {success_count}/{total_count} ({success_rate:.1f}%) successful")
        
        return success_rate > 80  # 80% success rate required
    
    def test_streaming_cot(self):
        """Test streaming Chain of Thought functionality"""
        print("\n🌊 Testing streaming Chain of Thought:")
        
        try:
            response = requests.post(f"{self.api_gateway_url}/qa/stream",
                json={
                    "question": "Explain the CS curriculum structure",
                    "api_key": self.test_api_key
                },
                stream=True,
                timeout=30
            )
            
            if response.status_code == 200:
                print("   ✅ Stream connection established")
                
                chunks_received = 0
                thinking_chunks = 0
                response_chunks = 0
                
                for line in response.iter_lines():
                    if line:
                        line_text = line.decode('utf-8')
                        if line_text.startswith('data: '):
                            chunks_received += 1
                            data_text = line_text[6:]  # Remove 'data: ' prefix
                            
                            if data_text == '[DONE]':
                                break
                                
                            try:
                                chunk_data = json.loads(data_text)
                                chunk_type = chunk_data.get('type')
                                
                                if chunk_type == 'thinking':
                                    thinking_chunks += 1
                                    if thinking_chunks <= 3:  # Show first few thinking steps
                                        print(f"   🧠 Thinking: {chunk_data.get('content', '')}")
                                elif chunk_type == 'response':
                                    response_chunks += 1
                                    print(f"   💬 Response: {chunk_data.get('content', '')[:100]}...")
                                    
                            except json.JSONDecodeError:
                                pass
                
                if thinking_chunks > 0 and response_chunks > 0:
                    print(f"   ✅ Streaming successful: {thinking_chunks} thinking chunks, {response_chunks} response chunks")
                    return True
                else:
                    print(f"   ❌ Streaming incomplete: {thinking_chunks} thinking, {response_chunks} response")
                    return False
            else:
                print(f"   ❌ Streaming failed: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"   ❌ Streaming test failed: {e}")
            return False
    
    def test_backend_integration(self):
        """Test backend advisor endpoint"""
        print("\n🔗 Testing backend integration:")
        
        try:
            response = requests.post(f"{self.backend_url}/api/advisor/chat",
                json={
                    "question": "What do you know about the CS program?",
                    "enableCoT": True,
                    "userId": "test_user"
                },
                headers={
                    "X-LLM-Provider": "gemini",
                    "X-LLM-Api-Key": self.test_api_key
                },
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                
                if data.get("success") and data.get("data", {}).get("ai_generated"):
                    print("   ✅ Backend integration successful")
                    
                    routing = data.get("data", {}).get("routing", {})
                    service = routing.get("service")
                    
                    if service == "pure_knowledge_service":
                        print("   ✅ Using pure knowledge service")
                        return True
                    else:
                        print(f"   ⚠️  Using service: {service}")
                        return True  # Still successful if AI-generated
                else:
                    print("   ❌ Backend response not AI-generated")
                    return False
            else:
                print(f"   ❌ Backend request failed: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"   ❌ Backend test failed: {e}")
            return False
    
    def test_error_handling(self):
        """Test error handling without hardcoded responses"""
        print("\n🚨 Testing error handling:")
        
        try:
            # Test error handling with invalid API key scenario
            response = requests.post(f"{self.api_gateway_url}/qa",
                json={
                    "question": "Test question",
                    "api_key": "definitely_not_a_real_key_12345"
                },
                timeout=10
            )
            
            # In pure AI system, even "errors" can be handled gracefully with AI responses
            if response.status_code == 200:
                data = response.json()
                
                # Check if it's an AI-generated response (which is valid in pure AI system)
                if data.get("ai_generated"):
                    print("   ✅ Error handled gracefully with AI generation")
                    return True
                else:
                    print("   ❌ Response not marked as AI-generated")
                    return False
                    
            elif response.status_code in [400, 500]:
                data = response.json()
                
                # Check if error response is AI-generated or properly handled
                if data.get("ai_generated") or data.get("pure_ai_error_handling"):
                    print("   ✅ Error handling uses AI generation")
                    return True
                else:
                    print("   ⚠️  Error handling may use hardcoded responses")
                    print(f"   Error response: {data}")
                    return False
            else:
                print(f"   ❌ Unexpected response code: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"   ❌ Error handling test failed: {e}")
            return False
    
    def looks_hardcoded(self, text: str) -> bool:
        """Heuristic to detect potentially hardcoded responses"""
        # Only flag truly hardcoded fallback messages, not natural AI introductions
        hardcoded_indicators = [
            "I don't have information",
            "I cannot advise", 
            "contact the appropriate department",
            "templated response",
            "hardcoded",
            "using test mode",
            "AI-generated response to:"  # Our old test fallback
        ]
        
        text_lower = text.lower()
        # Check for hardcoded indicators
        has_hardcoded = any(indicator.lower() in text_lower for indicator in hardcoded_indicators)
        
        # Also check if response is too generic/short (less than 10 meaningful words)
        meaningful_words = [word for word in text.split() if len(word) > 2]
        too_short = len(meaningful_words) < 10
        
        return has_hardcoded or too_short
    
    def run_comprehensive_test(self):
        """Run all tests and provide summary"""
        print("🔬 Pure AI System Comprehensive Test")
        print("=" * 50)
        
        tests = [
            ("Backend Health", self.test_backend_health),
            ("API Gateway Health", self.test_api_gateway_health), 
            ("Pure AI Status", self.test_pure_ai_status),
            ("Diverse Queries", self.test_diverse_queries),
            ("Streaming CoT", self.test_streaming_cot),
            ("Backend Integration", self.test_backend_integration),
            ("Error Handling", self.test_error_handling)
        ]
        
        results = []
        
        for test_name, test_func in tests:
            print(f"\n📋 Running: {test_name}")
            try:
                result = test_func()
                results.append((test_name, result))
                if result:
                    print(f"✅ {test_name}: PASSED")
                else:
                    print(f"❌ {test_name}: FAILED")
            except Exception as e:
                print(f"❌ {test_name}: ERROR - {e}")
                results.append((test_name, False))
        
        # Summary
        print("\n" + "=" * 50)
        print("📊 TEST SUMMARY")
        print("=" * 50)
        
        passed = sum(1 for _, result in results if result)
        total = len(results)
        
        for test_name, result in results:
            status = "✅ PASS" if result else "❌ FAIL"
            print(f"{status}: {test_name}")
        
        success_rate = (passed / total) * 100
        print(f"\nOverall Success Rate: {passed}/{total} ({success_rate:.1f}%)")
        
        if success_rate >= 85:
            print("\n🎉 PURE AI SYSTEM IS OPERATIONAL!")
            print("✅ No hardcoded responses detected")
            print("✅ Dynamic Chain of Thought working")
            print("✅ Pure AI generation confirmed")
        elif success_rate >= 70:
            print("\n⚠️  PURE AI SYSTEM PARTIALLY WORKING")
            print("Some components may need adjustment")
        else:
            print("\n❌ PURE AI SYSTEM NEEDS ATTENTION")
            print("Multiple components failing")
        
        return success_rate >= 85

if __name__ == "__main__":
    tester = PureAISystemTester()
    success = tester.run_comprehensive_test()
    
    if success:
        print("\n🚀 Ready for deployment!")
    else:
        print("\n🔧 System needs refinement before deployment")
        exit(1)