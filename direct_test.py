#!/usr/bin/env python3
"""
Direct test of the CLI with your API key
"""

import sys
import os

# Add the CLI path
cli_path = r"C:\Users\raoro\OneDrive\Desktop\clitest1-main\my_cli_bot"
sys.path.insert(0, cli_path)
os.chdir(cli_path)

# Set your API key
os.environ["GEMINI_API_KEY"] = "AIzaSyCWxJokrDelM0AqONl5Xswva5NRcR4sCqQ"
os.environ["LLM_PROVIDER"] = "gemini"

# Import and test
from simple_boiler_ai import SimpleBoilerAI

print("Testing with your API key...")
bot = SimpleBoilerAI(api_key="AIzaSyCWxJokrDelM0AqONl5Xswva5NRcR4sCqQ")

print("\nTesting query: What is CS 18000?")
result = bot.process_query("What is CS 18000?")
print("Response:", result.get('response', '')[:200] + '...')
print("Sources:", result.get('sources', []))
print("Confidence:", result.get('confidence', 0))

print("\nTesting query: What are the prerequisites for CS 25100?")
result = bot.process_query("What are the prerequisites for CS 25100?")
print("Response:", result.get('response', '')[:200] + '...')
print("Sources:", result.get('sources', []))
print("Confidence:", result.get('confidence', 0))

print("\nTesting query: How do I declare CS major?")
result = bot.process_query("How do I declare CS major?")
print("Response:", result.get('response', '')[:200] + '...')
print("Sources:", result.get('sources', []))
print("Confidence:", result.get('confidence', 0))