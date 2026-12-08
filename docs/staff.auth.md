# Staff Authentication Guide (Web Developer)

## 🎯 Overview

Staff authentication uses **email + password** with email verification. Staff members work for businesses and have role-based permissions.

**Platform**: Web only (uses cookies)  
**Verification**: Email OTP  
**Features**: Business registration, staff invites, role-based access

---

## 🔐 Authentication Flow Diagrams

### 1. Complete Business Onboarding Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                   BUSINESS ONBOARDING FLOW                           │
└─────────────────────────────────────────────────────────────────────┘

Web Frontend              Backend Server            Email Service
    │                          │                          │
    │ 1. Verify Business       │                          │
    │    (Government API)      │                          │
    │                          │                          │
    │ 2. POST /business/verify │                          │
    │    {                     │                          │
    │      tin: "123456789",   │                          │
    │      name: "Tech Corp",  │                          │
    │      registration: "...",│                          │
    │      address: "...",     │                          │
    │      date: "01.01.2020"  │                          │
    │    }                     │                          │
    ├─────────────────────────>│                          │
    │                          │ 3. Check TIN unique      │
    │                          │ 4. Create Business       │
    │                          │ 5. Create Wallet         │
    │                          │ 6. Generate QR code      │
    │                          │ 7. Set DID cookie        │
    │                          │    (if not exists)       │
    │                          │                          │
    │ 8. Response 200          │                          │
    │    {                     │                          │
    │      data: {             │                          │
    │        _id: "biz_id",    │                          │
    │        tin: "...",       │                          │
    │        status: 1,        │                          │
    │        ...               │                          │
    │      }                   │                          │
    │    }                     │                          │
    │<─────────────────────────┤                          │
    │                          │                          │
    │ 9. Show owner signup     │                          │
    │    form with BID         │                          │
    │                          │                          │
    │ 10. POST /signup         │                          │
    │     {                    │                          │
    │       BID: "biz_id",     │                          │
    │       email: "owner@...",│                          │
    │       name: "John Doe",  │                          │
    │       password: "..."    │                          │
    │     }                    │                          │
    ├─────────────────────────>│                          │
    │                          │ 11. Check email unique   │
    │                          │ 12. Verify BID exists    │
    │                          │ 13. Hash password        │
    │                          │ 14. Create Staff (owner) │
    │                          │ 15. Set as business owner│
    │                          │ 16. Generate OTP         │
    │                          │                          │
    │                          │ 17. Send email           │
    │                          ├─────────────────────────>│
    │ 18. Response 200 {}      │                          │
    │<─────────────────────────┤                          │
    │                          │                          │
    │ 19. Show OTP screen      │                          │
    │                          │                          │
    │ 20. User enters OTP      │                          │
    │                          │                          │
    │ 21. POST /verify/email   │                          │
    │     {                    │                          │
    │       email: "owner@...",│                          │
    │       otp: "123456"      │                          │
    │     }                    │                          │
    ├─────────────────────────>│                          │
    │                          │ 22. Verify OTP           │
    │                          │ 23. Update staff status  │
    │                          │ 24. Sign temp token      │
    │                          │ 25. Set Temporary cookie │
    │                          │                          │
    │ 26. Response 200 {}      │                          │
    │<─────────────────────────┤                          │
    │                          │                          │
    │ 27. Redirect to signin   │                          │
    │                          │                          │
```

### 2. Staff Signin Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                        SIGNIN FLOW                                   │
└─────────────────────────────────────────────────────────────────────┘

Web Frontend              Backend Server            Email Service
    │                          │                          │
    │ 1. POST /signin          │                          │
    │    {                     │                          │
    │      email: "staff@...", │                          │
    │      password: "..."     │                          │
    │    }                     │                          │
    │    Cookies: DID=uuid     │                          │
    ├─────────────────────────>│                          │
    │                          │ 2. Find staff by email   │
    │                          │ 3. Verify password       │
    │                          │ 4. Check device exists   │
    │                          │                          │
    │                          ├──── NEW DEVICE? ─────────┤
    │                          │                          │
    │                          │ YES:                     │
    │                          │ 5. Add device to list    │
    │                          │ 6. Generate OTP          │
    │                          │                          │
    │                          │ 7. Send verification     │
    │                          ├─────────────────────────>│
    │                          │                          │
    │ 8. Response 308          │                          │
    │    (Verification needed) │                          │
    │<─────────────────────────┤                          │
    │                          │                          │
    │ 9. Show OTP screen       │                          │
    │                          │                          │
    │ 10. Verify OTP flow...   │                          │
    │                          │                          │
    │                          │ NO (Known device):       │
    │                          │ 11. Update device info   │
    │                          │ 12. Update lastLogin     │
    │                          │ 13. Sign JWT tokens      │
    │                          │ 14. Set Access cookie    │
    │                          │ 15. Set Refresh cookie   │
    │                          │                          │
    │ 16. Response 200 {}      │                          │
    │<─────────────────────────┤                          │
    │                          │                          │
    │ 17. Redirect to dashboard│                          │
    │                          │                          │
```

### 3. Staff Invite Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                      STAFF INVITE FLOW                               │
└─────────────────────────────────────────────────────────────────────┘

Owner/Admin             Backend Server           New Staff          Email
    │                        │                       │                │
    │ 1. POST /invite/create │                       │                │
    │    {                   │                       │                │
    │      email: "new@...", │                       │                │
    │      role: 3,          │                       │                │
    │      permissions: {...}│                       │                │
    │    }                   │                       │                │
    │    Headers: Access     │                       │                │
    ├───────────────────────>│                       │                │
    │                        │ 2. Check auth         │                │
    │                        │ 3. Verify email unique│                │
    │                        │ 4. Generate UUID token│                │
    │                        │ 5. Create Invite      │                │
    │                        │                       │                │
    │                        │ 6. TODO: Send email   │                │
    │                        │    with invite link   │                │
    │                        │    (not implemented)  │                │
    │                        │                       │                │
    │ 7. Response 200        │                       │                │
    │    { token, email }    │                       │                │
    │<───────────────────────┤                       │                │
    │                        │                       │                │
    │ 8. Share invite link   │                       │                │
    │    manually            ├──────────────────────────────────────>│
    │                        │                       │                │
    │                        │                       │ 9. Click link  │
    │                        │                       │    with token  │
    │                        │                       │                │
    │                        │ 10. POST /invite/check│                │
    │                        │<──────────────────────┤                │
    │                        │ 11. Verify token      │                │
    │                        │ 12. Check not expired │                │
    │                        │ 13. Set DID cookie    │                │
    │                        │                       │                │
    │                        │ 14. Response 200      │                │
    │                        │     { email: "..." }  │                │
    │                        ├──────────────────────>│                │
    │                        │                       │                │
    │                        │                       │ 15. Show signup│
    │                        │                       │     form       │
    │                        │                       │                │
    │                        │ 16. POST /invite/accept│               │
    │                        │     {                 │                │
    │                        │       token: "uuid",  │                │
    │                        │       name: "Jane",   │                │
    │                        │       password: "..." │                │
    │                        │     }                 │                │
    │                        │<──────────────────────┤                │
    │                        │ 17. Verify invite     │                │
    │                        │ 18. Hash password     │                │
    │                        │ 19. Create Staff      │                │
    │                        │ 20. Mark invite used  │                │
    │                        │ 21. Send OTP email    │                │
    │                        │                       │                │
    │                        │ 22. Response 200 {}   │                │
    │                        ├──────────────────────>│                │
    │                        │                       │                │
    │                        │                       │ 23. Verify email│
    │                        │                       │     with OTP   │
    │                        │                       │                │
```

---

## 📮 Postman Collection

### Base URL
```
http://localhost:4000/api/v1/staff/auth
```

### Important Note on Cookies
Staff auth uses cookies (not headers like mobile). Make sure:
1. Postman > Settings > "Send cookies with requests" is ON
2. Postman > Settings > "Automatically follow redirects" is OFF (to see 308 responses)

---

## 1️⃣ Verify Business

**Endpoint:** `POST {{base_url}}/business/verify`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "tin": "123456789",
  "name": "Tech Corp LLC",
  "registration": "REG123456",
  "address": "Tashkent, Mirzo Ulugbek District",
  "date": "15.03.2020"
}
```

**Response (200 OK):**
```json
{
  "data": {
    "_id": "65a98f412c8d40008f123456",
    "tin": "123456789",
    "name": "Tech Corp LLC",
    "registration": "REG123456",
    "address": "Tashkent, Mirzo Ulugbek District",
    "registeredAt": 1584230400000,
    "status": 1,
    "createdAt": 1706774400000
  }
}
```

**Postman Tests:**
```javascript
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Business ID returned", function () {
    var jsonData = pm.response.json();
    pm.expect(jsonData.data).to.have.property('_id');
    pm.environment.set("business_id", jsonData.data._id);
});

pm.test("DID cookie set", function () {
    pm.expect(pm.cookies.has('DID')).to.be.true;
});
```

**Notes:**
- Date format: DD.MM.YYYY
- TIN must be unique
- Automatically creates Wallet for business
- Generates QR code for business
- Sets DID cookie if not present

---

## 2️⃣ Staff Signup (First Owner)

**Endpoint:** `POST {{base_url}}/signup`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "BID": "{{business_id}}",
  "email": "owner@techcorp.uz",
  "name": "John Doe",
  "password": "SecurePass123"
}
```

**Response (200 OK):**
```json
{}
```

**Postman Tests:**
```javascript
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Save email for next step", function () {
    var requestBody = JSON.parse(pm.request.body.raw);
    pm.environment.set("staff_email", requestBody.email);
});
```

**Notes:**
- OTP sent to email
- Business must not already have owner
- Creates staff with role=1 (owner)
- Status=1 (not verified yet)

---

## 3️⃣ Verify Email (OTP)

**Endpoint:** `POST {{base_url}}/verify/email`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "email": "{{staff_email}}",
  "otp": "123456"
}
```

**Response (200 OK):**
```json
{}
```

**Postman Tests:**
```javascript
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Temporary cookie set", function () {
    pm.expect(pm.cookies.has('Temporary')).to.be.true;
});
```

**Notes:**
- Updates staff status to 2 (verified)
- Sets temporary token cookie
- OTP expires in 5 minutes

---

## 4️⃣ Resend OTP

**Endpoint:** `POST {{base_url}}/verify/resend`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "email": "{{staff_email}}"
}
```

**Response (200 OK):**
```json
{}
```

---

## 5️⃣ Staff Signin

**Endpoint:** `POST {{base_url}}/signin`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "email": "owner@techcorp.uz",
  "password": "SecurePass123"
}
```

**Response (200 OK - Known Device):**
```json
{}
```

**Response (308 - New Device, Verification Required):**
```json
{}
```

**Postman Tests:**
```javascript
pm.test("Status code is 200 or 308", function () {
    pm.expect(pm.response.code).to.be.oneOf([200, 308]);
});

pm.test("Access cookie set on 200", function () {
    if (pm.response.code === 200) {
        pm.expect(pm.cookies.has('Access')).to.be.true;
        pm.expect(pm.cookies.has('Refresh')).to.be.true;
    }
});

pm.test("New device requires verification", function () {
    if (pm.response.code === 308) {
        console.log("New device detected. Check email for OTP.");
    }
});
```

**Notes:**
- Sets DID cookie if not present
- Checks if device_id exists in staff.devices[]
- Known device: Sets Access + Refresh cookies
- New device: Sends OTP, returns 308

---

## 6️⃣ Forgot Password - Send OTP

**Endpoint:** `POST {{base_url}}/forgot/otp`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "email": "owner@techcorp.uz"
}
```

**Response (200 OK):**
```json
{}
```

---

## 7️⃣ Forgot Password - Verify OTP

**Endpoint:** `POST {{base_url}}/forgot/verify`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "email": "owner@techcorp.uz",
  "otp": "123456"
}
```

**Response (200 OK):**
```json
{}
```

**Postman Tests:**
```javascript
pm.test("Temporary cookie set", function () {
    pm.expect(pm.cookies.has('Temporary')).to.be.true;
});
```

---

## 8️⃣ Forgot Password - Reset

**Endpoint:** `POST {{base_url}}/forgot/reset`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "password": "NewSecurePass123"
}
```

**Response (200 OK):**
```json
{}
```

**Postman Tests:**
```javascript
pm.test("Temporary cookie cleared", function () {
    pm.expect(pm.cookies.has('Temporary')).to.be.false;
});
```

---

## 🔐 Staff Invite Endpoints

### 9️⃣ Create Invite (Protected)

**Endpoint:** `POST {{base_url}}/invite/create`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "email": "recruiter@techcorp.uz",
  "role": 3,
  "permissions": {
    "manageJobs": true,
    "manageApplicants": true,
    "manageTeam": false,
    "manageBilling": false
  }
}
```

**Response (200 OK):**
```json
{
  "data": {
    "_id": "65a98f412c8d40008f789012",
    "BID": "65a98f412c8d40008f123456",
    "email": "recruiter@techcorp.uz",
    "role": 3,
    "token": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "permissions": {
      "manageJobs": true,
      "manageApplicants": true,
      "manageTeam": false,
      "manageBilling": false
    },
    "status": 1,
    "createdAt": 1706774400000,
    "expiresAt": 1707379200000
  }
}
```

**Postman Tests:**
```javascript
pm.test("Invite token returned", function () {
    var jsonData = pm.response.json();
    pm.expect(jsonData.data).to.have.property('token');
    pm.environment.set("invite_token", jsonData.data.token);
});
```

**Notes:**
- Must be authenticated (Access cookie required)
- Email must not already be in use
- Token expires in 7 days
- Roles: 1-owner, 2-admin, 3-recruiter, 4-viewer

---

## 🔟 Check Invite Token

**Endpoint:** `POST {{base_url}}/invite/check`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "token": "{{invite_token}}"
}
```

**Response (200 OK):**
```json
{
  "email": "recruiter@techcorp.uz"
}
```

**Postman Tests:**
```javascript
pm.test("Email returned", function () {
    var jsonData = pm.response.json();
    pm.expect(jsonData).to.have.property('email');
});

pm.test("DID cookie set", function () {
    pm.expect(pm.cookies.has('DID')).to.be.true;
});
```

---

## 1️⃣1️⃣ Accept Invite

**Endpoint:** `POST {{base_url}}/invite/accept`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "token": "{{invite_token}}",
  "name": "Jane Smith",
  "password": "SecurePass123"
}
```

**Response (200 OK):**
```json
{}
```

**Notes:**
- Creates staff account
- Marks invite as used (status=2)
- Sends OTP to email
- Requires email verification before signin

---

## 1️⃣2️⃣ Get Invites (Protected)

**Endpoint:** `GET {{base_url}}/invite/list`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Response (200 OK):**
```json
{
  "data": {
    "invites": [
      {
        "_id": "65a98f412c8d40008f789012",
        "email": "recruiter@techcorp.uz",
        "role": 3,
        "status": 1,
        "token": "a1b2c3d4...",
        "createdAt": 1706774400000,
        "expiresAt": 1707379200000
      }
    ]
  }
}
```

**Notes:**
- Only returns pending invites (status=1)
- Must be authenticated

---

## 1️⃣3️⃣ Cancel Invite (Protected)

**Endpoint:** `DELETE {{base_url}}/invite/:id`

**Example:** `DELETE {{base_url}}/invite/65a98f412c8d40008f789012`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Response (200 OK):**
```json
{}
```

---

## 1️⃣4️⃣ Check Email Availability

**Endpoint:** `GET {{base_url}}/check/email/:email`

**Example:** `GET {{base_url}}/check/email/newstaff@techcorp.uz`

**Response (200 OK):**
```json
{}
```

**Response (400 Bad Request):**
```json
{
  "error": "Email already in use"
}
```

---

## 1️⃣5️⃣ Check TIN Availability

**Endpoint:** `GET {{base_url}}/check/tin/:tin`

**Example:** `GET {{base_url}}/check/tin/123456789`

**Response (200 OK):**
```json
{}
```

**Response (400 Bad Request):**
```json
{
  "error": "Business already registered"
}
```

---

## 1️⃣6️⃣ Signout

**Endpoint:** `POST {{base_url}}/signout`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Response (200 OK):**
```json
{}
```

**Postman Tests:**
```javascript
pm.test("Cookies cleared", function () {
    pm.expect(pm.cookies.has('Access')).to.be.false;
    pm.expect(pm.cookies.has('Refresh')).to.be.false;
});
```

---

## 🔄 Token Refresh

**Endpoint:** `POST http://localhost:4000/api/v1/refresh`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:** (empty)

**Response (200 OK):**
```json
{
  "ok": true
}
```

**Notes:**
- Uses Refresh cookie automatically
- Sets new Access + Refresh cookies
- If refresh fails, user must signin again

---

## 🎯 Staff Roles & Permissions

### Role Levels (Lower = More Power)
```
1. Owner       - Full access, created during business setup
2. Admin       - Almost full access, can't delete business
3. Recruiter   - Manage jobs and applicants
4. Viewer      - Read-only access
```

### Permission Structure
```typescript
permissions: {
  manageJobs: boolean,        // Create/edit/delete job posts
  manageApplicants: boolean,  // Review applications, change stages
  manageTeam: boolean,        // Invite/remove staff members
  manageBilling: boolean      // Access payment settings
}
```

### Example Permission Sets

**Owner (Role 1):**
```json
{
  "manageJobs": true,
  "manageApplicants": true,
  "manageTeam": true,
  "manageBilling": true
}
```

**Admin (Role 2):**
```json
{
  "manageJobs": true,
  "manageApplicants": true,
  "manageTeam": true,
  "manageBilling": false
}
```

**Recruiter (Role 3):**
```json
{
  "manageJobs": true,
  "manageApplicants": true,
  "manageTeam": false,
  "manageBilling": false
}
```

**Viewer (Role 4):**
```json
{
  "manageJobs": false,
  "manageApplicants": false,
  "manageTeam": false,
  "manageBilling": false
}
```

---

## 🔒 Making Authenticated Requests

After signin, cookies are automatically sent with every request:

```javascript
// No special headers needed - cookies are automatic
fetch('/api/v1/staff/jobs', {
  method: 'GET',
  credentials: 'include', // Important!
  headers: {
    'Content-Type': 'application/json'
  }
});
```

**In Postman:**
- Cookies are managed automatically
- Make sure "Send cookies with requests" is enabled

---

## 📊 Cookie Summary

| Cookie | When Set | Lifespan | Purpose |
|--------|----------|----------|---------|
| DID | First visit | 1 year | Device identification |
| Temporary | Email verification | 1 hour | Short-term verification |
| Access | After signin | 4 hours | API authentication |
| Refresh | After signin | 7 days | Token refresh |

---

## 🐛 Common Issues

### "Business already has owner"
- Each business can only have one owner (role=1)
- Use invite system for additional staff

### "Email already in use"
- Check with /check/email endpoint first
- Email must be unique across all staff

### "Invite expired"
- Invites expire after 7 days
- Create a new invite

### "New device detected" (308 response)
- Normal behavior for security
- User must verify email with OTP
- Then can signin normally

### Cookies not working
- Verify "credentials: 'include'" in fetch
- Check CORS settings allow credentials
- Ensure frontend/backend URLs match

---

## 📝 Complete Postman Collection JSON

```json
{
  "info": {
    "name": "Staff Auth API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "variable": [
    {
      "key": "base_url",
      "value": "http://localhost:4000/api/v1/staff/auth"
    }
  ],
  "item": [
    {
      "name": "1. Verify Business",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/business/verify",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"tin\": \"123456789\",\n  \"name\": \"Tech Corp LLC\",\n  \"registration\": \"REG123456\",\n  \"address\": \"Tashkent, Mirzo Ulugbek District\",\n  \"date\": \"15.03.2020\"\n}"
        }
      }
    },
    {
      "name": "2. Staff Signup",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/signup",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"BID\": \"{{business_id}}\",\n  \"email\": \"owner@techcorp.uz\",\n  \"name\": \"John Doe\",\n  \"password\": \"SecurePass123\"\n}"
        }
      }
    },
    {
      "name": "3. Verify Email",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/verify/email",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"email\": \"{{staff_email}}\",\n  \"otp\": \"123456\"\n}"
        }
      }
    },
    {
      "name": "4. Resend OTP",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/verify/resend",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"email\": \"{{staff_email}}\"\n}"
        }
      }
    },
    {
      "name": "5. Signin",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/signin",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"email\": \"owner@techcorp.uz\",\n  \"password\": \"SecurePass123\"\n}"
        }
      }
    },
    {
      "name": "6. Forgot Password - OTP",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/forgot/otp",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"email\": \"owner@techcorp.uz\"\n}"
        }
      }
    },
    {
      "name": "7. Forgot Password - Verify",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/forgot/verify",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"email\": \"owner@techcorp.uz\",\n  \"otp\": \"123456\"\n}"
        }
      }
    },
    {
      "name": "8. Forgot Password - Reset",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/forgot/reset",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"password\": \"NewSecurePass123\"\n}"
        }
      }
    },
    {
      "name": "9. Create Invite",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/invite/create",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"email\": \"recruiter@techcorp.uz\",\n  \"role\": 3,\n  \"permissions\": {\n    \"manageJobs\": true,\n    \"manageApplicants\": true,\n    \"manageTeam\": false,\n    \"manageBilling\": false\n  }\n}"
        }
      }
    },
    {
      "name": "10. Check Invite",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/invite/check",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"token\": \"{{invite_token}}\"\n}"
        }
      }
    },
    {
      "name": "11. Accept Invite",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/invite/accept",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"token\": \"{{invite_token}}\",\n  \"name\": \"Jane Smith\",\n  \"password\": \"SecurePass123\"\n}"
        }
      }
    },
    {
      "name": "12. Get Invites",
      "request": {
        "method": "GET",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/invite/list"
      }
    },
    {
      "name": "13. Cancel Invite",
      "request": {
        "method": "DELETE",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/invite/65a98f412c8d40008f789012"
      }
    },
    {
      "name": "14. Check Email",
      "request": {
        "method": "GET",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/check/email/newstaff@techcorp.uz"
      }
    },
    {
      "name": "15. Check TIN",
      "request": {
        "method": "GET",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/check/tin/123456789"
      }
    },
    {
      "name": "16. Signout",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "{{base_url}}/signout"
      }
    },
    {
      "name": "17. Refresh Token",
      "request": {
        "method": "POST",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": "http://localhost:4000/api/v1/refresh"
      }
    }
  ]
}
```

---

## 🚀 Frontend Integration Example

```typescript
// authService.ts
class StaffAuthService {
  private baseURL = 'http://localhost:4000/api/v1/staff/auth';

  async verifyBusiness(data: {
    tin: string;
    name: string;
    registration: string;
    address: string;
    date: string;
  }) {
    const response = await fetch(`${this.baseURL}/business/verify`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    return await response.json();
  }

  async signup(data: {
    BID: string;
    email: string;
    name: string;
    password: string;
  }) {
    const response = await fetch(`${this.baseURL}/signup`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }
  }

  async verifyEmail(email: string, otp: string) {
    const response = await fetch(`${this.baseURL}/verify/email`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }
  }

  async signin(email: string, password: string) {
    const response = await fetch(`${this.baseURL}/signin`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (response.status === 308) {
      // New device - requires email verification
      return { newDevice: true };
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    return { newDevice: false };
  }

  async createInvite(data: {
    email: string;
    role: number;
    permissions: any;
  }) {
    const response = await fetch(`${this.baseURL}/invite/create`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    return await response.json();
  }

  async signout() {
    await fetch(`${this.baseURL}/signout`, {
      method: 'POST',
      credentials: 'include',
    });
  }
}

export default new StaffAuthService();
```

---

That's everything for staff authentication! 🎯