from flask import Flask, send_from_directory
from flask_cors import CORS
import os
from api.routes import (
    register, login, update_users, get_user_info,
    search_properties, get_property, get_712_extract,
    get_mutations, init_sample_data
)

app = Flask(__name__, static_folder='static')
CORS(app)

# Authentication routes
app.route('/api/auth/register', methods=['POST'])(register)
app.route('/api/auth/login', methods=['POST'])(login)
app.route('/api/auth/update-users', methods=['POST'])(update_users)
app.route('/api/auth/user', methods=['GET'])(get_user_info)

# Property routes
app.route('/api/properties/search')(search_properties)
app.route('/api/properties/<property_id>', methods=['GET'])(get_property)
app.route('/api/properties/<property_id>/712', methods=['GET'])(get_712_extract)
app.route('/api/properties/<property_id>/mutations', methods=['GET'])(get_mutations)
app.route('/api/init-sample-data', methods=['POST'])(init_sample_data)

# Serve static files
@app.route('/')
def serve_index():
    return send_from_directory('templates', 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    if filename.endswith('.html'):
        return send_from_directory('templates', filename)
    elif filename.endswith('.css'):
        return send_from_directory('static/css', filename)
    elif filename.endswith('.js'):
        return send_from_directory('static/js', filename)
    else:
        return send_from_directory('static', filename)

if __name__ == '__main__':
    # Ensure required directories exist
    os.makedirs('data', exist_ok=True)
    
    app.run(debug=True, port=3000)