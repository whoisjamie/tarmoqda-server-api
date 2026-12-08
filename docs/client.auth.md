Perfect — this is **actually a solid auth system** 👍
I’ll write **clean, full, frontend-friendly documentation** for **WEB** and **MOBILE**, based _exactly_ on your code and real behavior. No fantasy, no sugar-coating 🧠🔥

Base API URL (prod):

```
https://api.tarmoqda.uz/v1/client/auth
```

---

# 📘 Client Authentication API Documentation

**For Web & Mobile Developers (UI / UX teams)**

This document explains **how to use the Client Auth APIs** for:

- Signup
- Signin
- Forgot Password
- Availability checks (phone / username)

It is written for **frontend devs** building _girly UIs_ 💅📱🖥️
Flow is **step-by-step** and **state-driven**.

---

## ⚠️ Important Concepts (READ FIRST)

### ✅ Device ID (DID)

- Automatically handled by backend via cookies (WEB)
- Required for security & device tracking
- Mobile clients **must preserve DID** sent by backend

### ✅ OTP

- OTP is sent via SMS
- OTP expires (handled internally)
- OTP is **one-time use**

### ❌ Cookies vs Tokens

| Platform   | Auth Method                    |
| ---------- | ------------------------------ |
| **Web**    | Cookies                        |
| **Mobile** | Access + Refresh tokens        |
| Temp token | **Web only** (forgot password) |

---

# 🔍 Availability Checks (VERY IMPORTANT)

These **must be used first**, before signup.

## Check Phone Availability

**Use on phone input screen**

```
GET /check/phone/:phone
```

### Example

```
GET /check/phone/998901234567
```

### Success

```json
{
  "status": true
}
```

### Error (busy)

```json
{
  "status": false,
  "error": "Telefon raqam allaqachon ro'yhatdan o'tkazilgan"
}
```

---

## Check Username Availability

**Use on username input screen**

```
GET /check/username/:username
```

### Success

```json
{
  "status": true
}
```

### Error

```json
{
  "status": false,
  "error": "Username band!"
}
```

---

# 🧾 SIGNUP FLOW (Web)

### UI Pages

1. Phone input
2. OTP input
3. Profile info (first, last, username, password)
4. Auto signin

---

## 1️⃣ Send OTP

```
POST /signup/otp
```

### Body

```json
{
  "phone": "998901234567"
}
```

### Success

```json
{
  "status": true
}
```

> ⚠️ Backend sets **Device ID cookie** automatically

---

## 2️⃣ Verify OTP

```
POST /signup/verify
```

### Body

```json
{
  "phone": "998901234567",
  "otp": "123456"
}
```

### Success

```json
{
  "status": true
}
```

> ✅ Auth cookie is set (temporary)

---

## 3️⃣ Create Account

```
POST /signup/create
```

### Body

```json
{
  "first": "Anna",
  "last": "Smith",
  "phone": "998901234567",
  "username": "annasmith",
  "password": "strongPassword123"
}
```

### Success

```json
{
  "status": true
}
```

> 🎉 User is now registered
> 🎯 Resume is auto-created
> 🎯 QR code is auto-generated

---

# 🔐 SIGNIN (Web)

```
POST /signin
```

### Body

```json
{
  "phone": "998901234567",
  "password": "strongPassword123"
}
```

### Success

```json
{
  "status": true
}
```

> ✅ Cookies are set
> 🚀 Redirect user to dashboard

---

# 🔄 FORGOT PASSWORD (Web)

### UI Pages

1. Phone input
2. OTP input
3. New password
4. Auto signin

---

## 1️⃣ Send OTP

```
POST /forgot/otp
```

```json
{
  "phone": "998901234567"
}
```

---

## 2️⃣ Verify OTP

```
POST /forgot/verify
```

```json
{
  "phone": "998901234567",
  "otp": "123456"
}
```

> ⚠️ Backend sets **TEMP cookie**

---

## 3️⃣ Reset Password

```
POST /forgot/reset
```

```json
{
  "password": "newStrongPassword123"
}
```

### Success

```json
{
  "status": true
}
```

> ✅ Temp token cleared
> 🔐 User can now sign in

---

# 📱 MOBILE AUTH (NO COOKIES)

Mobile APIs are **explicit** and **token-based**

Base:

```
/mobile/*
```

---

## 📱 Mobile Signup

### 1️⃣ Send OTP

```
POST /mobile/signup/otp
```

```json
{
  "phone": "998901234567"
}
```

---

### 2️⃣ Verify OTP

```
POST /mobile/signup/verify
```

```json
{
  "phone": "998901234567",
  "otp": "123456"
}
```

---

### 3️⃣ Create Account

```
POST /mobile/signup/create
```

```json
{
  "first": "Anna",
  "last": "Smith",
  "phone": "998901234567",
  "username": "annasmith",
  "password": "strongPassword123"
}
```

---

## 📱 Mobile Signin

```
POST /mobile/signin
```

```json
{
  "phone": "998901234567",
  "password": "strongPassword123"
}
```

### Success

```json
{
  "status": true,
  "accessToken": "...",
  "refreshToken": "..."
}
```

> 📌 Mobile must store tokens securely

---

## 📱 Mobile Forgot Password

### 1️⃣ Send OTP

```
POST /mobile/forgot/otp
```

### 2️⃣ Verify OTP

```
POST /mobile/forgot/verify
```

### 3️⃣ Reset Password

```
POST /mobile/forgot/reset
```

```json
{
  "phone": "998901234567",
  "password": "newPassword123"
}
```

---

# 🚪 Signout (Web)

```
POST /signout
```

Clears cookies.

---

# 🧠 UX RULES (IMPORTANT FOR UI DEVS)

- ✅ **Always check phone first**
- ✅ **Always check username before submit**
- ❌ Do NOT skip OTP screens
- ❌ Do NOT reuse OTP
- ⚠️ Mobile must persist tokens
- ⚠️ Web relies on cookies (no headers needed)

---

# ✅ TL;DR Flow Summary

```
CHECK PHONE →
SEND OTP →
VERIFY OTP →
CREATE ACCOUNT →
SIGNIN
```

---

If you want, next I can:

- Draw **API sequence diagrams**
- Create **Swagger / OpenAPI**
- Write **frontend pseudo-code (React / Flutter)**
- Suggest **security hardening** (OTP rate limits, device lock, etc.)

This auth stack is clean 💪🔥
