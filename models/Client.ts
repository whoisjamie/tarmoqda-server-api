import { model, Schema, Types } from "mongoose";

const client = new Schema({
  username: { type: String, required: true, unique: true, immutable: true }, // username
  phone: { type: String, required: true }, // phone number uzb only for now.
  password: { type: String, required: true }, // this is for password hashed.
  email: String,
  devices: [
    {
      DT: String, // ← DT means device type
      os: String, // operating system
      did: String, // device id.
      lastActive: Number, // unix timestamp
    },
  ],
  status: Number, // 1-not verified, 2-verified, 3- suspended, 4-deleted.
  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: { type: Number }, // timestamp
  lastLogin: Number, // timestamp of last login
});

client.index({ phone: 1 }); // Phone number search

const resume = new Schema(
  {
    CID: { type: Types.ObjectId, ref: "Client", required: true },
    headline: { type: String }, // eg "Senior Backend Engineer — Node/Rust"
    slug: { type: String, index: true }, // optional short url id
    firstname: String, // firstname
    lastname: String, // lastname
    birthday: Number, // as timestamp
    region: Number, // one of the 13 regions
    address: { type: String, default: "" },
    bio: { type: String, default: "" },
    avatar: { type: String, default: "" }, // profile img link
    bg: { type: String, default: "" }, // bg img link
    langs: [String], // name of the langs user speaks
    field: Number,
    contact: {
      web: { type: String, default: "" },
      linkedin: { type: String, default: "" }, // link to lenkdin
      telegram: { type: String, default: "" }, // telegram link
      github: { type: String, default: "" }, // link to github if available
      x: { type: String, default: "" }, // link to x profile
      ig: { type: String, default: "" }, // link to instagram
      phone: { type: String, default: "" },
    },
    objective: { type: String, default: "" },
    experience: [
      {
        title: String,
        company: String,
        location: String,
        start: Number, // unix timestamp
        end: Number, // unix timestamp
        current: Boolean,
        desc: String,
      },
    ],
    education: [
      {
        school: String,
        degree: String,
        field: String,
        start: Number, // unix timestamp
        end: Number, // unix timestamp
        grade: String,
        desc: String,
      },
    ],
    skills: [String], // can be many things
    interests: [String],
    jobpref: {
      jobtype: { type: Number, default: 1 }, // 1 fulltime, 2 part time, 3 internship, 4 contract
      field: [Number], // IT, Marketing, etc.
      location: [Number],
      min: Number, // this is minimum salary
      max: Number, // this is maximum salary
      remote: { type: Boolean, default: true },
    },
    // new: light weight profile completeness score (0-100)
    profileCompletion: { type: Number, min: 0, max: 100, default: 10 },
    status: { type: Number, default: 2 }, // 1- employed, 2-searching job while employed, 3-fully unemployed,
    updatedAt: { type: Number },
  },
  { versionKey: false },
);

resume.index({ CID: 1 }, { unique: true }); // One resume per user
resume.index({ region: 1 }); // Filter by region
resume.index({ updatedAt: -1 }); // Recently updated resumes

// Applicant with fixed stage tracking
const applicantSchema = new Schema({
  PID: { type: Types.ObjectId, ref: "Post", required: true }, // Job post
  BID: { type: Types.ObjectId, ref: "Business", required: true },
  RID: { type: Types.ObjectId, ref: "Resume", required: true },

  // Current stage in the pipeline
  currentStage: { type: Number, default: 1 }, // 1-applied, 2-screening, 3-interview, 4-offer, 5-hired, 6-rejected

  // Stage history - track when they moved through pipeline
  stageHistory: [
    {
      stage: Number,
      movedAt: { type: Number, default: () => Date.now() },
      movedBy: { type: Types.ObjectId, ref: "Staff" }, // Which staff moved them
    },
  ],

  // Staff notes on this applicant
  notes: [
    {
      text: String,
      addedBy: { type: Types.ObjectId, ref: "Staff" },
      addedAt: { type: Number, default: () => Date.now() },
    },
  ],

  // Quick filtering tags
  tags: [String], // e.g., ["strong_candidate", "needs_followup", "overqualified"]

  // Rating from recruiters (1-5 stars)
  rating: { type: Number, min: 1, max: 5 },

  // Custom question answers from job post
  answers: [
    {
      question: String, // The question asked
      answer: Schema.Types.Mixed, // String or array
    },
  ],

  // Interviews scheduled
  interviews: [{ type: Types.ObjectId, ref: "Interview" }],

  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: Number,
});

applicantSchema.index({ PID: 1, currentStage: 1 }); // Get applicants by stage for a job
applicantSchema.index({ BID: 1, CID: 1 }); // Check if user already applied to company
applicantSchema.index({ CID: 1, createdAt: -1 }); // User's application history

const save = new Schema({
  CID: { type: Types.ObjectId, ref: "Client", required: true },
  job: String,
  createdAt: { type: Number, default: () => Date.now() },
});

export const Client = model("Client", client);
export const Resume = model("Resume", resume);
export const Applicant = model("Applicant", applicantSchema);
export const Subscribe = model("Subscribe", save);
