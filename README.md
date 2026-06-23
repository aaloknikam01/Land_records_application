# Land Records Application

This application allows users to search and view land records in Maharashtra.

## Setup and Running Instructions

### 1. Install Dependencies

First, install the required Python packages:

```bash
pip install -r requirements.txt
```

### 2. Validate JSON Data Files

Run the JSON validation script to ensure your data files are properly formatted:

```bash
python check_json.py
```

This will check if your JSON files are valid and that property owner relationships are correctly set up.

### 3. Start the Python Server

Start the server to serve the HTML, JavaScript, and JSON data files:

```bash
python serve_data.py
```

The server will start running on http://localhost:5000.

### 4. Access the Application

Open your web browser and go to:

```
http://localhost:5000/index.html
```

## Troubleshooting

If the owner search is not working, check the following:

1. Open the browser developer console (F12) to see any error messages
2. Make sure the JSON files are properly formatted
3. Verify that owner IDs in properties.json match with owner_ids in owners.json
4. Try searching with exact names like "Aalok Nikam" or "Raj Kumar"

## Data Structure

- **properties.json**: Contains property information including references to owners
- **owners.json**: Contains owner information with unique owner IDs

The relationship between properties and owners is established through the `owner_ids` array in each property record, which references the `owner_id` field in the owners data.