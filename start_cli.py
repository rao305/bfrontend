#!/usr/bin/env python3
"""
BoilerAI Startup Script
========================

This script starts the CLI server with API key setup.
Run this first, then start the frontend.

Usage:
    python start_cli.py
"""

import subprocess
import sys
import os
import time

def start_cli_server():
    """Start the CLI server"""
    print("Starting BoilerAI CLI Server...")
    print("=" * 40)
    
    try:
        # Start CLI server
        process = subprocess.Popen([
            sys.executable, "cli_server.py"
        ], cwd=os.getcwd())
        
        print("CLI Server started!")
        print("Follow the prompts to enter your API key.")
        print("The server will run on http://localhost:8001")
        print("\nAfter setup, start the frontend with:")
        print("npm run dev")
        print("\nPress Ctrl+C to stop the CLI server")
        
        # Wait for process
        process.wait()
        
    except KeyboardInterrupt:
        print("\nStopping CLI server...")
        if 'process' in locals():
            process.terminate()
        print("CLI server stopped.")
    except Exception as e:
        print(f"Error starting CLI server: {e}")

if __name__ == "__main__":
    start_cli_server()






