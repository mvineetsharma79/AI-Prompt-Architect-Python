#!/usr/bin/env python3
"""
AI Prompt Architect - Python Edition
Entry point for the application
"""
from app.app import create_app
import os

def main():
    app = create_app()
    
    # Get port from environment or use default
    port = int(os.environ.get('PORT', 3030))
    host = os.environ.get('HOST', '127.0.0.1')
    
    print(f"AI Prompt Architect server running on http://{host}:{port}")
    app.run(host=host, port=port, debug=True)

if __name__ == '__main__':
    main()