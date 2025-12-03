#!/usr/bin/env python3
"""
Script to create the complete project structure
"""
import os
import shutil
from pathlib import Path

def create_directory_structure():
    """Create the complete directory structure"""
    base_dir = Path("app")
    
    # Create directories
    directories = [
        base_dir,
        base_dir / "static",
        base_dir / "templates",
        base_dir / "utils"
    ]
    
    for directory in directories:
        directory.mkdir(parents=True, exist_ok=True)
        print(f"Created directory: {directory}")
    
    # Create __init__.py files
    init_files = [
        base_dir / "__init__.py",
        base_dir / "utils" / "__init__.py"
    ]
    
    for init_file in init_files:
        init_file.write_text('"""Package initialization"""\n')
        print(f"Created file: {init_file}")
    
    # Create other files with empty content for now
    files_to_create = [
        base_dir / "app.py",
        base_dir / "server.py",
        base_dir / "static" / "main.js",
        base_dir / "static" / "styles.css",
        base_dir / "templates" / "index.html",
        base_dir / "utils" / "file_utils.py",
        base_dir / "utils" / "tree_utils.py"
    ]
    
    for file_path in files_to_create:
        if not file_path.exists():
            file_path.touch()
            print(f"Created empty file: {file_path}")
    
    print("\nDirectory structure created successfully!")
    print("\nNext steps:")
    print("1. Copy the code from this conversation into the respective files")
    print("2. Run: pip install flask")
    print("3. Run: python run.py")
    print("4. Open browser to: http://127.0.0.1:3030")

if __name__ == "__main__":
    create_directory_structure()