"""
File utility functions for AI Prompt Architect
"""
import os
import re
from pathlib import Path
import json
from typing import List, Dict, Any, Optional, Set

class FileUtils:
    """Utility class for file operations"""
    
    @staticmethod
    def wildcard_to_regex(wildcard: str) -> Optional[re.Pattern]:
        """Convert wildcard pattern to regex"""
        if not wildcard:
            return None
        
        # Escape special regex characters except * and ?
        escaped = re.escape(wildcard)
        # Restore * and ? as wildcards
        escaped = escaped.replace(r'\*', '.*').replace(r'\?', '.')
        
        return re.compile(f'^{escaped}$', re.IGNORECASE)
    
    @staticmethod
    def read_file_content(file_path: Path) -> str:
        """Read file content with proper error handling"""
        try:
            return file_path.read_text(encoding='utf-8', errors='ignore')
        except Exception as e:
            return f"<<Error reading file: {e}>>"
    
    @staticmethod
    def is_text_file(file_path: Path) -> bool:
        """Check if file is a text file based on extension"""
        text_extensions = {
            '.txt', '.md', '.js', '.ts', '.py', '.java', '.c', '.cpp', 
            '.html', '.css', '.json', '.xml', '.yml', '.yaml', '.rb', 
            '.php', '.go', '.rs', '.swift', '.kt', '.cs', '.sh', '.bat',
            '.ps1', '.sql', '.r', '.m', '.scala', '.hs', '.lua', '.pl',
            '.erl', '.ex', '.fs', '.vb', '.asm', '.s', '.rs', '.tsx',
            '.jsx', '.vue', '.svelte', '.astro'
        }
        return file_path.suffix.lower() in text_extensions
    
    @staticmethod
    def should_exclude(name: str) -> bool:
        """Check if file/directory should be excluded"""
        exclude_patterns = {
            'node_modules', 'bin', 'obj', '.git', '.vs', '.vscode',
            '.idea', '.continue', 'venv', '.github', 'logs', 'Properties',
            '__pycache__', '.next', '.pytest_cache', '.mypy_cache',
            '.coverage', '.tox', '.eggs', '*.egg-info', 'dist', 'build',
            '.env', '.venv', 'env', 'ENV', '.cache', '.nox', '.ruff_cache'
        }
        return name in exclude_patterns
    
    @staticmethod
    def get_state_file_path() -> Path:
        """Get the path to the state file"""
        return Path('state.json')
    
    @staticmethod
    def save_state(state: Dict[str, Any]) -> bool:
        """Save application state to file"""
        try:
            state_file = FileUtils.get_state_file_path()
            state_file.write_text(json.dumps(state, indent=2), encoding='utf-8')
            return True
        except Exception as e:
            print(f"Error saving state: {e}")
            return False
    
    @staticmethod
    def load_state() -> Dict[str, Any]:
        """Load application state from file"""
        try:
            state_file = FileUtils.get_state_file_path()
            if state_file.exists():
                return json.loads(state_file.read_text(encoding='utf-8'))
            return {}
        except Exception as e:
            print(f"Error loading state: {e}")
            return {}
    
    @staticmethod
    def format_file_size(size_bytes: int) -> str:
        """Format file size in human-readable format"""
        for unit in ['B', 'KB', 'MB', 'GB']:
            if size_bytes < 1024.0:
                return f"{size_bytes:.1f} {unit}"
            size_bytes /= 1024.0
        return f"{size_bytes:.1f} TB"
    
    @staticmethod
    def get_file_info(file_path: Path) -> Dict[str, Any]:
        """Get file information"""
        try:
            stat = file_path.stat()
            return {
                'size': FileUtils.format_file_size(stat.st_size),
                'modified': stat.st_mtime,
                'created': stat.st_ctime,
                'is_file': file_path.is_file(),
                'is_dir': file_path.is_dir()
            }
        except Exception as e:
            return {'error': str(e)}