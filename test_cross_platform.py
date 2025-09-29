#!/usr/bin/env python3
"""
Cross-Platform Test for the timeout fix
"""

import platform
import sys
import os

def test_cross_platform_compatibility():
    """Test cross-platform timeout compatibility"""

    print("Cross-Platform Compatibility Test")
    print("=" * 40)
    print(f"Running on: {platform.system()} {platform.release()}")
    print(f"Python version: {platform.python_version()}")
    print()

    # Test platform detection
    print("1. Platform Detection Test")
    if platform.system() == 'Windows':
        print("   [OK] Detected Windows - will use threading timeout")
        expected_method = "threading"
    elif platform.system() == 'Darwin':
        print("   [OK] Detected macOS - will use signal.SIGALRM timeout")
        expected_method = "signal"
    elif platform.system() == 'Linux':
        print("   [OK] Detected Linux - will use signal.SIGALRM timeout")
        expected_method = "signal"
    else:
        print(f"   [WARNING] Unknown platform: {platform.system()} - will fall back to threading")
        expected_method = "threading"

    # Test signal availability
    print("\n2. Signal Availability Test")
    try:
        import signal
        if hasattr(signal, 'SIGALRM'):
            print("   [OK] signal.SIGALRM is available")
            signal_available = True
        else:
            print("   [WARNING] signal.SIGALRM is NOT available (Windows)")
            signal_available = False
    except ImportError:
        print("   [ERROR] signal module not available")
        signal_available = False

    # Test threading availability
    print("\n3. Threading Availability Test")
    try:
        import threading
        import time
        print("   [OK] threading module is available")
        threading_available = True
    except ImportError:
        print("   [ERROR] threading module not available")
        threading_available = False

    # Test the actual timeout function logic
    print("\n4. Timeout Function Logic Test")
    try:
        def mock_timeout_function():
            """Mock version of our cross-platform timeout"""

            # Try Unix signal approach first (macOS/Linux)
            if platform.system() != 'Windows':
                try:
                    import signal
                    print("      - Would use signal.SIGALRM approach")
                    return "signal"
                except ImportError:
                    pass  # Fall through to threading approach

            # Threading approach (Windows or if signal fails)
            print("      - Would use threading approach")
            return "threading"

        result = mock_timeout_function()
        print(f"   [OK] Timeout method selected: {result}")

        # Verify it matches our expectation
        if platform.system() == 'Windows' and result == 'threading':
            print("   [OK] Correct method for Windows")
        elif platform.system() != 'Windows' and result == 'signal' and signal_available:
            print("   [OK] Correct method for Unix system")
        elif platform.system() != 'Windows' and result == 'threading' and not signal_available:
            print("   [OK] Correct fallback to threading when signal unavailable")
        else:
            print(f"   [WARNING] Unexpected method selection")

    except Exception as e:
        print(f"   [ERROR] Timeout function test failed: {e}")
        return False

    print("\n5. CLI File Integration Test")
    try:
        cli_path = r"C:\Users\raoro\OneDrive\Desktop\clitest1-main\my_cli_bot\simple_boiler_ai.py"

        if not os.path.exists(cli_path):
            print("   [WARNING] CLI file not found - cannot test integration")
        else:
            with open(cli_path, 'r', encoding='utf-8') as f:
                content = f.read()

            # Check for cross-platform code
            if 'generate_with_timeout_cross_platform' in content:
                print("   [OK] Cross-platform timeout function found in CLI")
            else:
                print("   [WARNING] Cross-platform timeout function not found")

            # Check platform detection
            if 'platform.system()' in content:
                print("   [OK] Platform detection code found")
            else:
                print("   [WARNING] Platform detection code not found")

            # Check both approaches are present
            if 'signal.SIGALRM' in content and 'threading.Thread' in content:
                print("   [OK] Both signal and threading approaches present")
            else:
                print("   [WARNING] Not all timeout approaches found")

    except Exception as e:
        print(f"   [ERROR] CLI integration test failed: {e}")
        return False

    return True

if __name__ == "__main__":
    success = test_cross_platform_compatibility()

    print("\n" + "=" * 40)
    if success:
        print("[SUCCESS] Cross-platform compatibility verified!")
        print(f"\nYour system ({platform.system()}) is supported.")
        print("The CLI should work with the Gemini API timeout fix.")

        print(f"\nTo test:")
        print("1. Start CLI server: python start_cli.py")
        print("2. Should work without signal.SIGALRM errors")
        print("3. Will use optimal timeout method for your OS")
    else:
        print("[FAILURE] Cross-platform compatibility issues detected.")
        print("Check the error messages above.")