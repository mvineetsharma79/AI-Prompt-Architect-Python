#!/usr/bin/env python3
"""Setup script for AI Prompt Architect"""

import os
import sys
import subprocess
import venv
from pathlib import Path

class SetupScript:
    def __init__(self):
        self.venv_path = Path("venv")
        self.requirements = Path("requirements.txt")
        
    def run_command(self, cmd, cwd=None):
        """Run a shell command"""
        print(f"Running: {cmd}")
        result = subprocess.run(cmd, shell=True, cwd=cwd, capture_output=True, text=True)
        if result.returncode != 0:
            print(f"Error: {result.stderr}")
        return result.returncode == 0
    
    def create_venv(self):
        """Create virtual environment"""
        print("Creating virtual environment...")
        
        if self.venv_path.exists():
            print(f"Virtual environment already exists at {self.venv_path}")
            return True
        
        try:
            venv.create(self.venv_path, with_pip=True)
            print(f"✅ Created virtual environment at {self.venv_path}")
            return True
        except Exception as e:
            print(f"❌ Failed to create virtual environment: {e}")
            return False
    
    def install_packages(self):
        """Install required packages"""
        print("Installing required packages...")
        
        # Get pip path
        if os.name == 'nt':  # Windows
            pip_path = self.venv_path / "Scripts" / "pip.exe"
        else:  # macOS/Linux
            pip_path = self.venv_path / "bin" / "pip"
        
        if not self.requirements.exists():
            print("❌ requirements.txt not found")
            return False
        
        cmd = f'"{pip_path}" install -r "{self.requirements}"'
        return self.run_command(cmd)
    
    def install_kernel(self):
        """Install Jupyter kernel"""
        print("Installing Jupyter kernel...")
        
        # Get python path
        if os.name == 'nt':  # Windows
            python_path = self.venv_path / "Scripts" / "python.exe"
        else:  # macOS/Linux
            python_path = self.venv_path / "bin" / "python"
        
        cmd = f'"{python_path}" -m ipykernel install --user --name=ai-prompt-architect --display-name="Python (AI Prompt Architect)"'
        return self.run_command(cmd)
    
    def create_sample_notebook(self):
        """Create a sample notebook"""
        print("Creating sample notebook...")
        
        notebooks_dir = Path("notebooks")
        notebooks_dir.mkdir(exist_ok=True)
        
        sample_content = '''{
 "cells": [
  {
   "cell_type": "markdown",
   "metadata": {},
   "source": [
    "# AI Prompt Architect - Test Notebook\\n",
    "\\n",
    "This is a test notebook to verify the environment is working."
   ]
  },
  {
   "cell_type": "code",
   "execution_count": null,
   "metadata": {},
   "outputs": [],
   "source": [
    "import sys\\n",
    "print(f\\"Python version: {sys.version}\\")"
   ]
  },
  {
   "cell_type": "code",
   "execution_count": null,
   "metadata": {},
   "outputs": [],
   "source": [
    "from app.server import PromptArchitectServer\\n",
    "\\n",
    "# Test server creation\\n",
    "server = PromptArchitectServer()\\n",
    "print(\\"✅ Server instance created\\")"
   ]
  }
 ],
 "metadata": {
  "kernelspec": {
   "display_name": "Python (AI Prompt Architect)",
   "language": "python",
   "name": "ai-prompt-architect"
  },
  "language_info": {
   "name": "python",
   "version": ""
  }
 },
 "nbformat": 4,
 "nbformat_minor": 4
}'''
        
        sample_file = notebooks_dir / "test_environment.ipynb"
        sample_file.write_text(sample_content)
        print(f"✅ Created sample notebook: {sample_file}")
        
    def run(self):
        """Run the complete setup"""
        print("=" * 60)
        print("AI Prompt Architect - Setup Script")
        print("=" * 60)
        
        steps = [
            ("Create virtual environment", self.create_venv),
            ("Install packages", self.install_packages),
            ("Install Jupyter kernel", self.install_kernel),
            ("Create sample notebook", self.create_sample_notebook)
        ]
        
        all_success = True
        for step_name, step_func in steps:
            print(f"\n{step_name}:")
            print("-" * 40)
            if not step_func():
                all_success = False
                print(f"❌ {step_name} failed")
        
        print("\n" + "=" * 60)
        if all_success:
            print("🎉 Setup completed successfully!")
            print("\nNext steps:")
            print("1. Activate virtual environment:")
            print("   Windows: venv\\Scripts\\activate")
            print("   macOS/Linux: source venv/bin/activate")
            print("2. Start Jupyter: jupyter notebook")
            print("3. Open notebooks/test_environment.ipynb")
            print("4. Select 'Python (AI Prompt Architect)' kernel")
        else:
            print("⚠️ Setup completed with errors")
        
        return all_success

if __name__ == "__main__":
    setup = SetupScript()
    success = setup.run()
    sys.exit(0 if success else 1)