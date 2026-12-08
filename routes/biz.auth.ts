import { Router } from "express";
import {
  badRequest,
  checkDID,
  serverError,
  success,
  setCookie,
  setDIDCookie,
  tempCheck,
  removeCookie,
  check,
  type Auth,
} from "../middlewares";
import {
  verifyBusiness,
  signupStaff,
  verifyStaffEmail,
  resendStaffOTP,
  signinStaff,
  forgotStaffPassword,
  resetStaffPassword,
  createInvite,
  checkInvite,
  acceptInvite,
  getInvites,
  cancelInvite,
  checkEmail,
  checkTIN,
} from "../services/biz.auth";

const router = Router();

// ============================================
// BUSINESS VERIFICATION
// ============================================

router.post("/business/verify", async (req, res) => {
  try {
    const { tin, name, registration, address, date } = req.body;

    if (!tin || !name || !registration)
      return badRequest(res, "Muhim detall yetishmayapti");

    const result = await verifyBusiness(tin, name, registration, address, date);
    if (!result.status) return badRequest(res, result.error);

    // Set device ID if not exists
    if (!checkDID(req)) setDIDCookie(res);

    success(res, { data: result.data?.business });
  } catch (error) {
    serverError(res, "Business verification error", error);
  }
});

// ============================================
// STAFF SIGNUP (First owner)
// ============================================

router.post("/signup", async (req, res) => {
  try {
    const { BID, email, name, password } = req.body;
    const did = checkDID(req);

    if (!BID || !email || !name || !password || !did) {
      return badRequest(res, "Muhim detall yetishmayapti");
    }

    const result = await signupStaff(BID, email, name, password, did);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Signup error", error);
  }
});

// ============================================
// EMAIL VERIFICATION
// ============================================

router.post("/verify/email", async (req, res) => {
  try {
    const { email, otp } = req.body;
    const did = checkDID(req);

    if (!email || !otp || !did) {
      return badRequest(res, "Muhim detall yetishmayapti");
    }

    const result = await verifyStaffEmail(email, otp);
    if (!result.status) return badRequest(res, result.error);

    // Set temp token for final signin
    setCookie(res, email, did, 4); // type 4 = temp
    success(res);
  } catch (error) {
    serverError(res, "Email verification error", error);
  }
});

router.post("/verify/resend", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return badRequest(res, "Email required");

    const result = await resendStaffOTP(email);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Resend OTP error", error);
  }
});

// ============================================
// SIGNIN
// ============================================

router.post("/signin", async (req, res) => {
  try {
    const { email, password } = req.body;
    let did = checkDID(req);
    const ua = req.headers["user-agent"] || "";

    if (!email || !password)
      return badRequest(res, "Email and password required");

    // Set device ID if not exists
    if (!did) did = setDIDCookie(res);

    // Clear existing cookies
    removeCookie(res, true);

    const result = await signinStaff(email, password, did, ua);
    if (!result.status || !result.data) return badRequest(res, result.error);

    const { staff, newDevice } = result.data;

    // If new device, require email verification
    if (newDevice) return success(res, {}, 308); // Custom code indicating verification needed

    // Set auth cookies
    const id = staff._id.toString();
    const BID = staff.BID.toString();
    setCookie(res, id, did, 2, BID, staff.role); // type 2 = staff

    success(res);
  } catch (error) {
    serverError(res, "Signin error", error);
  }
});

// ============================================
// FORGOT PASSWORD
// ============================================

router.post("/forgot/otp", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return badRequest(res, "Email required");

    const result = await forgotStaffPassword(email);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Forgot password error", error);
  }
});

router.post("/forgot/verify", async (req, res) => {
  try {
    const { email, otp } = req.body;
    const did = checkDID(req);

    if (!email || !otp || !did)
      return badRequest(res, "Muhim detall yetishmayapti");

    const result = await verifyStaffEmail(email, otp);
    if (!result.status) return badRequest(res, result.error);

    // Set temp token
    setCookie(res, email, did, 4);
    success(res);
  } catch (error) {
    serverError(res, "Verify OTP error", error);
  }
});

router.post("/forgot/reset", async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) return badRequest(res, "Password required");

    // Check temp token
    const temp = tempCheck(req);
    if (!temp.status || !temp.id) return badRequest(res, temp.error);

    const result = await resetStaffPassword(temp.id, password);
    if (!result.status) return badRequest(res, result.error);

    removeCookie(res, false);
    success(res);
  } catch (error) {
    serverError(res, "Reset password error", error);
  }
});

// ============================================
// STAFF INVITES
// ============================================

// Create invite (protected route - use with check middleware)
router.post("/invite/create", check, async (req: Auth, res) => {
  try {
    const { email, role, permissions } = req.body;

    if (!email || !role || !permissions || !req.user?.id || !req.user?.biz)
      return badRequest(res, "Muhim detall yetishmayapti");

    const result = await createInvite(
      req.user?.biz,
      email,
      role,
      permissions,
      req.user?.id,
    );
    if (!result.status) return badRequest(res, result.error);

    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Create invite error", error);
  }
});

// Check invite token validity (public)
router.post("/invite/check", async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return badRequest(res, "Token required");

    const result = await checkInvite(token);
    if (!result.status) return badRequest(res, result.error);

    // Set device ID for signup
    if (!checkDID(req)) setDIDCookie(res);

    success(res, { email: result.data?.email });
  } catch (error) {
    serverError(res, "Check invite error", error);
  }
});

// Accept invite and create account (public)
router.post("/invite/accept", async (req, res) => {
  try {
    const { token, name, password } = req.body;

    if (!token || !name || !password)
      return badRequest(res, "Muhim detal yetishmayapti");

    const result = await acceptInvite(token, name, password);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Accept invite error", error);
  }
});

// Get all invites (protected)
router.get("/invite/list", check, async (req: Auth, res) => {
  try {
    if (!req.user?.biz) return badRequest(res, "bid missing");
    const result = await getInvites(req.user?.biz);
    if (!result.status) return badRequest(res, result.error);

    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Get invites error", error);
  }
});

// Cancel invite (protected)
router.delete("/invite/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return badRequest(res, "Invite ID required");

    const result = await cancelInvite(id);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Cancel invite error", error);
  }
});

// ============================================
// AVAILABILITY CHECKS
// ============================================

router.get("/check/email/:email", async (req, res) => {
  try {
    const { email } = req.params;
    if (!email) return badRequest(res, "Email required");

    const result = await checkEmail(email);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Email check error", error);
  }
});

router.get("/check/tin/:tin", async (req, res) => {
  try {
    const { tin } = req.params;
    if (!tin) return badRequest(res, "TIN required");

    const result = await checkTIN(tin);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "TIN check error", error);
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

export default router;
