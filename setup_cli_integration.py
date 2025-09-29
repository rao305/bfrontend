#!/usr/bin/env python3
"""
BoilerAI CLI Setup Script
=========================

This script helps you set up your CLI integration with BoilerAI.
Run this to get started quickly.

Usage:
    python setup_cli_integration.py
"""

import os
import shutil
import sys

def setup_cli_integration():
    """Set up CLI integration"""
    print("🚀 BoilerAI CLI Integration Setup")
    print("=" * 50)
    
    # Check if CLI folder exists
    cli_path = r"C:\Users\raoro\OneDrive\Desktop\clitest1-main\my_cli_bot"
    
    if not os.path.exists(cli_path):
        print(f"❌ CLI folder not found: {cli_path}")
        print("Please make sure your CLI folder exists at the correct location.")
        return False
    
    print(f"✅ CLI folder found: {cli_path}")
    
    # Check if simple_boiler_ai.py exists
    cli_file = os.path.join(cli_path, "simple_boiler_ai.py")
    
    if os.path.exists(cli_file):
        print("✅ simple_boiler_ai.py already exists")
        
        # Ask if user wants to backup and replace
        response = input("Do you want to backup the existing file and use the template? (y/n): ")
        if response.lower() == 'y':
            # Backup existing file
            backup_file = os.path.join(cli_path, "simple_boiler_ai_backup.py")
            shutil.copy2(cli_file, backup_file)
            print(f"✅ Backed up existing file to: {backup_file}")
            
            # Copy template
            template_file = "simple_boiler_ai_template.py"
            if os.path.exists(template_file):
                shutil.copy2(template_file, cli_file)
                print("✅ Copied template to simple_boiler_ai.py")
            else:
                print("❌ Template file not found. Please copy simple_boiler_ai_template.py manually.")
                return False
        else:
            print("ℹ️  Keeping existing simple_boiler_ai.py")
    else:
        # Copy template
        template_file = "simple_boiler_ai_template.py"
        if os.path.exists(template_file):
            shutil.copy2(template_file, cli_file)
            print("✅ Created simple_boiler_ai.py from template")
        else:
            print("❌ Template file not found. Please copy simple_boiler_ai_template.py manually.")
            return False
    
    print("\n📋 Next Steps:")
    print("1. Edit your CLI file and add your API key:")
    print(f"   File: {cli_file}")
    print("   Change: self.api_key = 'your_api_key_here'")
    print("   To: self.api_key = 'your_actual_api_key'")
    print("\n2. Customize the AI logic in your CLI file")
    print("\n3. Test your CLI integration:")
    print("   python test_cli_integration.py")
    print("\n4. Start the BoilerAI servers:")
    print("   Backend: python -m uvicorn api_gateway.main:app --reload --port 8000")
    print("   Frontend: npm run dev")
    print("\n5. Visit: http://localhost:3001")
    
    return True

def main():
    """Main setup function"""
    try:
        success = setup_cli_integration()
        
        if success:
            print("\n🎉 Setup complete! Your CLI is ready for integration.")
        else:
            print("\n❌ Setup failed. Please check the errors above.")
            
    except Exception as e:
        print(f"❌ Setup error: {e}")

if __name__ == "__main__":
    main()






