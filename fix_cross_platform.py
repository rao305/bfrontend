#!/usr/bin/env python3
"""
Cross-Platform Timeout Fix for simple_boiler_ai.py
==================================================

This creates a timeout solution that works on both Windows and macOS/Linux:
- Uses signal.SIGALRM on Unix systems (macOS/Linux)
- Uses threading on Windows
- Auto-detects platform and uses appropriate method
"""

import os
import platform
import shutil

def create_cross_platform_fix():
    """Create cross-platform timeout solution"""

    cli_path = r"C:\Users\raoro\OneDrive\Desktop\clitest1-main\my_cli_bot\simple_boiler_ai.py"

    if not os.path.exists(cli_path):
        print(f"[ERROR] CLI file not found: {cli_path}")
        return False

    # Create backup
    backup_path = cli_path + '.cross_platform_backup'
    shutil.copy2(cli_path, backup_path)
    print(f"[OK] Created backup: {backup_path}")

    # Read the file
    with open(cli_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # The old signal code to replace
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

    # New cross-platform timeout code
    new_cross_platform_code = '''                # Cross-platform timeout mechanism
                import platform
                import threading
                import time

                def generate_with_timeout_cross_platform(model, prompt, timeout=30):
                    """Generate content with timeout - works on Windows, macOS, and Linux"""

                    # Try Unix signal approach first (macOS/Linux)
                    if platform.system() != 'Windows':
                        try:
                            import signal

                            def timeout_handler(signum, frame):
                                raise TimeoutError("Request timed out after 30 seconds")

                            # Use signal approach on Unix systems
                            old_handler = signal.signal(signal.SIGALRM, timeout_handler)
                            signal.alarm(timeout)

                            try:
                                result = model.generate_content(prompt)
                                signal.alarm(0)  # Cancel alarm
                                signal.signal(signal.SIGALRM, old_handler)  # Restore handler
                                return result
                            except TimeoutError:
                                signal.alarm(0)  # Cancel alarm
                                signal.signal(signal.SIGALRM, old_handler)  # Restore handler
                                raise
                            except Exception as e:
                                signal.alarm(0)  # Cancel alarm
                                signal.signal(signal.SIGALRM, old_handler)  # Restore handler
                                raise e

                        except ImportError:
                            pass  # Fall through to threading approach

                    # Threading approach (Windows or if signal fails)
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
                        raise TimeoutError("Request timed out after 30 seconds")

                    if exception[0]:
                        raise exception[0]

                    return result[0]

                # Generate with cross-platform timeout
                response = generate_with_timeout_cross_platform(self.model, prompt_text, 30)'''

    # Replace the code
    if old_signal_code in content:
        content = content.replace(old_signal_code, new_cross_platform_code)
        print("[OK] Replaced with cross-platform timeout solution")
    else:
        # Try to find existing Windows fix and replace it
        if 'Windows-compatible timeout mechanism' in content:
            import re
            # Find the Windows-specific timeout block and replace it
            windows_pattern = r'(\s+)# Windows-compatible timeout mechanism.*?response = generate_with_timeout\(self\.model, prompt_text, 30\)'
            match = re.search(windows_pattern, content, re.DOTALL)

            if match:
                indent = match.group(1)
                new_code_indented = new_cross_platform_code.replace('                ', indent)
                content = re.sub(windows_pattern, new_code_indented, content, flags=re.DOTALL)
                print("[OK] Replaced Windows-only fix with cross-platform solution")
            else:
                print("[WARNING] Could not find Windows timeout code to replace")
                return False
        else:
            print("[WARNING] Could not find timeout code to replace")
            return False

    # Write the fixed file
    with open(cli_path, 'w', encoding='utf-8') as f:
        f.write(content)

    print(f"[OK] Applied cross-platform fix to: {cli_path}")
    return True

if __name__ == "__main__":
    print("Cross-Platform Timeout Fix")
    print("=" * 40)
    print("This fix will work on:")
    print("- Windows (uses threading)")
    print("- macOS (uses signal.SIGALRM)")
    print("- Linux (uses signal.SIGALRM)")
    print("- Auto-detects platform")
    print()

    if create_cross_platform_fix():
        print("[SUCCESS] Cross-platform fix applied!")
        print("\nThe CLI will now work on both Windows and macOS/Linux:")
        print("- Detects platform automatically")
        print("- Uses optimal timeout method for each OS")
        print("- Falls back to threading if signal unavailable")
    else:
        print("[FAILURE] Failed to apply cross-platform fix.")