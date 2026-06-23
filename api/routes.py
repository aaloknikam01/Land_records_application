from flask import jsonify, request
from functools import wraps
import json
import os
from models import User, create_user, get_user_by_email, get_user_by_id
from config.mahabhulekh_config import mahabhulekh_client
from utils.auth import create_token, verify_token

# Data storage paths
DATA_DIR = 'data'
PROPERTIES_FILE = os.path.join(DATA_DIR, 'properties.json')
OWNERS_FILE = os.path.join(DATA_DIR, 'owners.json')

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        auth_header = request.headers.get('Authorization')
        
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
        
        if not token:
            return jsonify({'error': 'Authentication token is missing'}), 401
            
        user_id = verify_token(token)
        if not user_id:
            return jsonify({'error': 'Invalid or expired token'}), 401
            
        current_user = get_user_by_id(user_id)
        if not current_user:
            return jsonify({'error': 'Invalid user'}), 401
            
        return f(current_user, *args, **kwargs)
    return decorated

def load_data(file_path):
    try:
        with open(file_path, 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        return []

def save_data(data, file_path):
    with open(file_path, 'w') as f:
        json.dump(data, f, indent=2)

# Authentication routes
def register():
    data = request.get_json()
    
    if not all(k in data for k in ('full_name', 'email', 'password')):
        return jsonify({'error': 'Missing required fields'}), 400
    
    user = create_user(data['full_name'], data['email'], data['password'])
    if not user:
        return jsonify({'error': 'Email already registered'}), 409
    
    token = create_token(user.id)
    return jsonify({
        'token': token,
        'user': user.to_dict()
    }), 201

def login():
    data = request.get_json()
    
    if not all(k in data for k in ('email', 'password')):
        return jsonify({'error': 'Missing email or password'}), 400
    
    user = get_user_by_email(data['email'])
    
    if user and user.check_password(data['password']):
        token = create_token(user.id)
        return jsonify({
            'token': token,
            'user': user.to_dict()
        })
    
    return jsonify({'error': 'Invalid email or password'}), 401

def update_users():
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    try:
        save_data(data, os.path.join('data', 'users.json'))
        return jsonify({'message': 'Users updated successfully'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@token_required
def get_user_info(current_user):
    return jsonify(current_user.to_dict())

# Property routes
@token_required
def search_properties(current_user):
    property_id = request.args.get('propertyId')
    owner_name = request.args.get('ownerName', '').lower()
    reg_number = request.args.get('regNumber')
    address = request.args.get('address', '').lower()
    
    district = request.args.get('district')
    taluka = request.args.get('taluka')
    village = request.args.get('village')
    survey_number = request.args.get('surveyNumber')
    gat_number = request.args.get('gatNumber')
    
    try:
        # First try to fetch from Mahabhulekh API
        mahabhulekh_results = []
        if any([district, taluka, village, survey_number, gat_number, owner_name]):
            api_results = mahabhulekh_client.search_property(
                district=district,
                taluka=taluka,
                village=village,
                survey_number=survey_number,
                gat_number=gat_number,
                owner_name=owner_name
            )
            mahabhulekh_results = api_results.get('properties', [])
            
            # Transform Mahabhulekh data to match our format
            for prop in mahabhulekh_results:
                details = mahabhulekh_client.get_property_details(prop['property_id'])
                extract = mahabhulekh_client.get_7_12_extract(prop['property_id'])
                
                prop.update({
                    'property_type': details.get('propertyType'),
                    'area_sqft': details.get('area'),
                    'registration_date': details.get('registrationDate'),
                    'extract_712': extract
                })
    except Exception as e:
        print(f"Mahabhulekh API error: {str(e)}")
        mahabhulekh_results = []
    
    # Then fetch from local storage as backup
    local_results = []
    try:
        properties = load_data(PROPERTIES_FILE)
        owners = load_data(OWNERS_FILE)
        owners_dict = {owner['owner_id']: owner for owner in owners}
        
        for prop in properties:
            match = True
            
            if property_id and prop['property_id'] != property_id:
                match = False
            if reg_number and prop['registration_number'] != reg_number:
                match = False
            if address and address not in prop['address'].lower():
                match = False
                
            if owner_name:
                owner_match = False
                for owner_id in prop.get('owner_ids', []):
                    if owner_id in owners_dict:
                        if owner_name in owners_dict[owner_id]['owner_name'].lower():
                            owner_match = True
                            break
                if not owner_match:
                    match = False
                    
            if match:
                prop_with_owners = prop.copy()
                prop_with_owners['owners'] = [
                    owners_dict[owner_id] 
                    for owner_id in prop.get('owner_ids', [])
                    if owner_id in owners_dict
                ]
                local_results.append(prop_with_owners)
    except Exception as e:
        print(f"Local storage error: {str(e)}")
        local_results = []
    
    # Combine and deduplicate results
    all_results = mahabhulekh_results + local_results
    seen = set()
    unique_results = []
    for result in all_results:
        if result['property_id'] not in seen:
            seen.add(result['property_id'])
            unique_results.append(result)
    
    return jsonify(unique_results)

@token_required
def get_property(current_user, property_id):
    properties = load_data(PROPERTIES_FILE)
    owners = load_data(OWNERS_FILE)
    
    property_data = next((p for p in properties if p['property_id'] == property_id), None)
    if not property_data:
        return jsonify({'error': 'Property not found'}), 404
    
    property_data = property_data.copy()
    property_data['owners'] = [
        next((o for o in owners if o['owner_id'] == owner_id), None)
        for owner_id in property_data.get('owner_ids', [])
    ]
    
    return jsonify(property_data)

@token_required
def get_712_extract(current_user, property_id):
    try:
        extract = mahabhulekh_client.get_7_12_extract(property_id)
        return jsonify(extract)
    except Exception as e:
        return jsonify({'error': str(e)}), 404

@token_required
def get_mutations(current_user, property_id):
    try:
        mutations = mahabhulekh_client.get_property_mutations(property_id)
        return jsonify(mutations)
    except Exception as e:
        return jsonify({'error': str(e)}), 404

@token_required
def init_sample_data(current_user):
    sample_properties = [
        {
            "property_id": "PROP001",
            "registration_number": "REG123",
            "property_type": "Residential",
            "address": "123 Main St, Pune, Maharashtra",
            "area_sqft": 1200.00,
            "latitude": 18.5204,
            "longitude": 73.8567,
            "registration_date": "2024-01-15",
            "owner_ids": [1, 2]
        },
        {
            "property_id": "PROP002",
            "registration_number": "REG456",
            "property_type": "Commercial",
            "address": "45 Market Road, Mumbai, Maharashtra",
            "area_sqft": 2500.00,
            "latitude": 19.0760,
            "longitude": 72.8777,
            "registration_date": "2024-02-20",
            "owner_ids": [3]
        }
    ]
    
    sample_owners = [
        {
            "owner_id": 1,
            "owner_name": "Raj Kumar",
            "contact": "9876543210",
            "email": "raj@example.com"
        },
        {
            "owner_id": 2,
            "owner_name": "Priya Shah",
            "contact": "9876543211",
            "email": "priya@example.com"
        },
        {
            "owner_id": 3,
            "owner_name": "Amit Patel",
            "contact": "9876543212",
            "email": "amit@example.com"
        }
    ]
    
    save_data(sample_properties, PROPERTIES_FILE)
    save_data(sample_owners, OWNERS_FILE)
    
    return jsonify({"message": "Sample data initialized"})