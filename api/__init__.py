from flask import Blueprint
from .routes import api_bp


def create_api(app):
    """Register the API blueprint with the Flask app."""
    app.register_blueprint(api_bp, url_prefix="/api")
