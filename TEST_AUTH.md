# Testing Authentication System

## Prerequisites

1. **MongoDB Connection**: You need a MongoDB URI
   - Local MongoDB: `mongodb://localhost:27017/punjabiLyrics`
   - MongoDB Atlas: Get from https://www.mongodb.com/cloud/atlas

2. **JWT Secret**: Generate with:
   ```bash
   openssl rand -hex 32
   ```
   Or use the generated one from the terminal output.

## Setup Steps

1. **Edit `server/.env` file** with:
   ```env
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_generated_jwt_secret
   PORT=3001
   NODE_ENV=development
   ```

2. **Start the server** (if not already running):
   ```bash
   cd server
   npm run dev
   ```

## Test 1: Seed Admin User

```bash
cd server
npm run seed:admin
```

**Expected Output:**
```
✅ Connected to MongoDB
✅ Admin user created successfully
   Email: admin@example.com
   Password: admin123
   Role: super_admin
```

**If admin already exists:**
```
⚠️  Admin user already exists
   Email: admin@example.com
```

## Test 2: Admin Login

### Using PowerShell (Invoke-WebRequest):
```powershell
$body = @{
    email = "admin@example.com"
    password = "admin123"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri http://localhost:3001/api/auth/admin/login `
    -Method POST `
    -ContentType "application/json" `
    -Body $body `
    -UseBasicParsing

$response.Content
```

### Using curl (if available):
```bash
curl -X POST http://localhost:3001/api/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "admin": {
    "id": "...",
    "email": "admin@example.com",
    "role": "super_admin"
  }
}
```

**Save the token** from the response for the next test.

## Test 3: Protected Route (Get Current Admin)

### Using PowerShell:
```powershell
$token = "YOUR_TOKEN_FROM_LOGIN_RESPONSE"

$headers = @{
    Authorization = "Bearer $token"
}

$response = Invoke-WebRequest -Uri http://localhost:3001/api/auth/admin/me `
    -Method GET `
    -Headers $headers `
    -UseBasicParsing

$response.Content
```

### Using curl:
```bash
curl http://localhost:3001/api/auth/admin/me \
  -H "Authorization: Bearer YOUR_TOKEN_FROM_LOGIN_RESPONSE"
```

**Expected Response:**
```json
{
  "success": true,
  "admin": {
    "_id": "...",
    "email": "admin@example.com",
    "role": "super_admin",
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```

## Test 4: Invalid Credentials

Test with wrong password:
```powershell
$body = @{
    email = "admin@example.com"
    password = "wrongpassword"
} | ConvertTo-Json

try {
    Invoke-WebRequest -Uri http://localhost:3001/api/auth/admin/login `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -UseBasicParsing
} catch {
    $_.Exception.Response.StatusCode
    $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
    $reader.ReadToEnd()
}
```

**Expected Response:** 401 Unauthorized
```json
{
  "error": "Unauthorized",
  "message": "Invalid email or password"
}
```

## Test 5: Missing/Invalid Token

Test protected route without token:
```powershell
try {
    Invoke-WebRequest -Uri http://localhost:3001/api/auth/admin/me `
        -Method GET `
        -UseBasicParsing
} catch {
    $_.Exception.Response.StatusCode
    $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
    $reader.ReadToEnd()
}
```

**Expected Response:** 401 Unauthorized
```json
{
  "error": "Unauthorized",
  "message": "No token provided. Please provide a Bearer token."
}
```

## Troubleshooting

### MongoDB Connection Error
- Check if MongoDB is running (if local)
- Verify MONGODB_URI is correct
- Check network access (if using Atlas)

### JWT Secret Error
- Ensure JWT_SECRET is set in .env
- JWT_SECRET should be at least 32 characters

### Admin Not Found
- Run seed script: `npm run seed:admin`
- Check MongoDB connection
- Verify admin was created in database

### Token Expired
- Default token expiry is 7 days
- Login again to get a new token

