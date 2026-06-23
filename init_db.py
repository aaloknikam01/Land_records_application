import json
import os

# Data storage paths
DATA_DIR = 'data'
PROPERTIES_FILE = os.path.join(DATA_DIR, 'properties.json')
OWNERS_FILE = os.path.join(DATA_DIR, 'owners.json')

# Create data directory if it doesn't exist
if not os.path.exists(DATA_DIR):
    os.makedirs(DATA_DIR)

def save_data(data, file_path):
    with open(file_path, 'w') as f:
        json.dump(data, f, indent=2)

# Sample data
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

# Save sample data
save_data(sample_properties, PROPERTIES_FILE)
save_data(sample_owners, OWNERS_FILE)

print("Sample data initialized successfully!")