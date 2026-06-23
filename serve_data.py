from flask import Flask, jsonify, send_from_directory, abort
from flask_cors import CORS
import json
import os
import logging

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes
logging.basicConfig(level=logging.INFO)

# Load JSON data once when the server starts
def load_json_data(filename):
    try:
        # First try in the data directory
        data_path = os.path.join('data', filename)
        if os.path.exists(data_path):
            logging.info(f"Loading {filename} from data directory")
            with open(data_path, 'r') as file:
                return json.load(file)
        
        # If not found, try the current directory
        if os.path.exists(filename):
            logging.info(f"Loading {filename} from current directory")
            with open(filename, 'r') as file:
                return json.load(file)
                
        logging.error(f"Could not find {filename} in data/ or current directory")
        return []
    except Exception as e:
        logging.error(f"Error loading {filename}: {e}")
        return []

properties_data = load_json_data('properties.json')
owners_data = load_json_data('owners.json')

logging.info(f"Successfully loaded properties ({len(properties_data)} items) and owners ({len(owners_data)} items)")

# Provide detailed data paths for debugging
logging.info(f"Current working directory: {os.getcwd()}")
logging.info(f"Data directory exists: {os.path.exists('data')}")
logging.info(f"Files in data directory: {os.listdir('data') if os.path.exists('data') else 'N/A'}")

@app.route('/data/properties.json')
def get_properties():
    if not properties_data:
        logging.warning("No property data available")
    return jsonify(properties_data)

@app.route('/data/owners.json')
def get_owners():
    if not owners_data:
        logging.warning("No owner data available")
    return jsonify(owners_data)

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    try:
        return send_from_directory('.', path)
    except Exception as e:
        logging.error(f"Error serving {path}: {e}")
        abort(404)

if __name__ == '__main__':
    print("Starting server... Access the application at http://localhost:5000/index.html")
    print("JSON data endpoints:")
    print("  - Properties: http://localhost:5000/data/properties.json")
    print("  - Owners: http://localhost:5000/data/owners.json")
    app.run(debug=True) 