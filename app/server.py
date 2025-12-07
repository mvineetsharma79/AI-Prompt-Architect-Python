import os
import json
import re
from pathlib import Path
from flask import Flask, request, jsonify, send_from_directory, render_template

class PromptArchitectServer:
    def __init__(self, app=None):
        if app is None:
            app = Flask(__name__, 
                       static_folder='static',
                       template_folder='templates')
        
        self.app = app
        self.exclude_dirs = {
            'node_modules', 'bin', 'obj', '.git', '.gitignore', '.vs', '.vscode',
            '.idea', '.continue', 'venv', '.github', 'logs', 'Properties',
            '__pycache__', '.next', '.pytest_cache', '__pycache__'
        }
        self.state_file = Path('state.json')
        self.setup_routes()
    
    def setup_routes(self):
        @self.app.route('/')
        def index():
            return render_template('index.html')
        
        @self.app.route('/api/tree', methods=['GET'])
        def get_tree():
            return self.handle_get_tree()
        
        @self.app.route('/api/file', methods=['GET'])
        def get_file():
            return self.handle_get_file()
        
        @self.app.route('/api/generate', methods=['POST'])
        def generate_prompt():
            return self.handle_generate_prompt()
        
        @self.app.route('/api/saveState', methods=['POST'])
        def save_state():
            return self.handle_save_state()
        
        @self.app.route('/api/loadState', methods=['GET'])
        def load_state():
            return self.handle_load_state()
        
        # Serve static files
        @self.app.route('/static/<path:filename>')
        def serve_static(filename):
            return send_from_directory('static', filename)
    
    def wildcard_to_regex(self, wildcard):
        """Convert wildcard pattern to regex"""
        if not wildcard:
            return None
        
        # Escape special regex characters except * and ?
        escaped = re.escape(wildcard)
        # Restore * and ? as wildcards
        escaped = escaped.replace(r'\*', '.*').replace(r'\?', '.')
        
        return re.compile(f'^{escaped}$', re.IGNORECASE)
    
    def read_tree(self, base_path, relative_path='', filter_regex=None):
        """Read directory tree recursively"""
        full_path = Path(base_path) / relative_path
        
        try:
            if not full_path.exists():
                return None
            
            result = []
            
            for item in sorted(full_path.iterdir()):
                if item.name in self.exclude_dirs:
                    continue
                
                item_relative = Path(relative_path) / item.name if relative_path else item.name
                
                if item.is_dir():
                    children = self.read_tree(base_path, str(item_relative), filter_regex)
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
            print(f"Error reading tree at {full_path}: {e}")
            return None
    
    def handle_get_tree(self):
        """Handle GET /api/tree"""
        try:
            base = request.args.get('base', os.getcwd())
            filter_pattern = request.args.get('filter', '')
            filter_regex = self.wildcard_to_regex(filter_pattern) if filter_pattern else None
            
            print(f"Loading tree for base: {base}, filter: {filter_pattern}")
            tree = self.read_tree(base, '', filter_regex)
            
            return jsonify({
                'base': base,
                'tree': tree or []
            })
            
        except Exception as e:
            print(f"Error loading tree: {e}")
            return jsonify({'error': str(e)}), 500
    
    def handle_get_file(self):
        """Handle GET /api/file"""
        try:
            base = request.args.get('base', os.getcwd())
            file_path = request.args.get('path')
            
            if not file_path:
                return jsonify({'error': 'File path is required'}), 400
            
            full_path = Path(base) / file_path
            
            if not full_path.exists() or not full_path.is_file():
                return jsonify({'error': 'Path is not a file'}), 400
            
            content = full_path.read_text(encoding='utf-8', errors='ignore')
            
            return jsonify({
                'path': file_path,
                'content': content
            })
            
        except Exception as e:
            print(f"Error reading file: {e}")
            return jsonify({'error': str(e)}), 500
    
    def handle_generate_prompt(self):
        """Handle POST /api/generate"""
        try:
            data = request.get_json()
            base = data.get('base', os.getcwd())
            selected_paths = data.get('selectedPaths', [])
            
            print(f"Generate prompt request received: base={base}, selectedPaths={selected_paths}")
            
            folders = set()
            files = []
            
            # Process selected paths
            for selected_path in selected_paths:
                full_path = Path(base) / selected_path
                try:
                    if full_path.exists():
                        if full_path.is_dir():
                            folders.add(selected_path)
                            print(f"Added directory: {selected_path}")
                        elif full_path.is_file():
                            files.append(selected_path)
                            print(f"Added file: {selected_path}")
                            # Add parent directories
                            current = Path(selected_path).parent
                            while str(current) and str(current) != '.':
                                if str(current) not in folders:
                                    folders.add(str(current))
                                    print(f"Added parent directory: {current}")
                                if str(current) == '.':
                                    break
                                current = current.parent
                    else:
                        print(f"Skipping invalid path: {selected_path}")
                except Exception as e:
                    print(f"Error processing path {selected_path}: {e}")
            
            # Always include root directory
            folders.add('.')
            print(f"Final folders: {folders}")
            print(f"Final files: {files}")
            
            folder_lines = self.build_folder_structure(folders, files)
            context_parts = self.read_file_contents(base, files)
            prompt = self.format_prompt(folder_lines, context_parts)
            
            print("Prompt generated successfully")
            return jsonify({'prompt': prompt})
            
        except Exception as e:
            print(f"Error generating prompt: {e}")
            return jsonify({'error': str(e)}), 500
    
    def build_folder_structure(self, folders, files):
        """Build folder structure tree"""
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
        
        def walk(current_dir, prefix):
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
    
    def read_file_contents(self, base, files):
        """Read contents of selected files"""
        contents = []
        
        for file_path in files:
            try:
                print(f"Reading file: {file_path}")
                full_path = Path(base) / file_path
                content = full_path.read_text(encoding='utf-8', errors='ignore')
                contents.append({
                    'path': file_path,
                    'content': content
                })
            except Exception as e:
                print(f"Error reading file {file_path}: {e}")
                contents.append({
                    'path': file_path,
                    'content': f"<<Error reading file: {e}>>"
                })
        
        return contents
    
    def format_prompt(self, folder_lines, context_parts):
        """Format the complete prompt"""
        prompt = ""
        
        prompt += "# Role\n\n= Role\n\n"
        prompt += "## Task\n\n= Task\n\n"
        prompt += "## Requirements\n\n= Requirements\n\n"
        prompt += "## Folder Structure\n\n```\n"
        prompt += "\n".join(folder_lines) + "\n"
        prompt += "```\n\n"
        
        if context_parts:
            prompt += "## Context\n\n"
            for part in context_parts:
                prompt += f"### {part['path']}\n\n"
                prompt += "```\n" + part['content'] + "\n```\n\n"
        else:
            prompt += "## Context\n\n*No files selected for context*\n\n"
        
        return prompt
    
    def handle_save_state(self):
        """Handle POST /api/saveState"""
        try:
            state = request.get_json() or {}
            
            # Remove tree data from state as requested
            if 'tree' in state:
                del state['tree']
            if 'treeData' in state:
                del state['treeData']
            
            self.state_file.write_text(json.dumps(state, indent=2), encoding='utf-8')
            return jsonify({'status': 'ok'})
        except Exception as e:
            print(f"Error saving state: {e}")
            return jsonify({'error': str(e)}), 500
    
    def handle_load_state(self):
        """Handle GET /api/loadState"""
        try:
            if self.state_file.exists():
                state = json.loads(self.state_file.read_text(encoding='utf-8'))
            else:
                state = {}
            
            # Remove tree data from loaded state as well
            if 'tree' in state:
                del state['tree']
            if 'treeData' in state:
                del state['treeData']
            
            return jsonify(state)
        except Exception as e:
            print(f"Error loading state: {e}")
            return jsonify({'error': str(e)}), 500