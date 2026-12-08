import { Router } from "express";
import {
  check,
  requireAdmin,
  badRequest,
  serverError,
  success,
} from "../middlewares";
import type { Auth } from "../middlewares";
import {
  getAdminDashboard,
  getPendingBusinesses,
  verifyBusiness,
  rejectBusiness,
  suspendBusiness,
  searchBusinesses,
  searchClients,
  suspendClient,
  unsuspendClient,
  searchJobPosts,
  removeJobPost,
  getReports,
  reviewReport,
  dismissReport,
  getPlatformAnalytics,
} from "../services/admin.ts";

const router = Router();

// All routes require admin authentication
router.use(check, requireAdmin);

// ============================================
// DASHBOARD
// ============================================

router.get("/dashboard", async (req: Auth, res) => {
  try {
    const result = await getAdminDashboard();
    if (!result.status) return badRequest(res, result.error);
    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching dashboard", error);
  }
});

// ============================================
// BUSINESS MANAGEMENT
// ============================================

router.get("/businesses/pending", async (req: Auth, res) => {
  try {
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 20;

    const result = await getPendingBusinesses(page, limit);
    if (!result.status) return badRequest(res, result.error);
    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching pending businesses", error);
  }
});

router.get("/businesses/search", async (req: Auth, res) => {
  try {
    const query = (req.query.q as string) || "";
    const status = req.query.status ? Number(req.query.status) : undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 20;

    const result = await searchBusinesses(query, status, page, limit);
    if (!result.status) return badRequest(res, result.error);
    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error searching businesses", error);
  }
});

router.post("/businesses/:id/verify", async (req: Auth, res) => {
  try {
    const id = req.params.id;
    if (!id) return badRequest(res, "Missing business id");
    const result = await verifyBusiness(req.user?.id || "", id);
    if (!result.status) return badRequest(res, result.error);
    success(res);
  } catch (error) {
    serverError(res, "Error verifying business", error);
  }
});

router.post("/businesses/:id/reject", async (req: Auth, res) => {
  try {
    const { reason } = req.body;
    const id = req.params.id;
    if (!id) return badRequest(res, "Missing business id");

    if (!reason) return badRequest(res, "Rejection reason required");

    const result = await rejectBusiness(req.user?.id || "", id, reason);
    if (!result.status) return badRequest(res, result.error);
    success(res);
  } catch (error) {
    serverError(res, "Error rejecting business", error);
  }
});

router.post("/businesses/:id/suspend", async (req: Auth, res) => {
  try {
    const { reason } = req.body;
    const id = req.params.id;
    if (!id) return badRequest(res, "Missing business id");
    if (!reason) return badRequest(res, "Suspension reason required");

    const result = await suspendBusiness(req.user?.id || "", id, reason);
    if (!result.status) return badRequest(res, result.error);
    success(res);
  } catch (error) {
    serverError(res, "Error suspending business", error);
  }
});

// ============================================
// CLIENT MANAGEMENT
// ============================================

router.get("/clients/search", async (req: Auth, res) => {
  try {
    const query = (req.query.q as string) || "";
    const status = req.query.status ? Number(req.query.status) : undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 20;

    const result = await searchClients(query, status, page, limit);
    if (!result.status) return badRequest(res, result.error);
    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error searching clients", error);
  }
});

router.post("/clients/:id/suspend", async (req: Auth, res) => {
  try {
    const { reason } = req.body;
    const id = req.params.id;
    if (!id) return badRequest(res, "Missing client id");
    if (!reason) return badRequest(res, "Suspension reason required");

    const result = await suspendClient(req.user?.id || "", id, reason);
    if (!result.status) return badRequest(res, result.error);
    success(res);
  } catch (error) {
    serverError(res, "Error suspending client", error);
  }
});

router.post("/clients/:id/unsuspend", async (req: Auth, res) => {
  try {
    const id = req.params.id;
    if (!id) return badRequest(res, "Missing client id");
    const result = await unsuspendClient(req.user?.id || "", id);
    if (!result.status) return badRequest(res, result.error);
    success(res);
  } catch (error) {
    serverError(res, "Error unsuspending client", error);
  }
});

// ============================================
// JOB POST MODERATION
// ============================================

router.get("/jobs/search", async (req: Auth, res) => {
  try {
    const query = req.query.q as string;
    const status = req.query.status ? Number(req.query.status) : undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 20;

    const result = await searchJobPosts(query, status, page, limit);
    if (!result.status) return badRequest(res, result.error);
    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error searching jobs", error);
  }
});

router.post("/jobs/:id/remove", async (req: Auth, res) => {
  try {
    const { reason } = req.body;
    const id = req.params.id;
    if (!id) return badRequest(res, "Missing job id");
    if (!reason) return badRequest(res, "Removal reason required");

    const result = await removeJobPost(req.user?.id || "", id, reason);
    if (!result.status) return badRequest(res, result.error);
    success(res);
  } catch (error) {
    serverError(res, "Error removing job post", error);
  }
});

// ============================================
// REPORT MANAGEMENT
// ============================================

router.get("/reports", async (req: Auth, res) => {
  try {
    const status = req.query.status ? Number(req.query.status) : undefined;
    const type = req.query.type ? Number(req.query.type) : undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 20;

    const result = await getReports(status, type, page, limit);
    if (!result.status) return badRequest(res, result.error);
    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching reports", error);
  }
});

router.post("/reports/:id/review", async (req: Auth, res) => {
  try {
    const { action, notes } = req.body;
    const id = req.params.id;
    if (!id) return badRequest(res, "Missing report id");
    if (!action || !notes) {
      return badRequest(res, "Action and notes required");
    }

    const result = await reviewReport(req.user?.id || "", id, action);
    if (!result.status) return badRequest(res, result.error);
    success(res);
  } catch (error) {
    serverError(res, "Error reviewing report", error);
  }
});

router.post("/reports/:id/dismiss", async (req: Auth, res) => {
  try {
    const { notes } = req.body;
    const id = req.params.id;
    if (!id) return badRequest(res, "Missing business id");
    if (!notes) return badRequest(res, "Notes required");

    const result = await dismissReport(req.user?.id || "", id, notes);
    if (!result.status) return badRequest(res, result.error);
    success(res);
  } catch (error) {
    serverError(res, "Error dismissing report", error);
  }
});

// ============================================
// ANALYTICS
// ============================================

router.get("/analytics", async (req: Auth, res) => {
  try {
    const result = await getPlatformAnalytics();
    if (!result.status) return badRequest(res, result.error);
    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching analytics", error);
  }
});

export default router;
