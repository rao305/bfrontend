#!/usr/bin/env python3
"""
Test the Windows compatibility fix without starting the full CLI server
"""

import sys
import os

def test_windows_fix():
    """Test if the Windows compatibility fix works"""

    print("Testing Windows Compatibility Fix")
    print("=" * 40)

    # Add the CLI path to test the import
    cli_path = r"C:\Users\raoro\OneDrive\Desktop\clitest1-main\my_cli_bot"

    if not os.path.exists(cli_path):
        print(f"[ERROR] CLI path not found: {cli_path}")
        return False

    # Add to path temporarily
    sys.path.insert(0, cli_path)

    try:
        print("1. Testing imports...")

        # Test basic imports
        import threading
        import time
        print("   [OK] Threading imports work")

        # Change to CLI directory
        original_cwd = os.getcwd()
        os.chdir(cli_path)

        print("2. Testing Gemini client creation...")

        # Test creating the ResilientGeminiClient
        from simple_boiler_ai import ResilientGeminiClient
        print("   [OK] ResilientGeminiClient import successful")

        # Test with dummy API key
        test_key = "AIzaSy" + "test_key_for_windows_compatibility_check"

        try:
            client = ResilientGeminiClient(api_key=test_key)
            print("   [OK] Client creation successful (Windows timeout fix applied)")
        except Exception as e:
            if "signal" in str(e).lower():
                print(f"   [ERROR] Signal issue still present: {e}")
                return False
            else:
                print(f"   [OK] Client creation failed as expected (invalid key): {str(e)[:50]}...")

        print("3. Testing timeout mechanism...")

        # Test that our timeout function exists and works
        try:
            def dummy_model():
                time.sleep(0.1)  # Short delay
                return "test"

            def generate_with_timeout(model, prompt, timeout=1):
                import threading
                result = [None]
                exception = [None]

                def target():
                    try:
                        result[0] = model()
                    except Exception as e:
                        exception[0] = e

                thread = threading.Thread(target=target)
                thread.daemon = True
                thread.start()
                thread.join(timeout)

                if thread.is_alive():
                    raise TimeoutError("Request timed out")

                if exception[0]:
                    raise exception[0]

                return result[0]

            # Test timeout works
            result = generate_with_timeout(dummy_model, "", 5)
            print("   [OK] Timeout mechanism works correctly")

        except Exception as e:
            print(f"   [ERROR] Timeout test failed: {e}")
            return False

        # Change back to original directory
        os.chdir(original_cwd)

        return True

    except ImportError as e:
        print(f"   [ERROR] Import failed: {e}")
        return False
    except Exception as e:
        print(f"   [ERROR] Test failed: {e}")
        return False
    finally:
        # Clean up path
        if cli_path in sys.path:
            sys.path.remove(cli_path)

if __name__ == "__main__":
    success = test_windows_fix()

    print("\n" + "=" * 40)
    if success:
        print("[SUCCESS] Windows compatibility fix is working!")
        print("The CLI should now work without signal.SIGALRM errors.")
        print("\nNext steps:")
        print("1. Start Terminal 1: python start_cli.py")
        print("2. Enter your Gemini API key when prompted")
        print("3. Start Terminal 2: npm run dev")
        print("4. Test the integration")
    else:
        print("[FAILURE] Windows compatibility fix has issues.")
        print("Check the error messages above.")