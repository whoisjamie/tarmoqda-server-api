import { Business, Post } from "../models/Business";
import { Applicant, Client, Resume } from "../models/Client";
import type { SR } from "../types";
import { generateUniqueKey, logger } from "../utils";
import { Subscribe } from "../models/Client";
import { baseJobFilter } from "../types";
import { Conversation, Message, Notification } from "../models/Messaging";
import { Types } from "mongoose";

interface JobFilters {
  field?: number;
  type?: number;
  location?: number;
  region?: number;
  experienceLevel?: number;
  salaryMin?: number;
  salaryMax?: number;
  search?: string;
}

// =======================
// PROFILE & RESUME
// =======================

/**
 * Get user profile information
 */
export async function getProfile(userId: string): Promise<SR<any>> {
  try {
    const client = await Client.findById(userId).select("-password");
    if (!client) return { status: false, error: "Client not found" };

    const resume = await Resume.findOne({ CID: userId });

    return {
      status: true,
      data: {
        client,
        resume: resume || null,
      },
    };
  } catch (error) {
    logger.error("getProfile error:", error);
    return { status: false, error: "Failed to fetch profile" };
  }
}

/**
 * Get user dashboard - basic stats and recent activity
 */
export async function getDashboard(userId: string): Promise<SR<any>> {
  try {
    const resume = await Resume.findOne({ CID: userId });
    if (!resume) return { status: false, error: "Resume not found" };

    // Count applications by current stage
    const totalApplications = await Applicant.countDocuments({
      RID: resume._id,
    });

    const stageBreakdown = await Applicant.aggregate([
      { $match: { RID: resume._id } },
      {
        $group: {
          _id: "$currentStage",
          count: { $sum: 1 },
        },
      },
    ]);

    // Get recent applications
    const recentApplications = await Applicant.find({ RID: resume._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("PID", "title")
      .populate("BID", "name logo");

    return {
      status: true,
      data: {
        profileCompletion: resume.profileCompletion || 0,
        totalApplications,
        stageBreakdown,
        recentApplications,
      },
    };
  } catch (error) {
    logger.error("getDashboard error:", error);
    return { status: false, error: "Failed to fetch dashboard" };
  }
}

/**
 * Calculate profile completion percentage
 */
function calculateCompletion(resume: any): number {
  let score = 0;
  const weights = {
    basics: 15, // firstname, lastname
    bio: 10,
    avatar: 5,
    experience: 20,
    education: 15,
    skills: 15,
    objective: 5,
    jobpref: 10,
    contact: 5,
  };

  if (resume.firstname && resume.lastname) score += weights.basics;
  if (resume.bio) score += weights.bio;
  if (resume.avatar) score += weights.avatar;
  if (resume.experience?.length > 0) score += weights.experience;
  if (resume.education?.length > 0) score += weights.education;
  if (resume.skills?.length > 0) score += weights.skills;
  if (resume.objective) score += weights.objective;
  if (resume.jobpref?.jobtype) score += weights.jobpref;
  if (resume.contact?.linkedin || resume.contact?.telegram)
    score += weights.contact;

  return Math.min(score, 100);
}

/**
 * Update basic resume info
 */
export async function updateBasics(
  userId: string,
  data: {
    firstname?: string;
    lastname?: string;
    birthday?: number;
    region?: number;
    field?: number;
    address?: string;
    bio?: string;
    headline?: string;
    objective?: string;
  },
): Promise<SR<any>> {
  try {
    const resume = await Resume.findOne({ CID: userId });
    if (!resume) return { status: false, error: "Resume not found" };

    // Generate slug from headline if new
    if (data.headline && !resume.slug) {
      resume.slug = generateUniqueKey(data.headline);
    }

    // Update fields
    if (data.headline !== undefined) resume.headline = data.headline;
    if (data.firstname !== undefined) resume.firstname = data.firstname;
    if (data.lastname !== undefined) resume.lastname = data.lastname;
    if (data.birthday !== undefined) resume.birthday = data.birthday;
    if (data.region !== undefined) resume.region = data.region;
    if (data.field !== undefined) resume.field = data.field;
    if (data.address !== undefined) resume.address = data.address;
    if (data.bio !== undefined) resume.bio = data.bio;
    if (data.objective !== undefined) resume.objective = data.objective;

    resume.updatedAt = Date.now();
    resume.profileCompletion = calculateCompletion(resume);

    await resume.save();
    return { status: true, data: resume };
  } catch (error) {
    logger.error("updateBasics error:", error);
    return { status: false, error: "Failed to update basics" };
  }
}

/**
 * Update contact/social links
 */
export async function updateContact(
  userId: string,
  contact: {
    web?: string;
    linkedin?: string;
    telegram?: string;
    github?: string;
    x?: string;
    ig?: string;
    phone?: string;
  },
): Promise<SR<any>> {
  try {
    const resume = await Resume.findOne({ CID: userId });
    if (!resume) return { status: false, error: "Resume not found" };

    if (!resume.contact)
      resume.contact = {
        web: "",
        linkedin: "",
        telegram: "",
        github: "",
        x: "",
        ig: "",
        phone: "",
      };

    if (contact.web !== undefined) resume.contact.web = contact.web;
    if (contact.phone !== undefined) resume.contact.phone = contact.phone;
    if (contact.telegram !== undefined)
      resume.contact.telegram = contact.telegram;
    if (contact.ig !== undefined) resume.contact.ig = contact.ig;
    if (contact.linkedin !== undefined)
      resume.contact.linkedin = contact.linkedin;
    if (contact.x !== undefined) resume.contact.x = contact.x;
    if (contact.github !== undefined) resume.contact.github = contact.github;

    resume.updatedAt = Date.now();
    resume.profileCompletion = calculateCompletion(resume);

    await resume.save();
    return { status: true, data: resume };
  } catch (error) {
    logger.error("updateContact error:", error);
    return { status: false, error: "Failed to update contact" };
  }
}

/**
 * Add or update experience entry
 */
export async function updateExperience(
  userId: string,
  experienceData: {
    _id?: string;
    title: string;
    company: string;
    location?: string;
    start: number;
    end?: number;
    current?: boolean;
    desc?: string;
  },
): Promise<SR<any>> {
  try {
    const resume = await Resume.findOne({ CID: userId });
    if (!resume) return { status: false, error: "Resume not found" };

    if (experienceData._id) {
      // Update existing
      const exp = resume.experience.id(experienceData._id);
      if (!exp) return { status: false, error: "Experience not found" };
      Object.assign(exp, experienceData);
    } else {
      // Add new
      resume.experience.push(experienceData as any);
    }

    resume.updatedAt = Date.now();
    resume.profileCompletion = calculateCompletion(resume);
    await resume.save();

    return { status: true, data: resume };
  } catch (error) {
    logger.error("updateExperience error:", error);
    return { status: false, error: "Failed to update experience" };
  }
}

/**
 * Delete experience by array index (1-based)
 */
export async function deleteExperience(
  userId: string,
  index: number,
): Promise<SR<any>> {
  try {
    const resume = await Resume.findOne({ CID: userId });
    if (!resume) return { status: false, error: "Resume not found" };

    const idx = index - 1; // Convert to 0-based
    if (idx >= 0 && idx < resume.experience.length) {
      resume.experience.splice(idx, 1);
    } else {
      return { status: false, error: "Invalid experience index" };
    }

    resume.updatedAt = Date.now();
    resume.profileCompletion = calculateCompletion(resume);
    await resume.save();

    return { status: true, data: resume };
  } catch (error) {
    logger.error("deleteExperience error:", error);
    return { status: false, error: "Failed to delete experience" };
  }
}

/**
 * Add or update education entry
 */
export async function updateEducation(
  userId: string,
  eduData: {
    _id?: string;
    school: string;
    degree: string;
    field: string;
    start: number;
    end?: number;
    grade?: string;
    desc?: string;
  },
): Promise<SR<any>> {
  try {
    const resume = await Resume.findOne({ CID: userId });
    if (!resume) return { status: false, error: "Resume not found" };

    if (eduData._id) {
      const edu = resume.education.id(eduData._id);
      if (!edu) return { status: false, error: "Education not found" };
      Object.assign(edu, eduData);
    } else {
      resume.education.push(eduData as any);
    }

    resume.updatedAt = Date.now();
    resume.profileCompletion = calculateCompletion(resume);
    await resume.save();

    return { status: true, data: resume };
  } catch (error) {
    logger.error("updateEducation error:", error);
    return { status: false, error: "Failed to update education" };
  }
}

/**
 * Delete education by array index (1-based)
 */
export async function deleteEducation(
  userId: string,
  index: number,
): Promise<SR<any>> {
  try {
    const resume = await Resume.findOne({ CID: userId });
    if (!resume) return { status: false, error: "Resume not found" };

    const idx = index - 1;
    if (idx >= 0 && idx < resume.education.length) {
      resume.education.splice(idx, 1);
    } else {
      return { status: false, error: "Invalid education index" };
    }

    resume.updatedAt = Date.now();
    resume.profileCompletion = calculateCompletion(resume);
    await resume.save();

    return { status: true, data: resume };
  } catch (error) {
    logger.error("deleteEducation error:", error);
    return { status: false, error: "Failed to delete education" };
  }
}

/**
 * Update skills, languages, and interests
 */
export async function updateSkills(
  userId: string,
  skills: string[],
  langs: string[],
  interests: string[],
): Promise<SR<any>> {
  try {
    const resume = await Resume.findOne({ CID: userId });
    if (!resume) return { status: false, error: "Resume not found" };

    resume.skills = skills;
    resume.langs = langs;
    resume.interests = interests;
    resume.updatedAt = Date.now();
    resume.profileCompletion = calculateCompletion(resume);

    await resume.save();
    return { status: true, data: resume };
  } catch (error) {
    logger.error("updateSkills error:", error);
    return { status: false, error: "Failed to update skills" };
  }
}

/**
 * Update job preferences
 */
export async function updateJobPreferences(
  userId: string,
  preferences: {
    jobtype?: number;
    field?: number[];
    location?: number[];
    min?: number;
    max?: number;
    remote?: boolean;
  },
): Promise<SR<any>> {
  try {
    const resume = await Resume.findOne({ CID: userId });
    if (!resume) return { status: false, error: "Resume not found" };

    if (!resume.jobpref)
      resume.jobpref = {
        jobtype: 1,
        field: [0],
        location: [0],
        min: 1,
        max: 1,
        remote: false,
      };

    if (preferences.jobtype !== undefined)
      resume.jobpref.jobtype = preferences.jobtype;
    if (preferences.field !== undefined)
      resume.jobpref.field = preferences.field;
    if (preferences.location !== undefined)
      resume.jobpref.location = preferences.location;
    if (preferences.min !== undefined) resume.jobpref.min = preferences.min;
    if (preferences.max !== undefined) resume.jobpref.max = preferences.max;
    if (preferences.remote !== undefined)
      resume.jobpref.remote = preferences.remote;

    resume.updatedAt = Date.now();
    resume.profileCompletion = calculateCompletion(resume);

    await resume.save();
    return { status: true, data: resume };
  } catch (error) {
    logger.error("updateJobPreferences error:", error);
    return { status: false, error: "Failed to update job preferences" };
  }
}

// =======================
// JOB SEARCH & DISCOVERY
// =======================

/**
 * Search jobs with filters
 */
export async function searchJobs(
  filters: JobFilters,
  page = 1,
  limit = 20,
): Promise<SR<any>> {
  try {
    const query: any = { ...baseJobFilter };

    if (filters.field) query.field = filters.field;
    if (filters.type) query.type = filters.type;
    if (filters.location) query.location = filters.location;
    if (filters.region) query.region = filters.region;
    if (filters.experienceLevel)
      query.experienceLevel = filters.experienceLevel;

    // Salary range
    if (filters.salaryMin || filters.salaryMax) {
      if (filters.salaryMin) query["salary.min"] = { $gte: filters.salaryMin };
      if (filters.salaryMax) query["salary.max"] = { $lte: filters.salaryMax };
    }

    // Text search
    if (filters.search) {
      query.$or = [
        { title: { $regex: filters.search, $options: "i" } },
        { description: { $regex: filters.search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;

    const jobs = await Post.find(query)
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("BID", "name logo")
      .lean();

    const total = await Post.countDocuments(query);

    return {
      status: true,
      data: {
        jobs,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("searchJobs error:", error);
    return { status: false, error: "Failed to search jobs" };
  }
}

/**
 * Get job details by ID
 */
export async function getJobDetails(postId: string): Promise<SR<any>> {
  try {
    const job = await Post.findOne({ _id: postId, ...baseJobFilter })
      .populate("BID", "name logo industry size contact bio")
      .lean();

    if (!job) return { status: false, error: "Job not found" };

    // Increment view count
    await Post.updateOne({ _id: postId }, { $inc: { views: 1 } });

    return { status: true, data: job };
  } catch (error) {
    logger.error("getJobDetails error:", error);
    return { status: false, error: "Failed to fetch job details" };
  }
}

/**
 * Get recommended jobs based on user preferences
 */
export async function getRecommendedJobs(
  userId: string,
  limit = 20,
): Promise<SR<any>> {
  try {
    const resume = await Resume.findOne({ CID: userId });

    if (!resume || !resume.jobpref) {
      // Return recent jobs if no preferences
      return searchJobs({}, 1, limit);
    }

    const query: any = { ...baseJobFilter };

    if (resume.jobpref.jobtype) query.type = resume.jobpref.jobtype;
    if (resume.jobpref.field?.length)
      query.field = { $in: resume.jobpref.field };
    if (resume.jobpref.location?.length)
      query.region = { $in: resume.jobpref.location };
    if (resume.jobpref.min) query["salary.min"] = { $gte: resume.jobpref.min };
    if (resume.jobpref.remote) query.location = 3; // remote

    const jobs = await Post.find(query)
      .sort({ publishedAt: -1 })
      .limit(limit)
      .populate("BID", "name logo")
      .lean();

    return { status: true, data: jobs };
  } catch (error) {
    logger.error("getRecommendedJobs error:", error);
    return { status: false, error: "Failed to fetch recommendations" };
  }
}

/**
 * Get similar jobs based on a job post
 */
export async function getSimilarJobs(
  postId: string,
  limit = 5,
): Promise<SR<any>> {
  try {
    const job = await Post.findById(postId);
    if (!job) return { status: false, error: "Job not found" };

    const similar = await Post.find({
      ...baseJobFilter,
      _id: { $ne: postId },
      $or: [
        { field: job.field },
        { type: job.type },
        { region: job.region },
        { BID: job.BID },
      ],
    })
      .sort({ publishedAt: -1 })
      .limit(limit)
      .populate("BID", "name logo")
      .lean();

    return { status: true, data: similar };
  } catch (error) {
    logger.error("getSimilarJobs error:", error);
    return { status: false, error: "Failed to fetch similar jobs" };
  }
}

/**
 * Save/bookmark a job
 */
export async function saveJob(
  userId: string,
  postId: string,
): Promise<SR<void>> {
  try {
    const job = await Post.findById(postId);
    if (!job) return { status: false, error: "Job not found" };

    const existing = await Subscribe.findOne({ CID: userId, job: postId });
    if (existing) return { status: false, error: "Already saved" };

    await Subscribe.create({ CID: userId, job: postId });

    return { status: true };
  } catch (error) {
    logger.error("saveJob error:", error);
    return { status: false, error: "Failed to save job" };
  }
}

/**
 * Unsave/unbookmark a job
 */
export async function unsaveJob(
  userId: string,
  postId: string,
): Promise<SR<void>> {
  try {
    const deleted = await Subscribe.deleteOne({ CID: userId, job: postId });
    if (!deleted.deletedCount) return { status: false, error: "Not saved" };

    return { status: true };
  } catch (error) {
    logger.error("unsaveJob error:", error);
    return { status: false, error: "Failed to unsave job" };
  }
}

/**
 * Get user's saved jobs
 */
export async function getSavedJobs(
  userId: string,
  page = 1,
  limit = 20,
): Promise<SR<any>> {
  try {
    const skip = (page - 1) * limit;

    const saved = await Subscribe.find({ CID: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: "job",
        populate: { path: "BID", select: "name logo" },
      })
      .lean();

    const total = await Subscribe.countDocuments({ CID: userId });

    return {
      status: true,
      data: {
        jobs: saved.map((s: any) => s.job),
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("getSavedJobs error:", error);
    return { status: false, error: "Failed to fetch saved jobs" };
  }
}

// =======================
// JOB APPLICATION
// =======================

/**
 * Apply to a job
 */
export async function applyToJob(
  userId: string,
  postId: string,
  answers?: Array<{ question: string; answer: any }>,
): Promise<SR<any>> {
  try {
    // Verify job exists and is open
    const job = await Post.findOne({
      _id: postId,
      status: 2, // active
      expiresAt: { $gt: Date.now() },
    });

    if (!job) return { status: false, error: "Job not available" };

    // Get user resume
    const resume = await Resume.findOne({ CID: userId });
    if (!resume) return { status: false, error: "Resume not found" };

    // Check if already applied
    const existing = await Applicant.findOne({
      PID: postId,
      RID: resume._id,
    });

    if (existing) return { status: false, error: "Already applied" };

    // Create application
    const application = await Applicant.create({
      PID: postId,
      BID: job.BID,
      RID: resume._id,
      currentStage: 1, // applied
      stageHistory: [{ stage: 1, movedAt: Date.now() }],
      answers: answers || [],
    });

    // Update job application count
    await Post.updateOne({ _id: postId }, { $inc: { applications: 1 } });

    return { status: true, data: application };
  } catch (error) {
    logger.error("applyToJob error:", error);
    return { status: false, error: "Failed to apply" };
  }
}

/**
 * Get user's applications
 */
export async function getApplications(
  userId: string,
  stage?: number,
  page = 1,
  limit = 20,
): Promise<SR<any>> {
  try {
    const resume = await Resume.findOne({ CID: userId });
    if (!resume) return { status: false, error: "Resume not found" };

    const query: any = { RID: resume._id };
    if (stage) query.currentStage = stage;

    const skip = (page - 1) * limit;

    const applications = await Applicant.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("PID", "title expiresAt")
      .populate("BID", "name logo")
      .lean();

    const total = await Applicant.countDocuments(query);

    return {
      status: true,
      data: {
        applications,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("getApplications error:", error);
    return { status: false, error: "Failed to fetch applications" };
  }
}

/**
 * Get application details
 */
export async function getApplicationDetails(
  userId: string,
  applicationId: string,
): Promise<SR<any>> {
  try {
    const resume = await Resume.findOne({ CID: userId });
    if (!resume) return { status: false, error: "Resume not found" };

    const application = await Applicant.findOne({
      _id: applicationId,
      RID: resume._id,
    })
      .populate("PID")
      .populate("BID", "name logo industry contact")
      .lean();

    if (!application) return { status: false, error: "Application not found" };

    return { status: true, data: application };
  } catch (error) {
    logger.error("getApplicationDetails error:", error);
    return { status: false, error: "Failed to fetch application details" };
  }
}

/**
 * Withdraw application
 */
export async function withdrawApplication(
  userId: string,
  applicationId: string,
): Promise<SR<void>> {
  try {
    const resume = await Resume.findOne({ CID: userId });
    if (!resume) return { status: false, error: "Resume not found" };

    const application = await Applicant.findOne({
      _id: applicationId,
      RID: resume._id,
    });

    if (!application) return { status: false, error: "Application not found" };

    // Can't withdraw if already hired or rejected
    if (application.currentStage === 5 || application.currentStage === 6) {
      return { status: false, error: "Cannot withdraw at this stage" };
    }

    // Mark as rejected (withdrawn)
    application.currentStage = 6;
    application.stageHistory.push({
      stage: 6,
      movedAt: Date.now(),
    } as any);
    application.updatedAt = Date.now();
    await application.save();

    return { status: true };
  } catch (error) {
    logger.error("withdrawApplication error:", error);
    return { status: false, error: "Failed to withdraw application" };
  }
}

// =======================
// COMPANY DISCOVERY
// =======================

/**
 * Search companies
 */
export async function searchCompanies(
  query: {
    search?: string;
    industry?: number;
    region?: number;
    size?: number;
  },
  page = 1,
  limit = 20,
): Promise<SR<any>> {
  try {
    const filter: any = { status: 2 }; // verified only

    if (query.industry) filter.industry = query.industry;
    if (query.region) filter.region = query.region;
    if (query.size) filter.size = query.size;

    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: "i" } },
        { bio: { $regex: query.search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;

    const companies = await Business.find(filter)
      .skip(skip)
      .limit(limit)
      .select("name logo industry region size bio stats")
      .lean();

    const total = await Business.countDocuments(filter);

    return {
      status: true,
      data: {
        companies,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("searchCompanies error:", error);
    return { status: false, error: "Failed to search companies" };
  }
}

/**
 * Get company profile by ID or TIN
 */
export async function getCompanyProfile(identifier: string): Promise<SR<any>> {
  try {
    const query: any = { $or: [{ tin: identifier }] };

    if (Types.ObjectId.isValid(identifier)) {
      query.$or.push({ _id: identifier });
    }

    const company = await Business.findOne(query)
      .select("-ownerId -WID")
      .lean();

    if (!company) return { status: false, error: "Company not found" };

    // Get active jobs
    const jobs = await Post.find({
      BID: company._id,
      status: 2,
      expiresAt: { $gt: Date.now() },
    })
      .sort({ publishedAt: -1 })
      .limit(10)
      .select("title field type location region salary expiresAt")
      .lean();

    return {
      status: true,
      data: {
        company,
        jobs,
      },
    };
  } catch (error) {
    logger.error("getCompanyProfile error:", error);
    return { status: false, error: "Failed to fetch company profile" };
  }
}

/**
 * Get company's jobs
 */
export async function getCompanyJobs(
  companyId: string,
  page = 1,
  limit = 20,
): Promise<SR<any>> {
  try {
    const skip = (page - 1) * limit;

    const jobs = await Post.find({
      BID: companyId,
      status: 2,
      expiresAt: { $gt: Date.now() },
    })
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Post.countDocuments({
      BID: companyId,
      status: 2,
      expiresAt: { $gt: Date.now() },
    });

    return {
      status: true,
      data: {
        jobs,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("getCompanyJobs error:", error);
    return { status: false, error: "Failed to fetch company jobs" };
  }
}

// =======================
// NOTIFICATIONS
// =======================

/**
 * Get user notifications
 */
export async function getNotifications(
  userId: string,
  unreadOnly = false,
  page = 1,
  limit = 20,
): Promise<SR<any>> {
  try {
    const query: any = {
      RID: userId,
      RT: "Client",
    };

    if (unreadOnly) query.read = false;

    const skip = (page - 1) * limit;

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Notification.countDocuments(query);

    return {
      status: true,
      data: {
        notifications,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("getNotifications error:", error);
    return { status: false, error: "Failed to fetch notifications" };
  }
}

/**
 * Mark notifications as read
 */
export async function markNotificationsRead(
  userId: string,
  notificationIds?: string[],
): Promise<SR<void>> {
  try {
    const query: any = {
      RID: userId,
      RT: "Client",
    };

    if (notificationIds && notificationIds.length > 0) {
      query._id = { $in: notificationIds };
    }

    await Notification.updateMany(query, {
      $set: { read: true, readAt: Date.now() },
    });

    return { status: true };
  } catch (error) {
    logger.error("markNotificationsRead error:", error);
    return { status: false, error: "Failed to mark notifications as read" };
  }
}

/**
 * Get unread notification count
 */
export async function getUnreadNotificationCount(
  userId: string,
): Promise<SR<any>> {
  try {
    const count = await Notification.countDocuments({
      RID: userId,
      RT: "Client",
      read: false,
    });

    return { status: true, data: { count } };
  } catch (error) {
    logger.error("getUnreadNotificationCount error:", error);
    return { status: false, error: "Failed to get unread count" };
  }
}
