import { model, Schema, Types } from "mongoose";

// Simplified admin - just what you need to moderate content and manage the platform
const adminSchema = new Schema({
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  name: String,
  avatar: String,
  devices: [
    {
      DT: String, // ← DT means device type
      os: String, // operating system
      did: String, // device id.
      lastActive: Number, // unix timestamp
    },
  ],
  // Simple role system: 1-superadmin (full access), 2-moderator (review content/reports)
  role: { type: Number, required: true, enum: [1, 2] },

  // Status: 1-active, 2-suspended
  status: { type: Number, default: 1 },

  lastLogin: Number,
  createdAt: { type: Number, default: () => Date.now() },
});

// Simple report system - users flag bad content, admins review
const reportSchema = new Schema({
  // What's being reported
  TID: { type: Types.ObjectId, required: true },
  // Target type: 1-job_post, 2-message, 3-client_profile, 4-business_profile
  TT: { type: Number, required: true, enum: [1, 2, 3, 4] },

  // Who reported
  reporterId: { type: Types.ObjectId, required: true },
  // Reporter type: 1-client, 2-staff
  reporterType: { type: Number, required: true, enum: [1, 2] },

  // Why they reported
  // Category: 1-spam, 2-scam, 3-inappropriate, 4-duplicate, 5-other
  category: { type: Number, required: true },
  reason: String,

  // Admin review
  // Status: 1-pending, 2-resolved, 3-dismissed
  status: { type: Number, default: 1 },
  reviewedBy: { type: Types.ObjectId, ref: "Admin" },
  reviewedAt: Number,
  action: Number, // What admin did: "removed_post", "warned_user", "banned_user", etc

  createdAt: { type: Number, default: () => Date.now() },
});

reportSchema.index({ status: 1, createdAt: -1 }); // Pending reports first
reportSchema.index({ TT: 1, TID: 1 }); // Find reports for specific content

export const Admin = model("Admin", adminSchema);
export const Report = model("Report", reportSchema);
