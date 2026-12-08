import { Router } from "express";
import { handleMessage, handleReport } from "../services/public";
import { badRequest, putlimit, serverError, success } from "../middlewares";
import {
  getCompanyJobs,
  getCompanyProfile,
  getJobDetails,
  searchCompanies,
  searchJobs,
} from "../services/client";
import { fetchResume } from "../services/business";

const router = Router();

// Search jobs with filters
router.get("/job/search", putlimit({ time: 60, max: 30 }), async (req, res) => {
  try {
    const filters = {
      field: req.query.field ? parseInt(req.query.field as string) : undefined,
      type: req.query.type ? parseInt(req.query.type as string) : undefined,
      place: req.query.place ? parseInt(req.query.place as string) : undefined,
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

    const job = await searchJobs(filters, page, limit);
    if (!job.status) return badRequest(res, job.error);
    success(res, job.data);
  } catch (error) {
    serverError(res, "error searching jobs", error);
  }
});

// Get single job details
router.get("/job/:id", putlimit({ time: 60, max: 60 }), async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) return badRequest(res, "Missing id");
    const job = await getJobDetails(id);
    if (!job.status) return badRequest(res, job.error);
    success(res, job.data);
  } catch (error) {
    serverError(res, "error fetching job details", error);
  }
});

router.get("/resume/:id", async (req, res) => {
  const id = req.params.id;
  if (!id) return badRequest(res, "Missing resume id");
  const job = await fetchResume(id);
  if (!job.status) return badRequest(res, job.error);
  success(res, { data: job.data });
});

// Search companies
router.get(
  "/company/search",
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

      const job = await searchCompanies(query, page, limit);
      if (!job.status) return badRequest(res, job.error);
      success(res, job.data);
    } catch (error) {
      serverError(res, "error searching companies", error);
    }
  },
);

// Get company profile (by ID or TIN)
router.get(
  "/company/:id",
  putlimit({ time: 60, max: 60 }),
  async (req, res) => {
    try {
      const id = req.params.id;
      if (!id) return badRequest(res, "Missing id");
      const job = await getCompanyProfile(id);
      if (!job.status) return badRequest(res, job.error);
      success(res, job.data);
    } catch (error) {
      serverError(res, "error fetching company profile", error);
    }
  },
);

// Get company's job posts
router.get(
  "/company/jobs/:id",
  putlimit({ time: 60, max: 30 }),
  async (req, res) => {
    const id = req.params.id;
    if (!id) return badRequest(res, "Missing id");
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const job = await getCompanyJobs(id, page, limit);
      if (!job.status) return badRequest(res, job.error);
      success(res, job.data);
    } catch (error) {
      serverError(res, "error fetching company jobs", error);
    }
  },
);

router.post("/message", async (req, res) => {
  const { name, email, text } = req.body;
  const job = await handleMessage(name, email, text);
  if (!job.status) return badRequest(res, job.error);
  success(res);
});
router.post("/report/:type", async (req, res) => {
  const { jobid, reason } = req.body;
  const type = Number(req.params.type);
  const job = await handleReport(jobid, reason, type);
  if (!job.status) return badRequest(res, job.error);
  success(res);
});

export default router;
