import { Router } from "express";
import {
  badRequest,
  checkDID,
  serverError,
  success,
  setCookie,
  setDIDCookie,
  removeCookie,
  check,
  requireAdmin,
} from "../middlewares";
import {
  signinAdmin,
  createAdmin,
  changeAdminPassword,
  suspendAdmin,
  reactivateAdmin,
  listAdmins,
} from "../services/admin.auth";
import type { Auth } from "../middlewares";

const router = Router();

// ============================================
// SIGNIN
// ============================================

router.post("/signin", async (req, res) => {
  try {
    const { email, password } = req.body;
    let did = checkDID(req);
    const ua = req.headers["user-agent"] || "";

    if (!email || !password) {
      return badRequest(res, "Email and password required");
    }

    // Set device ID if not exists
    if (!did) did = setDIDCookie(res);

    // Clear existing cookies
    removeCookie(res, true);

    const result = await signinAdmin(email, password, did, ua);
    if (!result.status) {
      return badRequest(res, result.error);
    }
    if (!result.data) {
      return badRequest(res, "Invalid server response");
    }

    const admin = result.data.admin;
    const id = admin._id.toString();

    // Set auth cookies
    setCookie(res, id, did, 3, undefined, admin.role); // type 3 = admin

    success(res);
  } catch (error) {
    serverError(res, "Admin signin error", error);
  }
});

// ============================================
// ADMIN MANAGEMENT (Superadmin only)
// ============================================

// Create new admin
router.post("/create", check, requireAdmin, async (req: Auth, res) => {
  try {
    const user = req.user;

    // Only superadmin can create admins
    if (user?.role !== 1) {
      return badRequest(res, "Superadmin access required");
    }

    const { email, name, password, role } = req.body;

    if (!email || !name || !password || !role) {
      return badRequest(res, "Missing required fields");
    }

    const result = await createAdmin(email, name, password, role);
    if (!result.status) {
      return badRequest(res, result.error);
    }
    if (!result.data) {
      return badRequest(res, "Invalid server response");
    }

    success(res, { data: result.data.admin });
  } catch (error) {
    serverError(res, "Create admin error", error);
  }
});

// List all admins
router.get("/list", check, requireAdmin, async (req: Auth, res) => {
  try {
    const user = req.user;

    // Only superadmin can list admins
    if (user?.role !== 1) {
      return badRequest(res, "Superadmin access required");
    }

    const result = await listAdmins();
    if (!result.status) {
      return badRequest(res, result.error);
    }
    if (!result.data) {
      return badRequest(res, "Invalid server response");
    }

    success(res, { data: result.data.admins });
  } catch (error) {
    serverError(res, "List admins error", error);
  }
});

// Suspend admin
router.post("/suspend/:id", check, requireAdmin, async (req: Auth, res) => {
  try {
    const user = req.user;

    // Only superadmin can suspend
    if (user?.role !== 1) {
      return badRequest(res, "Superadmin access required");
    }

    const { id } = req.params;
    const { reason } = req.body;

    if (!id) return badRequest(res, "Admin ID required");

    const result = await suspendAdmin(id, reason);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Suspend admin error", error);
  }
});

// Reactivate admin
router.post("/reactivate/:id", check, requireAdmin, async (req: Auth, res) => {
  try {
    const user = req.user;

    // Only superadmin can reactivate
    if (user?.role !== 1) {
      return badRequest(res, "Superadmin access required");
    }

    const { id } = req.params;
    if (!id) return badRequest(res, "Admin ID required");

    const result = await reactivateAdmin(id);
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Reactivate admin error", error);
  }
});

// ============================================
// PASSWORD MANAGEMENT
// ============================================

router.post("/password/change", check, requireAdmin, async (req: Auth, res) => {
  try {
    const user = req.user;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return badRequest(res, "Current and new passwords required");
    }

    if (!user?.id) return badRequest(res, "User not authenticated");

    const result = await changeAdminPassword(
      user.id,
      currentPassword,
      newPassword,
    );
    if (!result.status) return badRequest(res, result.error);

    success(res);
  } catch (error) {
    serverError(res, "Change password error", error);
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
