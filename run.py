#!/usr/bin/env python3
"""
AI Prompt Architect - Python Edition
Entry point for the application
"""
from app.app import create_app

app = create_app()

if __name__ == '__main__':
    print("=" * 60)
    print("AI Prompt Architect - Python Edition")
    print("Server running on http://127.0.0.1:3030")
    print("Press Ctrl+C to stop")
    print("=" * 60)
    app.run(host='127.0.0.1', port=3030, debug=True)