from typing import Dict, Optional
import requests
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv

load_dotenv()

# Mahabhulekh API Configuration
MAHABHULEKH_BASE_URL = os.getenv('MAHABHULEKH_BASE_URL', 'https://mahabhulekh.maharashtra.gov.in/api/v1')
API_KEY = os.getenv('MAHABHULEKH_API_KEY')
API_SECRET = os.getenv('MAHABHULEKH_API_SECRET')

class MahabhulekhAPI:
    def __init__(self):
        self.base_url = MAHABHULEKH_BASE_URL
        self.api_key = API_KEY
        self.api_secret = API_SECRET
        self.token = None
        self.token_expiry = None

    def _get_auth_token(self) -> str:
        """Get authentication token from Mahabhulekh API"""
        if self.token and self.token_expiry and datetime.now() < self.token_expiry:
            return self.token

        response = requests.post(
            f"{self.base_url}/auth/token",
            json={
                "apiKey": self.api_key,
                "apiSecret": self.api_secret
            }
        )
        response.raise_for_status()
        data = response.json()
        self.token = data['token']
        # Token typically expires in 24 hours
        self.token_expiry = datetime.now() + timedelta(hours=23)
        return self.token

    def _make_request(self, endpoint: str, params: Dict = None) -> Dict:
        """Make authenticated request to Mahabhulekh API"""
        headers = {
            "Authorization": f"Bearer {self._get_auth_token()}",
            "Content-Type": "application/json"
        }
        response = requests.get(
            f"{self.base_url}/{endpoint}",
            headers=headers,
            params=params
        )
        response.raise_for_status()
        return response.json()

    def search_property(self, 
                       district: str = None,
                       taluka: str = None,
                       village: str = None,
                       survey_number: str = None,
                       gat_number: str = None,
                       owner_name: str = None) -> Dict:
        """
        Search property records using various parameters
        """
        params = {
            "district": district,
            "taluka": taluka,
            "village": village,
            "surveyNumber": survey_number,
            "gatNumber": gat_number,
            "ownerName": owner_name
        }
        # Remove None values
        params = {k: v for k, v in params.items() if v is not None}
        return self._make_request("property/search", params)

    def get_property_details(self, property_id: str) -> Dict:
        """Get detailed information for a specific property"""
        return self._make_request(f"property/{property_id}")

    def get_7_12_extract(self, property_id: str) -> Dict:
        """Get 7/12 extract for a property"""
        return self._make_request(f"property/{property_id}/712-extract")

    def get_property_mutations(self, property_id: str) -> Dict:
        """Get mutation history for a property"""
        return self._make_request(f"property/{property_id}/mutations")

# Initialize API client
mahabhulekh_client = MahabhulekhAPI()