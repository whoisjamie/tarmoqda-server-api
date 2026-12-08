import { Router } from "express";
import {
  badRequest,
  checkDID,
  serverError,
  success,
  setCookie,
  setDIDCookie,
  setMobileToken,
  checkMobile,
  tempCheck,
  removeCookie,
} from "../middlewares";
import {
  sendClientOTP,
  verifyClientOTP,
  signinClient,
  forgotClientPassword,
  verifyResetOTP,
  resetClientPassword,
  checkUsername,
  checkPhone,
  createClient,
} from "../services/client.auth";

const router = Router();

// ============================================
// SIGNUP FLOW (Phone + OTP)
// ============================================

// Step 1: Send OTP to phone
router.post("/signup/otp", async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) return badRequest(res, "Phone number required");

    const result = await sendClientOTP(phone);
    if (!result.status) return badRequest(res, result.error);

    // Set device ID if not exists
    if (!checkDID(req)) setDIDCookie(res);

    success(res);
  } catch (error) {
    serverError(res, "Signup OTP error", error);
  }
});

// Step 2: Verify OTP
router.post("/signup/verify", async (req, res) => {
  try {
    const { phone, otp } = req.body;
    const did = checkDID(req);

    if (!phone || !otp || !did)
      return badRequest(res, "Missing required fields");

    const result = await verifyClientOTP(phone, otp);
    if (!result.status) {
      return badRequest(res, result.error);
    }

    // Web: set cookies
    setCookie(res, phone, did, 1);
    success(res);
  } catch (error) {
    serverError(res, "Signup verify error", error);
  }
});
// Step 3:  create account
router.post("/signup/create", async (req, res) => {
  try {
    const { first, last, phone, username, password } = req.body;
    const did = checkDID(req);
    const ua = req.headers["user-agent"] || "";

    if (!phone || !username || !password || !did) {
      return badRequest(res, "Missing required fields");
    }

    const result = await createClient(
      phone,
      username,
      password,
      did,
      ua,
      first,
      last,
    );
    if (!result.status) {
      return badRequest(res, result.error);
    }

    success(res);
  } catch (error) {
    serverError(res, "Signup verify error", error);
  }
});

// ============================================
// SIGNIN
// ============================================

router.post("/signin", async (req, res) => {
  try {
    const { phone, password } = req.body;
    let did = checkDID(req);
    const ua = req.headers["user-agent"] || "";

    if (!phone || !password) {
      return badRequest(res, "Phone and password required");
    }

    // Set device ID if not exists
    if (!did) did = setDIDCookie(res);

    // Clear existing cookies
    removeCookie(res, true);

    const result = await signinClient(phone, password, did, ua);
    if (!result.status) {
      return badRequest(res, result.error);
    }

    const id = result.data?.client._id.toString() || "1";

    // Mobile: return tokens
    if (checkMobile(req)) {
      const tokens = setMobileToken(id, did, 1);
      return success(res, { ...tokens });
    }

    // Web: set cookies
    setCookie(res, id, did, 1);
    success(res);
  } catch (error) {
    serverError(res, "Signin error", error);
  }
});

// ============================================
// FORGOT PASSWORD FLOW
// ============================================

// Step 1: Send OTP
router.post("/forgot/otp", async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) return badRequest(res, "Phone number required");

    const result = await forgotClientPassword(phone);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Forgot password error", error);
  }
});

// Step 2: Verify OTP
router.post("/forgot/verify", async (req, res) => {
  try {
    const { phone, otp } = req.body;
    const did = checkDID(req);

    if (!phone || !otp || !did) {
      return badRequest(res, "Missing required fields");
    }

    const result = await verifyResetOTP(phone, otp);
    if (!result.status) return badRequest(res, result.error);

    // Set temp token for password reset
    setCookie(res, phone, did, 4); // type 4 = temp
    success(res);
  } catch (error) {
    serverError(res, "Verify OTP error", error);
  }
});

// Step 3: Reset password
router.post("/forgot/reset", async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) return badRequest(res, "Password required");

    // Check temp token
    const temp = tempCheck(req);
    if (!temp.status || !temp.id) {
      return badRequest(res, temp.error);
    }

    const result = await resetClientPassword(temp.id, password);
    if (!result.status) return badRequest(res, result.error);

    // Clear temp token
    removeCookie(res, false);
    success(res);
  } catch (error) {
    serverError(res, "Reset password error", error);
  }
});

// ============================================
// AVAILABILITY CHECKS
// ============================================

router.get("/check/username/:username", async (req, res) => {
  try {
    const { username } = req.params;
    if (!username) return badRequest(res, "Username required");

    const result = await checkUsername(username);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Username check error", error);
  }
});

router.get("/check/phone/:phone", async (req, res) => {
  try {
    const { phone } = req.params;
    if (!phone) return badRequest(res, "Phone required");

    const result = await checkPhone(phone);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Phone check error", error);
  }
});

// ============================================
// SIGNOUT
// ============================================

router.post("/signout", (req, res) => {
  try {
    removeCookie(res, true);
    success(res);
  } catch (error) {
    serverError(res, "Signout error", error);
  }
});

// ============================================
// MOBILE ONLY AUTH ROUTES
// ============================================

// Step 1: Send OTP to phone
router.post("/mobile/signup/otp", async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) return badRequest(res, "telefon raqam yetishmayapti");

    const result = await sendClientOTP(phone);
    if (!result.status) return badRequest(res, result.error);

    // Set device ID if not exists
    if (!checkDID(req)) setDIDCookie(res);

    success(res);
  } catch (error) {
    serverError(res, "Signup OTP error", error);
  }
});
// Step 2: Verify OTP
router.post("/mobile/signup/verify", async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) return badRequest(res, "muhim tafsilot etishmayapti");

    const result = await verifyClientOTP(phone, otp);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Signup verify error", error);
  }
});
// Step 3:  create account
router.post("/mobile/signup/create", async (req, res) => {
  try {
    const { first, last, phone, username, password } = req.body;
    const did = checkDID(req);
    const ua = req.headers["user-agent"] || "";

    if (!phone || !username || !password || !did)
      return badRequest(res, "muhim tafsilot etishmayapti");

    const result = await createClient(
      phone,
      username,
      password,
      did,
      ua,
      first,
      last,
    );
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Signup verify error", error);
  }
});

// SIGNIN
router.post("/mobile/signin", async (req, res) => {
  try {
    const { phone, password } = req.body;
    let did = checkDID(req);
    const ua = req.headers["user-agent"] || "";

    if (!phone || !password || !did)
      return badRequest(res, "muhim tafsilot etishmayapti");

    // Clear existing cookies
    removeCookie(res, true);

    const result = await signinClient(phone, password, did, ua);
    if (!result.status) return badRequest(res, result.error);

    const id = result.data?.client._id.toString() || "1";

    const tokens = setMobileToken(id, did, 1);
    return success(res, { ...tokens });
  } catch (error) {
    serverError(res, "Signin error", error);
  }
});

// FORGOT PASSWORD FLOW

// Step 1: Send OTP
router.post("/mobile/forgot/otp", async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) return badRequest(res, "telefon raqam etishmayapti");

    const result = await forgotClientPassword(phone);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Forgot password error", error);
  }
});

// Step 2: Verify OTP
router.post("/mobile/forgot/verify", async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) return badRequest(res, "muhim tafsilot etishmayapti");

    const result = await verifyResetOTP(phone, otp);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Verify OTP error", error);
  }
});

// Step 3: Reset password
router.post("/mobile/forgot/reset", async (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!password) return badRequest(res, "yangi parol kerak ");

    const result = await resetClientPassword(phone, password);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Reset password error", error);
  }
});

export default router;
