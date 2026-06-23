import json
import os

def validate_json(filename):
    """Validates a JSON file and reports any errors."""
    print(f"Checking '{filename}'...")
    try:
        with open(filename, 'r') as file:
            data = json.load(file)
            print(f"✓ Valid JSON format! File contains {len(data)} items.")
            return data
    except json.JSONDecodeError as e:
        print(f"✗ Invalid JSON: {e}")
        return None
    except FileNotFoundError:
        print(f"✗ File not found: {filename}")
        return None
    except Exception as e:
        print(f"✗ Error: {e}")
        return None

def check_property_owner_links(properties, owners):
    """Checks if property owner_ids exist in the owners data."""
    if not properties or not owners:
        return
    
    owner_ids = {owner['owner_id'] for owner in owners}
    print(f"Found {len(owner_ids)} unique owner IDs in owners.json")
    
    missing_owners = set()
    for property in properties:
        if 'owner_ids' in property and property['owner_ids']:
            for owner_id in property['owner_ids']:
                if owner_id not in owner_ids:
                    missing_owners.add(owner_id)
    
    if missing_owners:
        print(f"✗ Found {len(missing_owners)} owner IDs referenced in properties but missing from owners.json:")
        print(f"  Missing IDs: {missing_owners}")
    else:
        print("✓ All property owner IDs are present in owners.json")

if __name__ == '__main__':
    # Check if the data directory exists
    data_dir = 'data'
    if not os.path.exists(data_dir):
        print(f"✗ The '{data_dir}' directory does not exist. Checking current directory.")
        data_dir = '.'
    
    # Validate properties.json
    properties_file = os.path.join(data_dir, 'properties.json')
    properties_data = validate_json(properties_file)
    
    # Validate owners.json
    owners_file = os.path.join(data_dir, 'owners.json')
    owners_data = validate_json(owners_file)
    
    # Check property-owner relationships
    if properties_data and owners_data:
        check_property_owner_links(properties_data, owners_data)
        
        # Print some example data for reference
        print("\nExample data for debugging:")
        if properties_data:
            print(f"First property: {json.dumps(properties_data[0], indent=2)}")
        if owners_data:
            print(f"First owner: {json.dumps(owners_data[0], indent=2)}")
            
        print("\nSearch Test:")
        search_name = "Aalok"
        matching_owners = [o for o in owners_data if search_name.lower() in o['owner_name'].lower()]
        print(f"Owners matching '{search_name}': {[o['owner_name'] for o in matching_owners]}")
        
        if matching_owners:
            matching_ids = [o['owner_id'] for o in matching_owners]
            matching_properties = [p for p in properties_data if 'owner_ids' in p and any(id in matching_ids for id in p['owner_ids'])]
            print(f"Properties owned by them: {len(matching_properties)}")
            for p in matching_properties:
                print(f"  - {p['property_id']}: {p['address']}")
                
    print("\nFinished checking JSON files.") 