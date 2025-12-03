import os
from flask import Flask, render_template
from .server import PromptArchitectServer

def create_app():
    """Create and configure the Flask application"""
    app = Flask(__name__, 
                static_folder='static',
                template_folder='templates')
    
    # Configure app
    app.config['SECRET_KEY'] = 'dev-key-change-in-production'
    app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size
    
    # Initialize server - this will setup all routes including '/'
    server = PromptArchitectServer(app)
    
    return app