import { Types } from "mongoose";

export interface IJobPost {
  _id?: Types.ObjectId;

  BID: Types.ObjectId;
  createdBy: Types.ObjectId;

  title: string;
  description?: string;
  requirements?: string;
  benefits?: string;

  // Job details
  type: number; // 1-fulltime, 2-parttime, 3-contract, 4-internship
  location: number; // 1-onsite, 2-hybrid, 3-remote
  region?: number;
  address?: string;

  salary?: {
    min?: number;
    max?: number;
    visible?: boolean;
  };

  field?: number;
  industry?: number;
  experienceLevel?: number;
  educationLevel?: number;

  gender?: number;
  ageRange?: [number, number];

  tags?: string[];
  images?: string[];

  questions?: {
    question: string;
    required?: boolean;
    type: number; // 1-text, 2-yes_no, 3-multiple_choice
    options?: string[];
  }[];

  pipeline?: any;
  extra?: any;

  visibility: number; // 1-draft, 2-standard, 3-boosted, 4-urgent

  status: number; // 1-draft, 2-active, 3-paused, 4-closed

  publishedAt?: number;
  expiresAt?: number;
  closedAt?: number;

  createdAt?: number;
  updatedAt?: number;
}

export type SR<T> =
  | { status: true; data?: T }
  | { status: false; error: string; code?: string };

export const baseJobFilter = {
  status: 2, // open
  visibility: { $in: [2, 3, 4] }, // public
  expiredAt: { $gt: Date.now() }, // avoid expired jobs
};

export enum InviteStatus {
  PENDING = 1,
  ACCEPTED = 2,
  EXPIRED = 3,
  CANCELLED = 4,
}
// Generic status helpers
export enum CommonStatus {
  ACTIVE = 1,
  SUSPENDED = 2,
  DELETED = 3,
}
