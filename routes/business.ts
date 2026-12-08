import { Router } from "express";
import {
  getCompany,
  updateAbout,
  updateContact,
  getJobs,
  deleteStaff,
  editStaff,
  getStaff,
  getStaffs,
  permitStaff,
  suspendStaff,
  deletePost,
  getposts,
  modifyPost,
  postJob,
  fetchBalance,
  promote,
  changeStage,
  fetchApplicants,
  fetchResume,
  getPost,
  pausePost,
  closePost,
  repost,
  addNote,
  addTag,
  removeTag,
  rateApplicant,
  fetchConversations,
  fetchMessages,
  sendMessage,
  markAsRead,
  fetchNotifications,
  markNotifRead,
  clearNotifs,
  getDashStats,
  getActivityFeed,
  getTopPosts,
  getDash,
} from "../services/business";

import {
  badRequest,
  check,
  serverError,
  success,
  type Auth,
} from "../middlewares";
import { cancelInvite, createInvite, getInvites } from "../services/biz.auth";

const router = Router();

// ============================================
// COMPANY PROFILE ROUTES
// ============================================

router.get("/", check, async (req: Auth, res) => {
  try {
    const result = await getDash(req.user?.id || "");
    if (!result.status) return badRequest(res, result.error);
    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching company", error);
  }
});

// Get full company profile (requires auth)
router.get("/company/", check, async (req: Auth, res) => {
  try {
    const result = await getCompany(req.user?.biz || "");
    if (!result.status) return badRequest(res, result.error);
    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching company", error);
  }
});

// Update about section (requires page permission)
router.put("/company/about", check, async (req: Auth, res) => {
  try {
    const { bio, industry, address, size } = req.body;
    const result = await updateAbout(
      req.user?.biz || "",
      bio,
      industry,
      address,
      size,
    );
    if (!result.status) return badRequest(res, result.error);
    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error updating about section", error);
  }
});

// Update contact info (requires page permission)
router.put("/company/contact", check, async (req: Auth, res) => {
  try {
    const { website, phone, telegram, instagram } = req.body;
    const result = await updateContact(
      req.user?.biz || "",
      website,
      phone,
      telegram,
      instagram,
    );
    if (!result.status) return badRequest(res, result.error);
    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error updating contact info", error);
  }
});

// Get company's latest jobs (public-ish, but filtered by auth)
router.get("/company/jobs", check, async (req: Auth, res) => {
  try {
    const result = await getJobs(req.user?.biz || "");
    if (!result.status) return badRequest(res, result.error);
    success(res, { data: result.data });
  } catch (error) {
    serverError(res, "Error fetching jobs", error);
  }
});

// ============================================
// IAM (Identity & Access Management) ROUTES
// ============================================

// Get all staff members in the company
router.get("/staff/", check, async (req: Auth, res) => {
  const id = req.user?.biz || "";
  const job = await getStaffs(id);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Get current logged-in staff info
router.get("/staff/me", check, async (req: Auth, res) => {
  const id = req.user?.id || "";
  const job = await getStaff(id);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Edit staff profile (name, avatar, bio)
router.put("/staff/edit", check, async (req: Auth, res) => {
  try {
    const { name, avatar } = req.body;

    const job = await editStaff(req.user?.id || "", name, avatar);
    if (!job.status) return badRequest(res, job.error);
    success(res, job.data);
  } catch (error) {
    serverError(res, "error while editing staff", error);
  }
});

// Update staff permissions (requires staff permission)
router.put("/staff/permit", check, async (req: Auth, res) => {
  try {
    const { permissions, id } = req.body;
    if (!permissions || !id) return badRequest(res, "Missing field");
    const job = await permitStaff(permissions, id);
    if (!job.status) return badRequest(res, job.error);
    success(res, { data: job.data });
  } catch (error) {
    serverError(res, "error while editing staff", error);
  }
});

// Get all pending invites
router.get("/staff/invite", check, async (req: Auth, res) => {
  try {
    const job = await getInvites(req.user?.biz || "");
    if (!job.status) return badRequest(res, "error while fetching invites");
    success(res, { data: job.data });
  } catch (error) {
    serverError(res, "error while fetching invites", error);
  }
});

// Send staff invite
router.post("/staff/invite", check, async (req: Auth, res) => {
  try {
    const { email, role, permissions } = req.body;
    const user = req.user;
    if (!email || !role || !user) return badRequest(res, "detail is missing");
    const job = await createInvite(
      user.biz || "",
      email,
      role,
      permissions,
      user.id,
    );
    if (!job.status) return badRequest(res, "error while making invite");
    success(res, { data: job.data });
  } catch (error) {
    serverError(res, "error while inviting", error);
  }
});

// Cancel/delete invite
router.delete("/staff/invite/:id", check, async (req: Auth, res) => {
  try {
    const { id } = req.params;
    if (!id) return badRequest(res, "invite id is missing");
    const job = await cancelInvite(id);
    if (!job.status) return badRequest(res, job.error);
    success(res);
  } catch (error) {
    serverError(res, "error while dropping invite", error);
  }
});

// Delete staff member (requires staff permission)
router.delete("/staff/:id", check, async (req: Auth, res) => {
  const id = req.params.id;
  if (!id || !req.user?.id || !req.user?.biz)
    return badRequest(res, "Missing id");
  const job = await deleteStaff(id, req.user?.id, req.user?.biz);
  if (!job?.status) return badRequest(res, job?.error);
  success(res, { data: job.data });
});

// Suspend/unsuspend staff member
router.put("/staff/suspend/", check, async (req: Auth, res) => {
  const { id, status } = req.body;
  if (!id || !req.user?.id || !req.user?.biz)
    return badRequest(res, "Missing id");
  const job = await suspendStaff(id, status, req.user?.id, req.user?.biz);
  if (!job?.status) return badRequest(res, job?.error);
  success(res, { data: job.data });
});

// ============================================
// JOB POST MANAGEMENT ROUTES
// ============================================

// Create new job post
router.post("/post/", check, async (req: Auth, res) => {
  // BID and SID come from auth token, NOT from frontend (security!)
  const BID = req.user?.biz;
  const SID = req.user?.id;

  if (!BID || !SID) return badRequest(res, "Invalid business session");

  const payload = { ...req.body, BID, SID };
  const job = await postJob(payload);

  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Get all job posts for company
router.get("/post/", check, async (req: Auth, res) => {
  const bid = req.user?.biz;
  if (!bid) return badRequest(res, "missing business id");
  const job = await getposts(bid);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Get single job post details
router.get("/post/:id", check, async (req: Auth, res) => {
  const { id } = req.params;
  if (!id) return badRequest(res, "missing post id");
  const job = await getPost(id);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Update job post
router.put("/post/", check, async (req: Auth, res) => {
  const payload = { ...req.body };
  const job = await modifyPost(payload);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Pause job post (stop accepting applications temporarily)
router.put("/post/pause/:id", check, async (req: Auth, res) => {
  const { id } = req.params;
  if (!id) return badRequest(res, "missing post id");
  const job = await pausePost(id, req.user?.id || "");
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Close job post (permanently)
router.put("/post/close/:id", check, async (req: Auth, res) => {
  const { id } = req.params;
  if (!id) return badRequest(res, "missing post id");
  const job = await closePost(id);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Repost expired job (charges wallet again)
router.post("/post/repost/:id", check, async (req: Auth, res) => {
  const { id } = req.params;
  const bid = req.user?.biz;
  if (!id || !bid) return badRequest(res, "missing details");
  const job = await repost(id, bid);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Delete job post
router.delete("/post/:id", check, async (req: Auth, res) => {
  const { id } = req.params;
  if (!id) return badRequest(res, "Missing post id");
  const job = await deletePost(id);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// ============================================
// ATS (Applicant Tracking System) ROUTES
// ============================================

// Get all applicants for a specific job
router.get("/ats/:jobid", check, async (req: Auth, res) => {
  const jobid = req.params.jobid;
  if (!jobid) return badRequest(res, "missing job post id");
  const job = await fetchApplicants(jobid);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Get applicant's resume details
router.get("/ats/resume/:id", check, async (req, res) => {
  const id = req.params.id;
  if (!id) return badRequest(res, "Missing resume id");
  const job = await fetchResume(id);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Change applicant stage (Applied → Interview → Hired, etc.)
router.put("/ats/stage/:stage", check, async (req: Auth, res) => {
  const stage = Number(req.params.stage);
  const { appid } = req.body;
  if (!stage || !appid) return badRequest(res, "Missing stage or applicant id");
  const job = await changeStage(appid, stage);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Add note to applicant
router.post("/ats/note", check, async (req: Auth, res) => {
  const { applicantId, text } = req.body;
  if (!applicantId || !text) return badRequest(res, "Missing details");
  const job = await addNote(applicantId, text, req.user?.id || "");
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Add tag to applicant (e.g., "senior_dev", "promising")
router.post("/ats/tag", check, async (req: Auth, res) => {
  const { applicantId, tag } = req.body;
  if (!applicantId || !tag) return badRequest(res, "Missing details");
  const job = await addTag(applicantId, tag);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Remove tag from applicant
router.delete("/ats/tag", check, async (req: Auth, res) => {
  const { applicantId, tag } = req.body;
  if (!applicantId || !tag) return badRequest(res, "Missing details");
  const job = await removeTag(applicantId, tag);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Rate applicant (1-100 scale)
router.put("/ats/rate", check, async (req: Auth, res) => {
  const { applicantId, rating } = req.body;
  if (!applicantId || rating === undefined)
    return badRequest(res, "Missing details");
  const job = await rateApplicant(applicantId, rating);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// ============================================
// MESSAGING & NOTIFICATIONS ROUTES
// ============================================

// Get all conversations for this business
router.get("/messages/", check, async (req: Auth, res) => {
  const bid = req.user?.biz;
  const staffId = req.user?.id;
  if (!bid || !staffId) return badRequest(res, "Missing user info");
  const job = await fetchConversations(bid, staffId);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Get messages in a specific conversation
router.get("/messages/:conversationId", check, async (req: Auth, res) => {
  const { conversationId } = req.params;
  const { limit = 50, before } = req.query; // Pagination support
  if (!conversationId) return badRequest(res, "Missing conversation ID");
  const job = await fetchMessages(
    conversationId,
    Number(limit),
    before ? Number(before) : undefined,
  );
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Send message in conversation
router.post("/messages/send", check, async (req: Auth, res) => {
  const { conversationId, text, metadata } = req.body;
  const staffId = req.user?.id;
  if (!conversationId || !text || !staffId)
    return badRequest(res, "Missing details");
  const job = await sendMessage(conversationId, staffId, text, metadata);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Mark messages as read
router.put("/messages/read/:conversationId", check, async (req: Auth, res) => {
  const { conversationId } = req.params;
  const staffId = req.user?.id;
  if (!conversationId || !staffId) return badRequest(res, "Missing details");
  const job = await markAsRead(conversationId, staffId);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Get notifications for staff member
router.get("/notifications/", check, async (req: Auth, res) => {
  const staffId = req.user?.id;
  const { limit = 20, unreadOnly } = req.query;
  if (!staffId) return badRequest(res, "Missing user info");
  const job = await fetchNotifications(
    staffId,
    Number(limit),
    unreadOnly === "true",
  );
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Mark notification as read
router.put("/notifications/read/:id", check, async (req: Auth, res) => {
  const { id } = req.params;
  if (!id) return badRequest(res, "Missing notification id");
  const job = await markNotifRead(id);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Clear all notifications (or just read ones)
router.delete("/notifications/clear", check, async (req: Auth, res) => {
  const staffId = req.user?.id;
  const { readOnly } = req.query;
  if (!staffId) return badRequest(res, "Missing user info");
  const job = await clearNotifs(staffId, readOnly === "true");
  if (!job.status) return badRequest(res, job.error);
  success(res);
});

// ============================================
// BILLING & WALLET ROUTES
// ============================================

// Get wallet balance and transaction history
router.get("/wallet/", check, async (req: Auth, res) => {
  const biz = req.user?.biz;
  if (!biz) return badRequest(res, "missing business id");
  const job = await fetchBalance(biz);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Subscribe/upgrade plan
router.post("/wallet/subscription", check, async (req: Auth, res) => {
  const { trial, id, option } = req.body;
  if (!option || !id) return badRequest(res, "missing detail");
  const job = await promote(id, option, trial);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// ============================================
// DASHBOARD & ANALYTICS ROUTES
// ============================================

// Get dashboard overview stats
router.get("/dashboard/stats", check, async (req: Auth, res) => {
  const bid = req.user?.biz;
  if (!bid) return badRequest(res, "missing business id");
  const job = await getDashStats(bid);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Get recent activity feed (new applicants, stage changes, etc.)
router.get("/dashboard/activity", check, async (req: Auth, res) => {
  const bid = req.user?.biz;
  const { limit = 20 } = req.query;
  if (!bid) return badRequest(res, "missing business id");
  const job = await getActivityFeed(bid, Number(limit));
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Get top performing job posts
router.get("/dashboard/top-posts", check, async (req: Auth, res) => {
  const bid = req.user?.biz;
  const { limit = 5 } = req.query;
  if (!bid) return badRequest(res, "missing business id");
  const job = await getTopPosts(bid, Number(limit));
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

export default router;
