import { model, Schema, Types } from "mongoose";

// Simplified business schema
const businessSchema = new Schema({
  name: String,
  tin: { type: String, unique: true }, // Tax ID (STIR)
  registration: String, // Registration number
  registeredAt: Number,

  region: Number,
  address: String,
  industry: Number,

  contact: {
    website: String,
    phone: String,
    telegram: String,
    instagram: String,
  },

  logo: String,
  bg: String, // Background image
  size: Number, // Company size (employees)
  bio: String,

  // Status: 1-pending_verification, 2-verified, 3-suspended, 4-deleted
  status: { type: Number, default: 1 },

  // Owner (first staff member who created the business)
  ownerId: { type: Schema.Types.ObjectId, ref: "Staff" },

  WID: { type: Types.ObjectId, ref: "Wallet" }, // Wallet reference

  // Simple stats cache
  stats: {
    activeJobs: { type: Number, default: 0 },
    totalApplicants: { type: Number, default: 0 },
    totalHires: { type: Number, default: 0 },
  },

  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: Number,
});

// Staff members who work for the business
const staffSchema = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },

  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  name: String,
  avatar: String,

  // Role: 1-owner, 2-admin, 3-recruiter, 4-viewer
  role: { type: Number, required: true },

  // Simple permissions
  permissions: {
    manageJobs: { type: Boolean, default: false }, // Post/edit jobs
    manageApplicants: { type: Boolean, default: false }, // Review applications
    manageTeam: { type: Boolean, default: false }, // Invite/remove staff
    manageBilling: { type: Boolean, default: false }, // Payment settings
  },
  devices: [
    {
      DT: String, // ← DT means device type
      os: String, // operating system
      did: String, // device id.
      lastActive: Number, // unix timestamp
    },
  ],
  // Status: 1-active, 2-suspended
  status: { type: Number, default: 1 },

  lastLogin: Number,
  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: { type: Number },
});


// Staff invites
const inviteSchema = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },

  email: { type: String, required: true },
  role: Number,
  permissions: {
    manageJobs: Boolean,
    manageApplicants: Boolean,
    manageTeam: Boolean,
    manageBilling: Boolean,
  },

  token: { type: String, unique: true }, // Invite link token
  invitedBy: { type: Types.ObjectId, ref: "Staff" },

  // Status: 1-pending, 2-accepted, 3-expired
  status: { type: Number, default: 1 },

  createdAt: { type: Number, default: () => Date.now() },
  expiresAt: {
    type: Number,
    default: () => Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
  },
});

// Job posts
const postSchema = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  createdBy: { type: Types.ObjectId, ref: "Staff", required: true },

  title: String,
  description: String,
  requirements: String,
  benefits: String,

  // Job details
  type: Number, // 1-fulltime, 2-parttime, 3-contract, 4-internship
  location: Number, // 1-onsite, 2-hybrid, 3-remote
  region: Number,
  address: String,

  salary: {
    min: Number,
    max: Number,
    visible: { type: Boolean, default: true },
  },

  field: Number, // Industry/field
  experienceLevel: Number, // 1-junior, 2-mid, 3-senior

  // Custom screening questions
  questions: [
    {
      question: String,
      required: { type: Boolean, default: false },
      // Question type: 1-text, 2-yes_no, 3-multiple_choice
      type: Number,
      options: [String], // For multiple choice
    },
  ],

  // Stats
  views: { type: Number, default: 0 },
  applications: { type: Number, default: 0 },

  // Status: 1-draft, 2-active, 3-paused, 4-closed
  status: { type: Number, default: 1 },
  visibility: { type: Number, default: 1 },
  publishedAt: Number,
  expiresAt: Number,
  closedAt: Number,

  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: Number,
});

postSchema.index({ status: 1, publishedAt: -1 }); // Active jobs, newest first

// Interview scheduling
const interviewSchema = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  AID: { type: Types.ObjectId, ref: "Applicant", required: true },
  PID: { type: Types.ObjectId, ref: "Post", required: true },

  title: String,
  // Interview type: 1-phone, 2-video, 3-in_person
  type: Number,

  scheduledAt: Number,
  duration: Number, // Minutes
  location: String, // Address or video link

  // Who's interviewing
  interviewers: [{ type: Types.ObjectId, ref: "Staff" }],

  // Status: 1-scheduled, 2-completed, 3-cancelled, 4-no_show
  status: { type: Number, default: 1 },

  // Post-interview feedback
  feedback: String,
  rating: { type: Number, min: 1, max: 5 },
  recommend: Boolean, // Hire or not

  createdAt: { type: Number, default: () => Date.now() },
});

export const Business = model("Business", businessSchema);
export const Staff = model("Staff", staffSchema);
export const Invite = model("Invite", inviteSchema);
export const Post = model("Post", postSchema);
export const Interview = model("Interview", interviewSchema);
