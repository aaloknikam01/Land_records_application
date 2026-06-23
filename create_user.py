from models import create_user

# Create a test user
user = create_user('Test User', 'test@example.com', 'password123')

if user:
    print(f"User created successfully: {user.full_name} (ID: {user.id})")
    print("You can now log in with:")
    print("Email: test@example.com")
    print("Password: password123")
else:
    print("Failed to create user. Email might already be registered.")