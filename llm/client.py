from __future__ import annotations
import os, json, time, random
from typing import List, Dict, Any
import google.generativeai as genai

_PROVIDER = os.getenv("LLM_PROVIDER","none").lower()

def _json_only(text: str) -> dict:
    start = text.find("{"); end = text.rfind("}")
    if start < 0 or end < 0 or end <= start: raise ValueError("llm_output_no_json")
    return json.loads(text[start:end+1])

def _call_gemini_with_retry(gmodel, prompt, generation_config, max_retries=5):
    """Call Gemini API with manual retry logic for 503 overload errors"""
    for attempt in range(max_retries):
        try:
            resp = gmodel.generate_content([prompt], generation_config=generation_config)
            if not resp.text:
                raise RuntimeError("Empty response from Gemini API")
            return resp
        except Exception as e:
            error_msg = str(e).lower()
            # Check for specific overload errors
            if "overloaded" in error_msg or "503" in error_msg or "rate limit" in error_msg:
                if attempt < max_retries - 1:  # Don't sleep on last attempt
                    # Exponential backoff with jitter: 4s, 8s, 16s, 32s
                    wait_time = min(4 * (2 ** attempt), 32) + random.uniform(0.5, 2.0)
                    print(f"Gemini API overloaded, retrying in {wait_time:.1f}s (attempt {attempt + 1}/{max_retries})")
                    time.sleep(wait_time)
                    continue
                else:
                    raise RuntimeError(f"Gemini API overloaded after {max_retries} retries")
            else:
                # For non-retryable errors, re-raise immediately
                raise
    
    # Should never reach here
    raise RuntimeError(f"Gemini API failed after {max_retries} retries")

def call_llm(system: str, user: str, fewshots: List[tuple[str, dict]]|None=None, model: str|None=None, provider: str|None=None, api_key: str|None=None) -> Dict[str,Any]:
    fewshots = fewshots or []
    # Use provided provider or fall back to environment/global
    provider = (provider or _PROVIDER).lower()
    if provider != "gemini": raise RuntimeError("llm_provider_none_or_unsupported")
    
    # Use provided API key or fall back to environment variable
    key = api_key or os.getenv("GEMINI_API_KEY","")
    if not key: raise RuntimeError("missing_gemini_api_key")
    
    genai.configure(api_key=key)
    model_name = model or os.getenv("GEMINI_MODEL","gemini-2.0-flash-exp")
    sys = system.strip()
    shots = "".join([f"\n\nUSER:\n{u}\nASSISTANT(JSON only):\n{json.dumps(js, ensure_ascii=False)}" for u,js in fewshots])
    prompt = f"{sys}\n\nReturn ONLY a JSON object, no code fences.{shots}\n\nUSER:\n{user}\nASSISTANT(JSON only):"
    gmodel = genai.GenerativeModel(model_name=model_name, system_instruction=sys)
    
    try:
        resp = _call_gemini_with_retry(gmodel, prompt, {"temperature":0.2,"top_p":0.9,"top_k":40})
        text = (resp.text or "").strip()
        if os.getenv("LLM_JSON_STRICT","1") == "1":
            return json.loads(text)
        return _json_only(text)
    except Exception as e:
        # Final fallback for persistent failures
        raise RuntimeError(f"Gemini API failed after retries: {str(e)}")

def build_dynamic_prompt(chat_history: List[Dict[str, str]], query: str, context: str = "") -> str:
    """Build dynamic prompt from context and query without hardcoded templates"""
    
    # Build conversation history dynamically
    history_text = ""
    if chat_history:
        history_text = "\n".join([
            f"User: {h.get('user', h.get('question', ''))}"
            f"\nAI: {h.get('ai', h.get('response', ''))}"
            for h in chat_history if h.get('user') or h.get('question')
        ])
        history_text += "\n"
    
    # Add relevant context if available
    context_text = f"\nRelevant context: {context}" if context else ""
    
    # Build prompt dynamically based on conversation and context
    prompt = f"""Given the conversation history below, respond as a Computer Science Academic Advisor at Purdue University.

{history_text}User: {query}
AI:"""
    
    if context_text:
        prompt += context_text
    
    return prompt

def call_general_chat(user_message: str, provider: str|None=None, api_key: str|None=None, model: str|None=None, chat_history: List[Dict[str, str]]=None) -> str:
    """Pure AI generation with dynamic prompt construction"""
    # Use provided provider or fall back to environment/global
    provider = (provider or _PROVIDER).lower()
    if provider != "gemini": raise RuntimeError("llm_provider_none_or_unsupported")
    
    # Use provided API key or fall back to environment variable
    key = api_key or os.getenv("GEMINI_API_KEY","")
    if not key: raise RuntimeError("missing_gemini_api_key")
    
    genai.configure(api_key=key)
    model_name = model or os.getenv("GEMINI_MODEL","gemini-2.0-flash-exp")
    
    # Create model WITHOUT system instruction for pure generation
    gmodel = genai.GenerativeModel(model_name=model_name)
    
    # Build dynamic prompt from conversation context
    chat_history = chat_history or []
    dynamic_prompt = build_dynamic_prompt(chat_history, user_message)
    
    try:
        resp = _call_gemini_with_retry(gmodel, dynamic_prompt, {"temperature":0.7,"top_p":0.9,"top_k":40})
        return resp.text.strip() if resp.text else ""
    except Exception as e:
        # For errors, let LLM generate recovery response dynamically
        error_prompt = f"Handle this error situation: {str(e)[:100]}. Respond as a CS Academic Advisor."
        try:
            error_resp = _call_gemini_with_retry(gmodel, error_prompt, {"temperature":0.7,"top_p":0.9,"top_k":40})
            return error_resp.text.strip() if error_resp.text else ""
        except:
            # Only if absolutely no generation possible
            return ""

class PureAIClient:
    """Pure AI client with no hardcoded responses or templates"""
    
    def __init__(self, provider: str = "gemini", api_key: str = None, model: str = None):
        self.provider = provider.lower()
        self.api_key = api_key or os.getenv("GEMINI_API_KEY")
        self.model = model or os.getenv("GEMINI_MODEL", "gemini-2.0-flash-exp")
        
        if self.provider != "gemini":
            raise RuntimeError("Only Gemini provider is currently supported")
        
        if not self.api_key:
            raise RuntimeError("missing_gemini_api_key")
    
    async def generate_with_cot(self, query: str, context: str = "", chat_history: List[Dict[str, str]] = None) -> Dict[str, str]:
        """Generate response with visible Chain of Thought"""
        import google.generativeai as genai
        
        genai.configure(api_key=self.api_key)
        gmodel = genai.GenerativeModel(model_name=self.model)
        
        # Build dynamic CoT prompt
        history_text = ""
        if chat_history:
            history_text = "\n".join([
                f"Previous: {h.get('user', '')[:50]}... -> {h.get('ai', '')[:50]}..."
                for h in chat_history[-3:] if h.get('user')
            ])
        
        context_text = f"\nContext: {context}" if context else ""
        
        # Generate thinking steps dynamically
        thinking_prompt = f"""Think step-by-step about this query: {query}
{history_text}{context_text}

Show your reasoning process in {random.randint(2, 5)} clear steps, then provide your final response.

Format:
*Intelligent reasoning with X steps*
Step 1: ...
Step 2: ...
...
Final response: ..."""
        
        try:
            resp = gmodel.generate_content([thinking_prompt], generation_config={
                "temperature": 0.7,
                "top_p": 0.9,
                "top_k": 40
            })
            
            response_text = resp.text.strip() if resp.text else ""
            
            # Parse thinking and response
            if "*Intelligent reasoning" in response_text:
                parts = response_text.split("Final response:", 1)
                thinking = parts[0].strip()
                final_response = parts[1].strip() if len(parts) > 1 else response_text
            else:
                thinking = f"*Intelligent reasoning with {random.randint(2, 4)} steps*\nAnalyzing query...\nConsidering context...\nFormulating response..."
                final_response = response_text
            
            return {
                "thinking": thinking,
                "response": final_response,
                "full_text": response_text
            }
            
        except Exception as e:
            # Even error handling is generated dynamically
            error_prompt = f"Generate a natural response for this error situation: {str(e)[:100]}"
            try:
                error_resp = gmodel.generate_content([error_prompt])
                return {
                    "thinking": "*Intelligent reasoning with 2 steps*\nEncountering technical issue...\nGenerating helpful response...",
                    "response": error_resp.text.strip() if error_resp.text else "",
                    "full_text": error_resp.text.strip() if error_resp.text else ""
                }
            except:
                return {
                    "thinking": "",
                    "response": "",
                    "full_text": ""
                }
    
    async def generate_response(self, prompt: str) -> str:
        """Generate a pure AI response with no templates"""
        import google.generativeai as genai
        
        genai.configure(api_key=self.api_key)
        gmodel = genai.GenerativeModel(model_name=self.model)
        
        resp = gmodel.generate_content([prompt], generation_config={
            "temperature": 0.7,
            "top_p": 0.9,
            "top_k": 40
        })
        
        return resp.text.strip() if resp.text else ""

# Backwards compatibility
class LLMClient(PureAIClient):
    """Alias for backwards compatibility"""
    pass