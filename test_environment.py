#!/usr/bin/env python3
"""Test if environment is properly set up"""

import sys
import subprocess
import json
from pathlib import Path

def check_python_environment():
    """Check Python environment"""
    print("🔍 Checking Python environment...")
    
    # Python version
    print(f"Python version: {sys.version}")
    
    # Virtual environment
    print(f"Python executable: {sys.executable}")
    
    # Check if in virtual environment
    if hasattr(sys, 'real_prefix') or (hasattr(sys, 'base_prefix') and sys.base_prefix != sys.prefix):
        print("✅ Running in virtual environment")
    else:
        print("⚠️  Not running in virtual environment")
    
    # Check required packages
    required_packages = ['flask', 'jupyter', 'markdown', 'pytest']
    missing = []
    
    for package in required_packages:
        try:
            __import__(package)
            print(f"✅ {package} is installed")
        except ImportError:
            missing.append(package)
            print(f"❌ {package} is NOT installed")
    
    if missing:
        print(f"\n❌ Missing packages: {missing}")
        print("Run: pip install " + " ".join(missing))
        return False
    
    return True

def check_project_structure():
    """Check project files exist"""
    print("\n📁 Checking project structure...")
    
    required_files = [
        "app/__init__.py",
        "app/server.py",
        "app/app.py",
        "run.py",
        "requirements.txt",
        "notebooks/test_server.ipynb"
    ]
    
    all_exist = True
    for file in required_files:
        if Path(file).exists():
            print(f"✅ {file} exists")
        else:
            print(f"❌ {file} is missing")
            all_exist = False
    
    return all_exist

def test_imports():
    """Test importing our modules"""
    print("\n🔧 Testing imports...")
    
    try:
        from app.server import PromptArchitectServer
        print("✅ Imported PromptArchitectServer")
        
        server = PromptArchitectServer()
        print("✅ Created server instance")
        
        # Test wildcard function
        regex = server.wildcard_to_regex("*.py")
        print(f"✅ Wildcard regex test: {regex}")
        
        return True
    except Exception as e:
        print(f"❌ Import test failed: {e}")
        return False

def check_jupyter_kernel():
    """Check Jupyter kernel installation"""
    print("\n📚 Checking Jupyter kernel...")
    
    try:
        result = subprocess.run(
            [sys.executable, "-m", "jupyter", "kernelspec", "list"],
            capture_output=True,
            text=True
        )
        
        if "ai-prompt-architect" in result.stdout:
            print("✅ AI Prompt Architect kernel is installed")
            return True
        else:
            print("❌ AI Prompt Architect kernel not found")
            print("Install with: python -m ipykernel install --user --name=ai-prompt-architect")
            return False
    except Exception as e:
        print(f"❌ Could not check kernels: {e}")
        return False

def main():
    """Run all checks"""
    print("=" * 60)
    print("AI Prompt Architect - Environment Check")
    print("=" * 60)
    
    checks = [
        ("Python Environment", check_python_environment),
        ("Project Structure", check_project_structure),
        ("Module Imports", test_imports),
        ("Jupyter Kernel", check_jupyter_kernel)
    ]
    
    results = []
    
    for check_name, check_func in checks:
        print(f"\n{check_name}:")
        print("-" * 40)
        success = check_func()
        results.append((check_name, success))
    
    # Summary
    print("\n" + "=" * 60)
    print("SUMMARY")
    print("=" * 60)
    
    passed = sum(1 for _, success in results if success)
    total = len(results)
    
    for check_name, success in results:
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {check_name}")
    
    print(f"\n📊 Results: {passed}/{total} checks passed")
    
    if passed == total:
        print("\n🎉 All checks passed! You're ready to run the notebooks.")
        print("\nTo run notebooks:")
        print("1. Activate virtual environment")
        print("2. Start Jupyter: jupyter notebook")
        print("3. Open notebooks/ directory")
        print("4. Select 'Python (AI Prompt Architect)' kernel")
    else:
        print(f"\n⚠️  {total - passed} checks failed. Please fix them before proceeding.")
    
    return passed == total

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)