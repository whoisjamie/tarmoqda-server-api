# Admin Authentication Guide (Platform Administrator)

## 🎯 Overview

Admin authentication is for platform moderators and administrators. Simple **email + password** authentication with role-based access.

**Platform**: Web only (uses cookies)  
**Roles**: Superadmin (full access) and Moderator (content review)  
**Features**: Admin management, content moderation, platform oversight

---

## 🔐 Authentication Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                       ADMIN AUTH FLOW                                │
└─────────────────────────────────────────────────────────────────────┘

Admin Web Panel           Backend Server
    │                          │
    │ 1. POST /signin          │
    │    {                     │
    │      email: "admin@...", │
    │      password: "..."     │
    │    }                     │
    ├─────────────────────────>│
    │                          │ 2. Find admin by email
    │                          │ 3. Check status (suspended?)
    │                          │ 4. Verify password (bcrypt)
    │                          │ 5. Update device info
    │                          │ 6. Update lastLogin
    │                          │ 7. Sign JWT tokens
    │                          │ 8. Set Access cookie
    │                          │ 9. Set Refresh cookie
    │                          │ 10. Set DID cookie (if needed)
    │                          │
    │ 11. Response 200 {}      │
    │<─────────────────────────┤
    │                          │
    │ 12. Redirect to          │
    │     admin dashboard      │
    │                          │
```

---

## 📮 Postman Collection

### Base URL
```
http://localhost:4000/api/v1/admin/auth
```

### Important Notes
- Admin auth uses cookies (web only)
- Must enable "Send cookies with requests" in Postman
- First admin must be created manually via script

---

## 🔧 Initial Setup - Create First Admin

Before you can signin, you need to create the first superadmin manually:

```typescript
// scripts/createFirstAdmin.ts
import { Admin } from "./models/Admin";
import { password } from "bun";
import mongoose from "mongoose";

async function createFirstAdmin() {
  await mongoose.connect(process.env.MONGO_URI || "");

  const hashed = await password.hash("YourStrongPassword123", {
    algorithm: "bcrypt",
    cost: 10,
  });

  const admin = await Admin.create({
    email: "admin@yourplatform.uz",
    name: "Super Admin",
    password: hashed,
    role: 1, // Superadmin
    status: 1, // Active
  });

  console.log("✅ First admin created!");
  console.log("Email:", admin.email);
  console.log("Role:", admin.role === 1 ? "Superadmin" : "Moderator");

  await mongoose.disconnect();
  process.exit(0);
}

createFirstAdmin().catch(console.error);
```

**Run it:**
```bash
bun run scripts/createFirstAdmin.ts
```

---

## 1️⃣ Admin Signin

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
  "email": "admin@yourplatform.uz",
  "password": "YourStrongPassword123"
}
```

**Response (200 OK):**
```json
{}
```

**Response (400 Bad Request):**
```json
{
  "error": "Invalid credentials"
}
// or
{
  "error": "Account suspended"
}
```

**Postman Tests:**
```javascript
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Access cookie set", function () {
    pm.expect(pm.cookies.has('Access')).to.be.true;
});

pm.test("Refresh cookie set", function () {
    pm.expect(pm.cookies.has('Refresh')).to.be.true;
});

pm.test("DID cookie set", function () {
    pm.expect(pm.cookies.has('DID')).to.be.true;
});
```

**Notes:**
- Sets Access, Refresh, and DID cookies
- Suspended admins (status=2) cannot signin
- Password must match bcrypt hash

---

## 2️⃣ Create New Admin (Superadmin Only)

**Endpoint:** `POST {{base_url}}/create`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "email": "moderator@yourplatform.uz",
  "name": "John Moderator",
  "password": "SecurePass123",
  "role": 2
}
```

**Response (200 OK):**
```json
{
  "data": {
    "_id": "65a98f412c8d40008f123456",
    "email": "moderator@yourplatform.uz",
    "name": "John Moderator",
    "role": 2,
    "status": 1,
    "createdAt": 1706774400000
  }
}
```

**Response (403 Forbidden):**
```json
{
  "error": "Superadmin access required"
}
```

**Postman Tests:**
```javascript
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Admin created", function () {
    var jsonData = pm.response.json();
    pm.expect(jsonData.data).to.have.property('_id');
    pm.expect(jsonData.data.role).to.equal(2);
});
```

**Notes:**
- Only superadmin (role=1) can create new admins
- Role must be 1 (superadmin) or 2 (moderator)
- Email must be unique
- Password is automatically hashed

---

## 3️⃣ List All Admins (Superadmin Only)

**Endpoint:** `GET {{base_url}}/list`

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
    "admins": [
      {
        "_id": "65a98f412c8d40008f123456",
        "email": "admin@yourplatform.uz",
        "name": "Super Admin",
        "role": 1,
        "status": 1,
        "lastLogin": 1706774400000,
        "createdAt": 1706774400000
      },
      {
        "_id": "65a98f412c8d40008f123457",
        "email": "moderator@yourplatform.uz",
        "name": "John Moderator",
        "role": 2,
        "status": 1,
        "lastLogin": 1706774400000,
        "createdAt": 1706774400000
      }
    ]
  }
}
```

**Postman Tests:**
```javascript
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Admins array returned", function () {
    var jsonData = pm.response.json();
    pm.expect(jsonData.data.admins).to.be.an('array');
});
```

**Notes:**
- Password is excluded from response
- Only superadmin can view this list

---

## 4️⃣ Suspend Admin (Superadmin Only)

**Endpoint:** `POST {{base_url}}/suspend/:id`

**Example:** `POST {{base_url}}/suspend/65a98f412c8d40008f123457`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "reason": "Policy violation - unauthorized access attempt"
}
```

**Response (200 OK):**
```json
{}
```

**Response (400 Bad Request):**
```json
{
  "error": "Cannot suspend superadmin"
}
```

**Postman Tests:**
```javascript
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});
```

**Notes:**
- Cannot suspend superadmins (role=1)
- Suspended admin cannot signin (status=2)
- Reason is optional but recommended

---

## 5️⃣ Reactivate Admin (Superadmin Only)

**Endpoint:** `POST {{base_url}}/reactivate/:id`

**Example:** `POST {{base_url}}/reactivate/65a98f412c8d40008f123457`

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
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});
```

**Notes:**
- Changes admin status from 2 (suspended) to 1 (active)
- Admin can signin again after reactivation

---

## 6️⃣ Change Password

**Endpoint:** `POST {{base_url}}/password/change`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Request Body:**
```json
{
  "currentPassword": "YourStrongPassword123",
  "newPassword": "NewStrongerPassword456"
}
```

**Response (200 OK):**
```json
{}
```

**Response (400 Bad Request):**
```json
{
  "error": "Current password incorrect"
}
```

**Postman Tests:**
```javascript
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});
```

**Notes:**
- Must verify current password before changing
- New password is automatically hashed
- Works for both superadmin and moderator

---

## 7️⃣ Signout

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
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Cookies cleared", function () {
    pm.expect(pm.cookies.has('Access')).to.be.false;
    pm.expect(pm.cookies.has('Refresh')).to.be.false;
});
```

**Notes:**
- Clears Access and Refresh cookies
- DID cookie remains (device tracking)

---

## 8️⃣ Refresh Token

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

**Postman Tests:**
```javascript
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("New cookies set", function () {
    pm.expect(pm.cookies.has('Access')).to.be.true;
    pm.expect(pm.cookies.has('Refresh')).to.be.true;
});
```

**Notes:**
- Uses Refresh cookie automatically
- Sets new Access + Refresh cookies
- If refresh fails, admin must signin again

---

## 🎯 Admin Roles Explained

### Role 1: Superadmin

**Full Platform Access:**
- ✅ Create new admins
- ✅ Suspend/reactivate admins
- ✅ View all admins
- ✅ Verify businesses
- ✅ Moderate job posts
- ✅ Handle reports
- ✅ View analytics
- ✅ Manage system settings
- ❌ Cannot be suspended

**Use Case:** Platform owner, CTO, Head of Operations

---

### Role 2: Moderator

**Content Moderation Only:**
- ❌ Cannot create/manage admins
- ❌ Cannot verify businesses
- ✅ Review and moderate job posts
- ✅ Handle user reports
- ✅ View basic analytics
- ❌ Cannot access system settings
- ✅ Can be suspended by superadmin

**Use Case:** Content moderator, support team member

---

## 🔒 Making Authenticated Requests

After signin, cookies are automatically sent:

```javascript
// Example: Get reports for moderation
fetch('/api/v1/admin/reports', {
  method: 'GET',
  credentials: 'include', // Important!
  headers: {
    'Content-Type': 'application/json'
  }
});
```

**Protected Route Example:**
```typescript
// Backend route requiring admin auth
router.get('/reports', check, requireAdmin, async (req: Auth, res) => {
  const adminId = req.user?.id;
  const adminRole = req.user?.role; // 1 or 2
  
  // Fetch reports...
});
```

---

## 📊 Cookie Summary

| Cookie | When Set | Lifespan | Purpose |
|--------|----------|----------|---------|
| DID | First visit | 1 year | Device identification |
| Access | After signin | 4 hours | API authentication |
| Refresh | After signin | 7 days | Token refresh |

---

## ⚠️ Error Responses

### 400 Bad Request
```json
{
  "error": "Missing required fields"
}
// or
{
  "error": "Invalid credentials"
}
// or
{
  "error": "Cannot suspend superadmin"
}
// or
{
  "error": "Current password incorrect"
}
```

### 401 Unauthorized
```json
{
  "error": "Access token missing"
}
```

### 403 Forbidden
```json
{
  "error": "Superadmin access required"
}
// or
{
  "error": "Admin access only"
}
```

### 404 Not Found
```json
{
  "error": "Admin not found"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error"
}
```

---

## 📝 Complete Postman Collection JSON

```json
{
  "info": {
    "name": "Admin Auth API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "variable": [
    {
      "key": "base_url",
      "value": "http://localhost:4000/api/v1/admin/auth"
    }
  ],
  "item": [
    {
      "name": "1. Admin Signin",
      "request": {
        "method": "POST",
        "header": [
          {"key": "Content-Type", "value": "application/json"}
        ],
        "url": "{{base_url}}/signin",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"email\": \"admin@yourplatform.uz\",\n  \"password\": \"YourStrongPassword123\"\n}"
        }
      }
    },
    {
      "name": "2. Create Admin (Superadmin)",
      "request": {
        "method": "POST",
        "header": [
          {"key": "Content-Type", "value": "application/json"}
        ],
        "url": "{{base_url}}/create",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"email\": \"moderator@yourplatform.uz\",\n  \"name\": \"John Moderator\",\n  \"password\": \"SecurePass123\",\n  \"role\": 2\n}"
        }
      }
    },
    {
      "name": "3. List All Admins (Superadmin)",
      "request": {
        "method": "GET",
        "header": [
          {"key": "Content-Type", "value": "application/json"}
        ],
        "url": "{{base_url}}/list"
      }
    },
    {
      "name": "4. Suspend Admin (Superadmin)",
      "request": {
        "method": "POST",
        "header": [
          {"key": "Content-Type", "value": "application/json"}
        ],
        "url": "{{base_url}}/suspend/65a98f412c8d40008f123457",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"reason\": \"Policy violation\"\n}"
        }
      }
    },
    {
      "name": "5. Reactivate Admin (Superadmin)",
      "request": {
        "method": "POST",
        "header": [
          {"key": "Content-Type", "value": "application/json"}
        ],
        "url": "{{base_url}}/reactivate/65a98f412c8d40008f123457"
      }
    },
    {
      "name": "6. Change Password",
      "request": {
        "method": "POST",
        "header": [
          {"key": "Content-Type", "value": "application/json"}
        ],
        "url": "{{base_url}}/password/change",
        "body": {
          "mode": "raw",
          "raw": "{\n  \"currentPassword\": \"YourStrongPassword123\",\n  \"newPassword\": \"NewStrongerPassword456\"\n}"
        }
      }
    },
    {
      "name": "7. Signout",
      "request": {
        "method": "POST",
        "header": [
          {"key": "Content-Type", "value": "application/json"}
        ],
        "url": "{{base_url}}/signout"
      }
    },
    {
      "name": "8. Refresh Token",
      "request": {
        "method": "POST",
        "header": [
          {"key": "Content-Type", "value": "application/json"}
        ],
        "url": "http://localhost:4000/api/v1/refresh"
      }
    }
  ]
}
```

---

## 🚀 Frontend Integration Example

```typescript
// adminAuthService.ts
class AdminAuthService {
  private baseURL = 'http://localhost:4000/api/v1/admin/auth';

  async signin(email: string, password: string) {
    const response = await fetch(`${this.baseURL}/signin`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }
  }

  async createAdmin(data: {
    email: string;
    name: string;
    password: string;
    role: number;
  }) {
    const response = await fetch(`${this.baseURL}/create`, {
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

  async listAdmins() {
    const response = await fetch(`${this.baseURL}/list`, {
      method: 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    return await response.json();
  }

  async suspendAdmin(adminId: string, reason: string) {
    const response = await fetch(`${this.baseURL}/suspend/${adminId}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }
  }

  async reactivateAdmin(adminId: string) {
    const response = await fetch(`${this.baseURL}/reactivate/${adminId}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }
  }

  async changePassword(currentPassword: string, newPassword: string) {
    const response = await fetch(`${this.baseURL}/password/change`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }
  }

  async signout() {
    await fetch(`${this.baseURL}/signout`, {
      method: 'POST',
      credentials: 'include',
    });
  }

  async refreshToken() {
    const response = await fetch('http://localhost:4000/api/v1/refresh', {
      method: 'POST',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Token refresh failed');
    }

    return await response.json();
  }
}

export default new AdminAuthService();
```

---

## 🎯 Admin Workflow Examples

### Example 1: Create Moderator
```typescript
// Superadmin creates a new moderator
await adminAuth.createAdmin({
  email: 'moderator@platform.uz',
  name: 'Content Moderator',
  password: 'SecurePass123',
  role: 2, // Moderator
});

// New moderator can now signin and moderate content
```

### Example 2: Suspend Problematic Admin
```typescript
// Superadmin suspends admin for policy violation
await adminAuth.suspendAdmin(
  '65a98f412c8d40008f123457',
  'Multiple policy violations - unauthorized data access'
);

// Admin can no longer signin
```

### Example 3: Admin Changes Own Password
```typescript
// Any admin can change their password
await adminAuth.changePassword(
  'OldPassword123',
  'NewStrongerPassword456'
);

// Next signin uses new password
```

---

## 🐛 Common Issues

### "Account suspended"
- Admin was suspended by superadmin
- Only superadmin can reactivate suspended accounts
- Check with superadmin for reactivation

### "Superadmin access required"
- Only role=1 can perform this action
- Moderators (role=2) have limited permissions
- Cannot be worked around

### "Cannot suspend superadmin"
- Security feature - superadmins cannot be suspended
- At least one superadmin must always be active
- If needed, create new superadmin first

### "Invalid credentials"
- Wrong email or password
- Check for typos
- No "forgot password" for admins (security)
- Superadmin must reset password manually in database

---

## 🔐 Security Best Practices

1. **Strong Passwords**: Enforce 12+ characters, mixed case, numbers, symbols
2. **Limited Superadmins**: Only 1-2 superadmins maximum
3. **Regular Audits**: Review admin list monthly
4. **Immediate Suspension**: Suspend admins immediately when they leave
5. **Password Changes**: Force password change every 90 days
6. **IP Whitelisting**: Consider IP restrictions for admin panel
7. **2FA** *(Future)*: Implement 2FA for superadmin accounts

---

## 🚨 Emergency Procedures

### Lost Superadmin Password
```typescript
// Direct database password reset (use carefully!)
import { Admin } from "./models/Admin";
import { password } from "bun";
import mongoose from "mongoose";

async function resetAdminPassword(email: string, newPassword: string) {
  await mongoose.connect(process.env.MONGO_URI || "");
  
  const hashed = await password.hash(newPassword, {
    algorithm: "bcrypt",
    cost: 10,
  });
  
  await Admin.findOneAndUpdate(
    { email },
    { password: hashed }
  );
  
  console.log("✅ Password reset for", email);
  await mongoose.disconnect();
}

resetAdminPassword("admin@platform.uz", "NewPassword123");
```

### All Admins Suspended
```typescript
// Reactivate specific admin via database
import { Admin } from "./models/Admin";
import mongoose from "mongoose";

async function emergencyReactivate(email: string) {
  await mongoose.connect(process.env.MONGO_URI || "");
  
  await Admin.findOneAndUpdate(
    { email },
    { status: 1 } // Active
  );
  
  console.log("✅ Admin reactivated:", email);
  await mongoose.disconnect();
}

emergencyReactivate("admin@platform.uz");
```

---

That's everything for admin authentication! 🎯