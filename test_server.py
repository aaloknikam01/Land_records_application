import os
import json
import requests
from pprint import pprint

def check_local_files():
    """Check if data files exist locally"""
    print("Checking local files...")
    data_dir = 'data'
    
    # Check data directory
    if not os.path.exists(data_dir):
        print(f"⚠️  Warning: data/ directory doesn't exist!")
        print("   Creating data directory...")
        os.makedirs(data_dir)
    
    # Check properties.json
    properties_file = os.path.join(data_dir, 'properties.json')
    if not os.path.exists(properties_file):
        print(f"⚠️  Warning: {properties_file} doesn't exist!")
        properties_count = 0
    else:
        with open(properties_file, 'r') as f:
            try:
                properties = json.load(f)
                properties_count = len(properties)
                print(f"✓ Found {properties_count} properties in {properties_file}")
            except json.JSONDecodeError:
                print(f"❌ Error: {properties_file} is not valid JSON!")
                properties_count = 0
    
    # Check owners.json
    owners_file = os.path.join(data_dir, 'owners.json')
    if not os.path.exists(owners_file):
        print(f"⚠️  Warning: {owners_file} doesn't exist!")
        owners_count = 0
    else:
        with open(owners_file, 'r') as f:
            try:
                owners = json.load(f)
                owners_count = len(owners)
                print(f"✓ Found {owners_count} owners in {owners_file}")
            except json.JSONDecodeError:
                print(f"❌ Error: {owners_file} is not valid JSON!")
                owners_count = 0
    
    return properties_count > 0 and owners_count > 0

def test_flask_server(base_url="http://localhost:5000"):
    """Test the Flask server endpoints"""
    print("\nTesting Flask server...")
    try:
        # Test main page
        response = requests.get(f"{base_url}/index.html")
        if response.status_code == 200:
            print(f"✓ Successfully loaded index.html")
        else:
            print(f"❌ Failed to load index.html: {response.status_code}")
        
        # Test properties endpoint
        response = requests.get(f"{base_url}/data/properties.json")
        if response.status_code == 200:
            properties = response.json()
            print(f"✓ Successfully loaded properties data: {len(properties)} items")
            print("  First property:")
            if properties:
                pprint(properties[0], depth=1)
        else:
            print(f"❌ Failed to load properties data: {response.status_code}")
        
        # Test owners endpoint
        response = requests.get(f"{base_url}/data/owners.json")
        if response.status_code == 200:
            owners = response.json()
            print(f"✓ Successfully loaded owners data: {len(owners)} items")
            print("  First owner:")
            if owners:
                pprint(owners[0])
        else:
            print(f"❌ Failed to load owners data: {response.status_code}")
            
    except requests.exceptions.ConnectionError:
        print("❌ Connection error: Make sure the Flask server is running!")
        print("   Run 'python serve_data.py' in another terminal")
        return False
    except Exception as e:
        print(f"❌ Error testing server: {e}")
        return False
        
    return True

def main():
    print("=== Land Records Application Server Test ===")
    files_ok = check_local_files()
    
    if not files_ok:
        print("\n⚠️  Warning: Some data files are missing or invalid!")
        print("   Try running 'python check_json.py' to validate your JSON files.")
    
    server_ok = test_flask_server()
    
    if not server_ok:
        print("\n⚠️  The server may not be running or is encountering issues!")
    
    if files_ok and server_ok:
        print("\n✅ All checks passed! The server appears to be working correctly.")
    else:
        print("\n❌ Some checks failed. See above for details.")

if __name__ == "__main__":
    main() 