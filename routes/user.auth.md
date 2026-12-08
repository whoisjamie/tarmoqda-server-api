POST /me/auth/signin
Headers: DID cookie OR { deviceid: <deviceid>, mobile : true  }
Body: { phone: string, password: string }
Response: {
access: string, // Only for mobile
refresh: string // Only for mobile
}
Cookie: Access, Refresh (web only)
// deviceId is the 'did' - for mobile, send it in body; for web, sent as cookie


POST /me/auth/phone
Headers { deviceid: <deviceid>, mobile : true }
Body: { phone: string } format : '997778866' without + please
Response: 200 code


POST /me/auth/otp/verify
Headers { deviceid: <deviceid>, mobile : true }
Body: { phone: string, otp: string }
Response: 200 + { tempToken: string } or 400 code and error message.
Cookie: temp_session (15min expiry)
// Use this token to access signup/reset routes

POST /me/auth/otp/resend
Body: { phone: string } format : '997778866' without + please
Response: 200 code


POST /me/auth/signup
Headers: Temporary cookie OR { temporary: <tempToken>, deviceid: <deviceid>, mobile : true  }
Body: { firstname: string, username: string, lastname: string, password: string }
Response: 200 code or 400 code if the fields are incorrect or missing
// Deletes temp_session cookie after success


GET /me/auth/check/:username
Response: 200 code or 400 code if the username is busy
// No auth needed, anyone can check

POST /me/auth/refresh
Headers: { refresh: <refreshToken>, deviceid: <deviceid>, mobile : true  } // Mobile only
Cookie: Refresh (web only)
Response: {
access: string, // Mobile only
refresh: string // Mobile only (new refresh token, rotate it)
}
Cookie: Updates Access, Refresh (web only)

POST /me/auth/forgot
Headers { deviceid: <deviceid>, mobile : true }
Body: { phone: string } format : '997778866' without + please
Response: 200 code

POST /me/auth/password
Headers: Temporary cookie for web and { temporary : <temp_token>, deviceid: <deviceid>, mobile : true}
Body: { password: string }
Response: 200 code or 400 code if the fields are incorrect or missing

POST /me/auth/signout this is only for web dude!  
Response: { success: true }
Cookie: Deletes access_token, refresh_token (keeps did)
// On mobile: delete tokens from storage but keep deviceId