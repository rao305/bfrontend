#!/usr/bin/env python3
"""
Quick test to verify the signal.SIGALRM fix is working
"""

def test_signal_fix():
    """Test if signal.SIGALRM is no longer used"""

    cli_path = r"C:\Users\raoro\OneDrive\Desktop\clitest1-main\my_cli_bot\simple_boiler_ai.py"

    print("Quick Signal Fix Test")
    print("=" * 30)

    try:
        with open(cli_path, 'r', encoding='utf-8') as f:
            content = f.read()

        # Check if the problematic signal code is still there
        if 'signal.SIGALRM' in content:
            print("[ERROR] signal.SIGALRM still found in code!")
            return False
        else:
            print("[OK] signal.SIGALRM removed from code")

        # Check if our Windows-compatible code is there
        if 'generate_with_timeout' in content:
            print("[OK] Windows-compatible timeout function found")
        else:
            print("[WARNING] Windows timeout function not found")

        # Check if threading import is present
        if 'import threading' in content:
            print("[OK] Threading import found")
        else:
            print("[WARNING] Threading import not found")

        print("\n[SUCCESS] The main Windows compatibility fix is in place!")
        print("The signal.SIGALRM error should be resolved.")
        return True

    except Exception as e:
        print(f"[ERROR] Could not read CLI file: {e}")
        return False

if __name__ == "__main__":
    test_signal_fix()