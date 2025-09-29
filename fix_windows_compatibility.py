#!/usr/bin/env python3
"""
Windows Compatibility Fix for Gemini API
========================================

This script fixes the signal.SIGALRM issue on Windows by replacing
the Unix-specific signal handling with a cross-platform timeout mechanism.
"""

import os
import shutil

def fix_cli_windows_compatibility():
    """Fix the Windows compatibility issue in the CLI"""

    cli_path = r"C:\Users\raoro\OneDrive\Desktop\clitest1-main\my_cli_bot\simple_boiler_ai.py"

    if not os.path.exists(cli_path):
        print(f"❌ CLI file not found: {cli_path}")
        return False

    # Read the current file
    with open(cli_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # Create backup
    backup_path = cli_path + '.backup'
    shutil.copy2(cli_path, backup_path)
    print(f"[OK] Created backup: {backup_path}")

    # Replace the problematic signal code with Windows-compatible version
    old_signal_code = '''                # Add timeout for generation
                import signal

                def timeout_handler(signum, frame):
                    raise TimeoutError("Request timed out")

                # Set 30 second timeout
                signal.signal(signal.SIGALRM, timeout_handler)
                signal.alarm(30)

                try:
                    response = self.model.generate_content(prompt_text)
                finally:
                    signal.alarm(0)  # Cancel the alarm'''

    new_timeout_code = '''                # Cross-platform timeout mechanism
                import threading
                import time

                def generate_with_timeout(model, prompt, timeout=30):
                    """Generate content with timeout - Windows compatible"""
                    result = [None]
                    exception = [None]

                    def target():
                        try:
                            result[0] = model.generate_content(prompt)
                        except Exception as e:
                            exception[0] = e

                    thread = threading.Thread(target=target)
                    thread.daemon = True
                    thread.start()
                    thread.join(timeout)

                    if thread.is_alive():
                        # Thread is still running, means timeout
                        raise TimeoutError("Request timed out after 30 seconds")

                    if exception[0]:
                        raise exception[0]

                    return result[0]

                # Use the timeout function
                response = generate_with_timeout(self.model, prompt_text, 30)'''

    # Replace the code
    if old_signal_code in content:
        content = content.replace(old_signal_code, new_timeout_code)
        print("[OK] Replaced signal-based timeout with thread-based timeout")
    else:
        print("[WARNING] Signal code pattern not found, looking for alternative pattern...")

        # Try a more flexible pattern
        import re
        signal_pattern = r'(\s+)# Add timeout for generation.*?signal\.alarm\(0\)  # Cancel the alarm'
        match = re.search(signal_pattern, content, re.DOTALL)

        if match:
            indent = match.group(1)
            new_code_indented = new_timeout_code.replace('                ', indent)
            content = re.sub(signal_pattern, new_code_indented, content, flags=re.DOTALL)
            print("[OK] Replaced signal code with pattern matching")
        else:
            print("[ERROR] Could not find signal code to replace")
            return False

    # Write the fixed file
    with open(cli_path, 'w', encoding='utf-8') as f:
        f.write(content)

    print(f"[OK] Fixed Windows compatibility in: {cli_path}")
    return True

def fix_api_endpoints():
    """Fix API endpoint mismatches in test files"""

    test_files = [
        './test_api_integration.py',
        './test_updated_integration.py'
    ]

    for test_file in test_files:
        if not os.path.exists(test_file):
            print(f"[WARNING] Test file not found: {test_file}")
            continue

        with open(test_file, 'r', encoding='utf-8') as f:
            content = f.read()

        # Fix endpoint from /qa to /query
        if '/qa' in content:
            content = content.replace('/qa', '/query')

            with open(test_file, 'w', encoding='utf-8') as f:
                f.write(content)

            print(f"[OK] Fixed API endpoint in: {test_file}")
        else:
            print(f"[INFO] No /qa endpoint found in: {test_file}")

if __name__ == "__main__":
    print("Fixing Windows Compatibility Issues...")
    print("=" * 50)

    # Fix CLI Windows compatibility
    if fix_cli_windows_compatibility():
        print("[OK] CLI Windows compatibility fixed")
    else:
        print("[ERROR] Failed to fix CLI Windows compatibility")

    print()

    # Fix API endpoints
    fix_api_endpoints()

    print()
    print("[SUCCESS] Fixes completed!")
    print("Now restart Terminal 1 (CLI server) to test the fixes.")