#!/usr/bin/env python3
"""
Test what Gemini models are available with your API key
"""

import google.generativeai as genai

# Configure with your API key
genai.configure(api_key="AIzaSyCWxJokrDelM0AqONl5Xswva5NRcR4sCqQ")

print("Testing available Gemini models...")

# List all available models
try:
    models = list(genai.list_models())
    print(f"Found {len(models)} models:")
    for model in models:
        if 'generateContent' in model.supported_generation_methods:
            print(f"  - {model.name} (supports generateContent)")
        else:
            print(f"  - {model.name} (no generateContent support)")
except Exception as e:
    print(f"Error listing models: {e}")

# Test the most common models
test_models = [
    "gemini-1.5-flash",
    "models/gemini-1.5-flash",
    "gemini-pro",
    "models/gemini-pro",
    "gemini-1.5-pro",
    "models/gemini-1.5-pro"
]

for model_name in test_models:
    print(f"\nTesting model: {model_name}")
    try:
        model = genai.GenerativeModel(model_name)
        response = model.generate_content("Hello, this is a test. Respond with 'Working!'")
        print(f"  SUCCESS: {response.text.strip()}")
        break  # Use the first working model
    except Exception as e:
        print(f"  FAILED: {e}")

print("\nDone testing models.")