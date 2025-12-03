"""
Tree utility functions for AI Prompt Architect
"""
import os
from pathlib import Path
from typing import List, Dict, Any, Optional, Set
import re

class TreeUtils:
    """Utility class for tree operations"""
    
    @staticmethod
    def build_directory_tree(
        base_path: Path, 
        relative_path: str = '', 
        filter_regex: Optional[re.Pattern] = None,
        exclude_dirs: Optional[Set[str]] = None
    ) -> Optional[List[Dict[str, Any]]]:
        """Build a directory tree structure"""
        if exclude_dirs is None:
            exclude_dirs = {
                'node_modules', 'bin', 'obj', '.git', '.gitignore', '.vs', '.vscode',
                '.idea', '.continue', 'venv', '.github', 'logs', 'Properties',
                '__pycache__', '.next', '.pytest_cache'
            }
        
        full_path = base_path / relative_path
        
        try:
            if not full_path.exists():
                return None
            
            result = []
            
            for item in sorted(full_path.iterdir()):
                if item.name in exclude_dirs:
                    continue
                
                item_relative = Path(relative_path) / item.name if relative_path else item.name
                
                if item.is_dir():
                    children = TreeUtils.build_directory_tree(
                        base_path, str(item_relative), filter_regex, exclude_dirs
                    )
                    if filter_regex:
                        if children and len(children) > 0:
                            result.append({
                                'name': item.name,
                                'path': str(item_relative),
                                'type': 'directory',
                                'children': children
                            })
                    else:
                        result.append({
                            'name': item.name,
                            'path': str(item_relative),
                            'type': 'directory',
                            'children': children
                        })
                elif item.is_file():
                    if not filter_regex or filter_regex.match(item.name):
                        result.append({
                            'name': item.name,
                            'path': str(item_relative),
                            'type': 'file'
                        })
            
            # Sort: directories first, then files
            result.sort(key=lambda x: (x['type'] != 'directory', x['name'].lower()))
            return result
            
        except Exception as e:
            print(f"Error building tree at {full_path}: {e}")
            return None
    
    @staticmethod
    def build_folder_structure(folders: Set[str], files: List[str]) -> List[str]:
        """Build ASCII folder structure from selected folders and files"""
        from app.utils.file_utils import FileUtils
        
        nodes = {}
        text_extensions = {'.txt', '.md', '.js', '.ts', '.py', '.java', '.c', '.cpp', 
                          '.html', '.css', '.json', '.xml', '.yml', '.yaml', '.rb', 
                          '.php', '.go', '.rs', '.swift', '.kt'}
        
        # Initialize directory nodes
        for folder in folders:
            nodes[folder] = {'type': 'dir', 'children': set()}
        
        # Add files to their directories
        for file_path in files:
            file_ext = Path(file_path).suffix.lower()
            if file_ext not in text_extensions:
                print(f"Skipping non-text file: {file_path}")
                continue
            
            dir_path = str(Path(file_path).parent) if Path(file_path).parent != Path('.') else '.'
            if dir_path not in nodes:
                nodes[dir_path] = {'type': 'dir', 'children': set()}
            nodes[dir_path]['children'].add(Path(file_path).name)
        
        # Build directory hierarchy
        for folder in folders:
            if folder == '.' or not folder:
                continue
            
            parent = str(Path(folder).parent) if Path(folder).parent != Path('.') else '.'
            if parent not in nodes:
                nodes[parent] = {'type': 'dir', 'children': set()}
            nodes[parent]['children'].add(Path(folder).name)
        
        def walk(current_dir: str, prefix: str) -> List[str]:
            """Recursively walk the tree"""
            lines = []
            children = sorted(nodes.get(current_dir, {}).get('children', []))
            
            for i, name in enumerate(children):
                is_last = i == len(children) - 1
                connector = '└── ' if is_last else '├── '
                child_path = str(Path(current_dir) / name) if current_dir != '.' else name
                
                if nodes.get(child_path, {}).get('type') == 'dir':
                    lines.append(prefix + connector + name + '/')
                    lines.extend(walk(child_path, prefix + ('    ' if is_last else '│   ')))
                else:
                    lines.append(prefix + connector + name)
            
            return lines
        
        output = ['.']
        if '.' in nodes:
            output.extend(walk('.', ''))
        
        return output
    
    @staticmethod
    def get_selected_files_info(base_path: Path, selected_files: List[str]) -> List[Dict[str, Any]]:
        """Get information about selected files"""
        from app.utils.file_utils import FileUtils
        
        files_info = []
        
        for file_path in selected_files:
            full_path = base_path / file_path
            if full_path.exists() and full_path.is_file():
                try:
                    content = FileUtils.read_file_content(full_path)
                    files_info.append({
                        'path': file_path,
                        'content': content,
                        'size': FileUtils.format_file_size(full_path.stat().st_size),
                        'is_text': FileUtils.is_text_file(full_path)
                    })
                except Exception as e:
                    files_info.append({
                        'path': file_path,
                        'content': f"<<Error reading file: {e}>>",
                        'size': 'Unknown',
                        'is_text': False
                    })
        
        return files_info
    
    @staticmethod
    def format_prompt_for_files(folder_structure: List[str], files_info: List[Dict[str, Any]]) -> str:
        """Format prompt with folder structure and file contents"""
        prompt = ""
        
        prompt += "# Role\n\n= Role\n\n"
        prompt += "## Task\n\n= Task\n\n"
        prompt += "## Requirements\n\n= Requirements\n\n"
        prompt += "## Folder Structure\n\n```\n"
        prompt += "\n".join(folder_structure) + "\n"
        prompt += "```\n\n"
        
        if files_info:
            prompt += "## Context\n\n"
            for file_info in files_info:
                if file_info.get('is_text', True):
                    prompt += f"### {file_info['path']}\n\n"
                    prompt += "```\n" + file_info['content'] + "\n```\n\n"
        else:
            prompt += "## Context\n\n*No files selected for context*\n\n"
        
        return prompt