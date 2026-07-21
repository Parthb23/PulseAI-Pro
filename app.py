import os
from flask import Flask, send_from_directory
from api import create_api
from src.database import init_db
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

app = Flask(
    __name__,
    static_folder=os.path.join(BASE_DIR, "frontend", "dist"),
    static_url_path=""
)

# Register API blueprint
create_api(app)

# Initialize SQLite database on startup
with app.app_context():
    init_db()


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path):
    """Serve the PulseAI frontend for any non-API route."""
    file_path = os.path.join(app.static_folder, path)
    if path and os.path.exists(file_path):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, "index.html")


if __name__ == "__main__":
    print("[OK] PulseAI-Pro running at http://127.0.0.1:5000")
    app.run(debug=True, port=5000)