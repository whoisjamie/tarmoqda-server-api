import { Router } from "express";
import {
  badRequest,
  putlimit,
  check,
  serverError,
  success,
  type Auth,
} from "../middlewares";

import {
  getProfile,
  getDashboard,
  updateBasics,
  updateContact,
  updateExperience,
  deleteExperience,
  updateEducation,
  deleteEducation,
  updateSkills,
  updateJobPreferences,
  searchJobs,
  getJobDetails,
  getRecommendedJobs,
  saveJob,
  unsaveJob,
  getSavedJobs,
  searchCompanies,
  getCompanyProfile,
  getCompanyJobs,
  applyToJob,
  getApplications,
  getApplicationDetails,
  withdrawApplication,
  getNotifications,
  markNotificationsRead,
  getUnreadNotificationCount,
} from "../services/client";

const router = Router();

// =======================
// PROFILE & RESUME
// =======================

/**
 * GET /api/client/profile
 * Get user profile and resume
 */
router.get("/profile", check, async (req: Auth, res) => {
  try {
    const result = await getProfile(req.user?.id || "");
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error fetching profile", error);
  }
});

/**
 * GET /api/client/dashboard
 * Get dashboard stats and recent activity
 */
router.get("/dashboard", check, async (req: Auth, res) => {
  try {
    const result = await getDashboard(req.user?.id || "");
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error fetching dashboard", error);
  }
});

/**
 * PUT /api/client/resume/basics
 * Update basic resume info (name, bio, headline, etc.)
 * Body: { firstname?, lastname?, birthday?, region?, field?, address?, bio?, headline?, objective? }
 */
router.put("/resume/basics", check, async (req: Auth, res) => {
  try {
    const result = await updateBasics(req.user?.id || "", req.body);
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error updating basics", error);
  }
});

/**
 * PUT /api/client/resume/contact
 * Update contact/social links
 * Body: { web?, linkedin?, telegram?, github?, x?, ig?, phone? }
 */
router.put("/resume/contact", check, async (req: Auth, res) => {
  try {
    const result = await updateContact(req.user?.id || "", req.body);
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error updating contact", error);
  }
});

/**
 * PUT /api/client/resume/experience
 * Add or update experience entry
 * Body: { _id?, title, company, location?, start, end?, current?, desc? }
 */
router.put("/resume/experience", check, async (req: Auth, res) => {
  try {
    const result = await updateExperience(req.user?.id || "", req.body);
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error updating experience", error);
  }
});

/**
 * DELETE /api/client/resume/experience/:index
 * Delete experience by index (1-based)
 */
router.delete("/resume/experience/:index", check, async (req: Auth, res) => {
  try {
    if (!req.params.index) return badRequest(res, "Missing index");

    const index = parseInt(req.params.index);
    if (!index || index < 1) return badRequest(res, "Invalid index");

    const result = await deleteExperience(req.user?.id || "", index);
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error deleting experience", error);
  }
});

/**
 * PUT /api/client/resume/education
 * Add or update education entry
 * Body: { _id?, school, degree, field, start, end?, grade?, desc? }
 */
router.put("/resume/education", check, async (req: Auth, res) => {
  try {
    const result = await updateEducation(req.user?.id || "", req.body);
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error updating education", error);
  }
});

/**
 * DELETE /api/client/resume/education/:index
 * Delete education by index (1-based)
 */
router.delete("/resume/education/:index", check, async (req: Auth, res) => {
  try {
    if (!req.params.index) return badRequest(res, "Missing index");

    const index = parseInt(req.params.index);
    if (!index || index < 1) return badRequest(res, "Invalid index");

    const result = await deleteEducation(req.user?.id || "", index);
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error deleting education", error);
  }
});

/**
 * PUT /api/client/resume/skills
 * Update skills, languages, and interests
 * Body: { skills: string[], langs: string[], interests: string[] }
 */
router.put("/resume/skills", check, async (req: Auth, res) => {
  try {
    const { skills, langs, interests } = req.body;

    if (!Array.isArray(skills)) return badRequest(res, "skills must be array");
    if (!Array.isArray(langs)) return badRequest(res, "langs must be array");
    if (!Array.isArray(interests))
      return badRequest(res, "interests must be array");

    const result = await updateSkills(
      req.user?.id || "",
      skills,
      langs,
      interests,
    );
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error updating skills", error);
  }
});

/**
 * PUT /api/client/resume/jobpref
 * Update job preferences
 * Body: { jobtype?, field?, location?, min?, max?, remote? }
 */
router.put("/resume/jobpref", check, async (req: Auth, res) => {
  try {
    const result = await updateJobPreferences(req.user?.id || "", req.body);
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error updating job preferences", error);
  }
});

// =======================
// JOB SEARCH & DISCOVERY
// =======================

/**
 * GET /api/client/jobs/search
 * Search jobs with filters
 * Query: field?, type?, location?, region?, experienceLevel?, salaryMin?, salaryMax?, search?, page?, limit?
 */
router.get(
  "/jobs/search",
  putlimit({ time: 60, max: 30 }),
  async (req, res) => {
    try {
      const filters = {
        field: req.query.field
          ? parseInt(req.query.field as string)
          : undefined,
        type: req.query.type ? parseInt(req.query.type as string) : undefined,
        location: req.query.location
          ? parseInt(req.query.location as string)
          : undefined,
        region: req.query.region
          ? parseInt(req.query.region as string)
          : undefined,
        experienceLevel: req.query.experienceLevel
          ? parseInt(req.query.experienceLevel as string)
          : undefined,
        salaryMin: req.query.salaryMin
          ? parseInt(req.query.salaryMin as string)
          : undefined,
        salaryMax: req.query.salaryMax
          ? parseInt(req.query.salaryMax as string)
          : undefined,
        search: req.query.search as string,
      };

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const result = await searchJobs(filters, page, limit);
      if (!result.status) return badRequest(res, result.error);
      success(res, result.data);
    } catch (error) {
      serverError(res, "Error searching jobs", error);
    }
  },
);

/**
 * GET /api/client/jobs/:id
 * Get job details
 */
router.get("/jobs/:id", putlimit({ time: 60, max: 60 }), async (req, res) => {
  try {
    if (!req.params.id) return badRequest(res, "Missing id");

    const result = await getJobDetails(req.params.id);
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error fetching job details", error);
  }
});

/**
 * GET /api/client/jobs/recommended
 * Get recommended jobs based on user preferences
 * Query: limit?
 */
router.get("/jobs/recommended", check, async (req: Auth, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 20;
    const result = await getRecommendedJobs(req.user?.id || "", limit);
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error fetching recommended jobs", error);
  }
});

/**
 * POST /api/client/jobs/:id/save
 * Save/bookmark a job
 */
router.post("/jobs/:id/save", check, async (req: Auth, res) => {
  try {
    if (!req.params.id) return badRequest(res, "Missing id");
    const result = await saveJob(req.user?.id || "", req.params.id);
    if (!result.status) return badRequest(res, result.error);
    success(res);
  } catch (error) {
    serverError(res, "Error saving job", error);
  }
});

/**
 * DELETE /api/client/jobs/:id/save
 * Unsave/unbookmark a job
 */
router.delete("/jobs/:id/save", check, async (req: Auth, res) => {
  try {
    if (!req.params.id) return badRequest(res, "Missing id");
    const result = await unsaveJob(req.user?.id || "", req.params.id);
    if (!result.status) return badRequest(res, result.error);
    success(res);
  } catch (error) {
    serverError(res, "Error unsaving job", error);
  }
});

/**
 * GET /api/client/jobs/saved
 * Get user's saved jobs
 * Query: page?, limit?
 */
router.get("/jobs/saved", check, async (req: Auth, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await getSavedJobs(req.user?.id || "", page, limit);
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error fetching saved jobs", error);
  }
});

// =======================
// JOB APPLICATION
// =======================

/**
 * POST /api/client/applications/:postId
 * Apply to a job
 * Body: { answers?: [{ question: string, answer: any }] }
 */
router.post("/applications/:postId", check, async (req: Auth, res) => {
  try {
    if (!req.params.postId) return badRequest(res, "Missing id");
    const { answers } = req.body;

    const result = await applyToJob(
      req.user?.id || "",
      req.params.postId,
      answers,
    );
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data, 201);
  } catch (error) {
    serverError(res, "Error applying to job", error);
  }
});

/**
 * GET /api/client/applications
 * Get user's applications
 * Query: stage?, page?, limit?
 */
router.get("/applications", check, async (req: Auth, res) => {
  try {
    const stage = req.query.stage
      ? parseInt(req.query.stage as string)
      : undefined;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await getApplications(
      req.user?.id || "",
      stage,
      page,
      limit,
    );
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error fetching applications", error);
  }
});

/**
 * GET /api/client/applications/:id
 * Get application details
 */
router.get("/applications/:id", check, async (req: Auth, res) => {
  try {
    if (!req.params.id) return badRequest(res, "Missing id");

    const result = await getApplicationDetails(
      req.user?.id || "",
      req.params.id,
    );
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error fetching application details", error);
  }
});

/**
 * DELETE /api/client/applications/:id
 * Withdraw an application
 */
router.delete("/applications/:id", check, async (req: Auth, res) => {
  try {
    if (!req.params.id) return badRequest(res, "Missing id");

    const result = await withdrawApplication(req.user?.id || "", req.params.id);
    if (!result.status) return badRequest(res, result.error);
    success(res);
  } catch (error) {
    serverError(res, "Error withdrawing application", error);
  }
});

// =======================
// COMPANY DISCOVERY
// =======================

/**
 * GET /api/client/companies/search
 * Search companies
 * Query: search?, industry?, region?, size?, page?, limit?
 */
router.get(
  "/companies/search",
  putlimit({ time: 60, max: 30 }),
  async (req, res) => {
    try {
      const query = {
        search: req.query.search as string,
        industry: req.query.industry
          ? parseInt(req.query.industry as string)
          : undefined,
        region: req.query.region
          ? parseInt(req.query.region as string)
          : undefined,
        size: req.query.size ? parseInt(req.query.size as string) : undefined,
      };

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const result = await searchCompanies(query, page, limit);
      if (!result.status) return badRequest(res, result.error);
      success(res, result.data);
    } catch (error) {
      serverError(res, "Error searching companies", error);
    }
  },
);

/**
 * GET /api/client/companies/:id
 * Get company profile (by ID or TIN)
 */
router.get(
  "/companies/:id",
  putlimit({ time: 60, max: 60 }),
  async (req, res) => {
    try {
      if (!req.params.id) return badRequest(res, "Missing id");

      const result = await getCompanyProfile(req.params.id);
      if (!result.status) return badRequest(res, result.error);
      success(res, result.data);
    } catch (error) {
      serverError(res, "Error fetching company profile", error);
    }
  },
);

/**
 * GET /api/client/companies/:id/jobs
 * Get company's job posts
 * Query: page?, limit?
 */
router.get(
  "/companies/:id/jobs",
  putlimit({ time: 60, max: 30 }),
  async (req, res) => {
    try {
      if (!req.params.id) return badRequest(res, "Missing id");

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const result = await getCompanyJobs(req.params.id, page, limit);
      if (!result.status) return badRequest(res, result.error);
      success(res, result.data);
    } catch (error) {
      serverError(res, "Error fetching company jobs", error);
    }
  },
);

// =======================
// NOTIFICATIONS
// =======================

/**
 * GET /api/client/notifications
 * Get user notifications
 * Query: unread?, page?, limit?
 */
router.get("/notifications", check, async (req: Auth, res) => {
  try {
    const unreadOnly = req.query.unread === "true";
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await getNotifications(
      req.user?.id || "",
      unreadOnly,
      page,
      limit,
    );
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error fetching notifications", error);
  }
});

/**
 * PUT /api/client/notifications/read
 * Mark notifications as read
 * Body: { ids?: string[] } - if empty, marks all as read
 */
router.put("/notifications/read", check, async (req: Auth, res) => {
  try {
    const { ids } = req.body;

    const result = await markNotificationsRead(req.user?.id || "", ids);
    if (!result.status) return badRequest(res, result.error);
    success(res);
  } catch (error) {
    serverError(res, "Error marking notifications as read", error);
  }
});

/**
 * GET /api/client/notifications/unread/count
 * Get unread notification count
 */
router.get("/notifications/unread/count", check, async (req: Auth, res) => {
  try {
    const result = await getUnreadNotificationCount(req.user?.id || "");
    if (!result.status) return badRequest(res, result.error);
    success(res, result.data);
  } catch (error) {
    serverError(res, "Error fetching unread count", error);
  }
});

export default router;
