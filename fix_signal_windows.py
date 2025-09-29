#!/usr/bin/env python3
"""
Precise Windows Signal Fix
"""

import os
import shutil

def fix_signal_issue():
    """Fix the specific signal.SIGALRM issue on Windows"""

    cli_path = r"C:\Users\raoro\OneDrive\Desktop\clitest1-main\my_cli_bot\simple_boiler_ai.py"

    if not os.path.exists(cli_path):
        print(f"[ERROR] CLI file not found: {cli_path}")
        return False

    # Read the file
    with open(cli_path, 'r', encoding='utf-8') as f:
        lines = f.readlines()

    # Find the signal code and replace it
    in_signal_block = False
    new_lines = []
    i = 0

    while i < len(lines):
        line = lines[i]

        # Detect start of signal block
        if "# Add timeout for generation" in line:
            print("[OK] Found signal block, replacing...")

            # Add the Windows-compatible replacement
            new_lines.append("                # Windows-compatible timeout mechanism\n")
            new_lines.append("                import threading\n")
            new_lines.append("                import time\n")
            new_lines.append("                \n")
            new_lines.append("                def generate_with_timeout(model, prompt, timeout=30):\n")
            new_lines.append("                    result = [None]\n")
            new_lines.append("                    exception = [None]\n")
            new_lines.append("                    \n")
            new_lines.append("                    def target():\n")
            new_lines.append("                        try:\n")
            new_lines.append("                            result[0] = model.generate_content(prompt)\n")
            new_lines.append("                        except Exception as e:\n")
            new_lines.append("                            exception[0] = e\n")
            new_lines.append("                    \n")
            new_lines.append("                    thread = threading.Thread(target=target)\n")
            new_lines.append("                    thread.daemon = True\n")
            new_lines.append("                    thread.start()\n")
            new_lines.append("                    thread.join(timeout)\n")
            new_lines.append("                    \n")
            new_lines.append("                    if thread.is_alive():\n")
            new_lines.append("                        raise TimeoutError(\"Request timed out after 30 seconds\")\n")
            new_lines.append("                    \n")
            new_lines.append("                    if exception[0]:\n")
            new_lines.append("                        raise exception[0]\n")
            new_lines.append("                    \n")
            new_lines.append("                    return result[0]\n")
            new_lines.append("                \n")
            new_lines.append("                # Generate with timeout\n")
            new_lines.append("                response = generate_with_timeout(self.model, prompt_text, 30)\n")

            # Skip the original signal code block
            i += 1
            while i < len(lines):
                if "signal.alarm(0)" in lines[i]:
                    i += 1  # Skip this line too
                    break
                i += 1

            continue
        else:
            new_lines.append(line)
            i += 1

    # Write the fixed file
    with open(cli_path, 'w', encoding='utf-8') as f:
        f.writelines(new_lines)

    print(f"[OK] Fixed signal issue in: {cli_path}")
    return True

if __name__ == "__main__":
    print("Fixing Windows Signal Issue...")
    print("=" * 40)

    if fix_signal_issue():
        print("[SUCCESS] Windows signal fix applied!")
        print("Now the CLI should work without signal.SIGALRM errors.")
    else:
        print("[FAILURE] Failed to apply signal fix.")