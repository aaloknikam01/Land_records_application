from datetime import datetime, timedelta
import os
import base64
import hmac
import hashlib

# Secret key for JWT-like token generation
SECRET_KEY = os.getenv('SECRET_KEY', 'your-secret-key-here')

def create_token(user_id):
    expiration = datetime.utcnow() + timedelta(days=1)
    payload = f"{user_id}:{expiration.timestamp()}"
    signature = hmac.new(
        SECRET_KEY.encode(),
        payload.encode(),
        hashlib.sha256
    ).digest()
    token = base64.urlsafe_b64encode(f"{payload}:{signature.hex()}".encode()).decode()
    return token

def verify_token(token):
    try:
        decoded = base64.urlsafe_b64decode(token.encode()).decode()
        payload, signature = decoded.rsplit(':', 1)
        user_id, exp = payload.split(':')
        exp_datetime = datetime.fromtimestamp(float(exp))
        
        if datetime.utcnow() > exp_datetime:
            return None
            
        expected_signature = hmac.new(
            SECRET_KEY.encode(),
            payload.encode(),
            hashlib.sha256
        ).hexdigest()
        
        if hmac.compare_digest(signature, expected_signature):
            return int(user_id)
    except Exception:
        pass
    return None