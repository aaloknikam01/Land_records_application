from datetime import datetime
import hashlib
import os
import json

USERS_FILE = os.path.join('data', 'users.json')

class User:
    def __init__(self, id, full_name, email, password_hash=None):
        self.id = id
        self.full_name = full_name
        self.email = email
        self.password_hash = password_hash
        self.created_at = datetime.utcnow()
        self.last_login = None
    
    def set_password(self, password):
        salt = os.urandom(32)
        key = hashlib.pbkdf2_hmac(
            'sha256',
            password.encode('utf-8'),
            salt,
            100000,
            dklen=128
        )
        self.password_hash = (salt + key).hex()
    
    def check_password(self, password):
        # Convert hex string back to bytes
        password_bytes = bytes.fromhex(self.password_hash)
        salt = password_bytes[:32]
        key = password_bytes[32:]
        new_key = hashlib.pbkdf2_hmac(
            'sha256',
            password.encode('utf-8'),
            salt,
            100000,
            dklen=128
        )
        return new_key == key
    
    def to_dict(self):
        return {
            'id': self.id,
            'full_name': self.full_name,
            'email': self.email,
            'password_hash': self.password_hash,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'last_login': self.last_login.isoformat() if self.last_login else None
        }
    
    @staticmethod
    def from_dict(data):
        user = User(
            id=data['id'],
            full_name=data['full_name'],
            email=data['email'],
            password_hash=data['password_hash']
        )
        user.created_at = datetime.fromisoformat(data['created_at']) if data.get('created_at') else None
        user.last_login = datetime.fromisoformat(data['last_login']) if data.get('last_login') else None
        return user

def save_users(users):
    os.makedirs('data', exist_ok=True)
    with open(USERS_FILE, 'w') as f:
        json.dump([user.to_dict() for user in users], f, indent=2)

def load_users():
    try:
        with open(USERS_FILE, 'r') as f:
            users_data = json.load(f)
            return [User.from_dict(data) for data in users_data]
    except (FileNotFoundError, json.JSONDecodeError):
        return []

def get_user_by_email(email):
    users = load_users()
    return next((user for user in users if user.email == email), None)

def get_user_by_id(user_id):
    users = load_users()
    return next((user for user in users if user.id == user_id), None)

def create_user(full_name, email, password):
    users = load_users()
    if any(user.email == email for user in users):
        return None
    
    new_id = max((user.id for user in users), default=0) + 1
    user = User(id=new_id, full_name=full_name, email=email)
    user.set_password(password)
    
    users.append(user)
    save_users(users)
    return user