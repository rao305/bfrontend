#!/usr/bin/env python3
"""
Restart CLI Server Script
=========================
This script stops the current CLI server and starts a new one with updated code.
"""

import subprocess
import time
import os
import sys

def restart_cli_server():
    print("Restarting CLI Server...")
    print("=" * 30)

    # Kill existing CLI server process
    try:
        print("Stopping existing CLI server...")
        subprocess.run(['taskkill', '/F', '/PID', '46944'], check=False)
        time.sleep(2)  # Give it time to stop
        print("[OK] Server stopped")
    except Exception as e:
        print(f"[WARNING] Could not stop server: {e}")

    print("\nStarting new CLI server with updated code...")
    print("Note: You will need to re-enter your API key")

    # Start the CLI server from the working directory
    cli_path = r"C:\Users\raoro\OneDrive\Desktop\bfrontend-main"

    # Change to the directory and start the server
    os.chdir(cli_path)

    print(f"Starting CLI server from: {cli_path}")
    print("This will open a new console window where you can enter your API key.")

    # Start server in a new console window so user can interact with it
    subprocess.Popen([
        'cmd', '/c', 'start', 'cmd', '/k',
        f'cd /d "{cli_path}" && python cli_server.py'
    ])

    print("\n[OK] CLI server restart initiated!")
    print("Please:")
    print("1. Enter your API key in the new console window")
    print("2. Wait for the server to start")
    print("3. Then run the integration test again")

if __name__ == "__main__":
    restart_cli_server()