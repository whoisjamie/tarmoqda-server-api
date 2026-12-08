import { model, Schema, Types } from "mongoose";

// Simple wallet - tracks what businesses have purchased
const walletSchema = new Schema({
  BID: { type: Types.ObjectId, ref: "Business", unique: true },

  // Current active subscription
  subscription: {
    // Plan: 1-free (3 jobs), 2-basic (10 jobs), 3-pro (unlimited)
    plan: { type: Number, default: 1 },
    // Status: 1-active, 2-expired, 3-cancelled
    status: { type: Number, default: 1 },
    expiresAt: Number, // When current subscription ends
    autoRenew: { type: Boolean, default: false },
  },

  // Credits for posting jobs (if not on subscription)
  jobPostCredits: { type: Number, default: 0 },

  // Simple payment method storage for auto-renewal
  // In Uzbekistan you'll likely use: Click, Payme, Uzum, or bank transfers
  paymentMethod: {
    type: Number, // 1-click, 2-payme, 3-uzum, 4-bank_transfer
    token: String, // Token from payment gateway for recurring charges
    last4: String, // Last 4 digits for display
    expiresAt: Number, // Card expiry
  },

  updatedAt: { type: Number, default: () => Date.now() },
});

// Payment transactions - keep it simple
const transactionSchema = new Schema({
  WID: { type: Types.ObjectId, ref: "Wallet", required: true },
  BID: { type: Types.ObjectId, ref: "Business", required: true },

  // What they're paying for
  // Type: 1-subscription, 2-job_post, 3-resume_access, 4-topup
  type: { type: Number, required: true },
  amount: { type: Number, required: true }, // In UZS (so'ms)

  // Payment gateway details
  // Gateway: 1-click, 2-payme, 3-uzum, 4-bank_transfer, 5-manual
  gateway: { type: Number, required: true },
  gatewayTxId: String, // Transaction ID from payment provider

  // Status: 1-pending, 2-completed, 3-failed, 4-refunded
  status: { type: Number, default: 1 },
  errorMessage: String, // If failed, why?

  // What this payment unlocked
  subscriptionPlan: Number, // If type=1, which plan
  subscriptionDays: Number, // If type=1, duration in days
  jobPostCount: Number, // If type=2, how many posts

  // Promo code applied
  promoCode: String,
  discountAmount: { type: Number, default: 0 },

  createdAt: { type: Number, default: () => Date.now() },
  completedAt: Number,
  refundedAt: Number,
});

transactionSchema.index({ BID: 1, createdAt: -1 }); // Business payment history
transactionSchema.index({ status: 1, createdAt: -1 }); // Pending payments
transactionSchema.index({ gatewayTxId: 1 }); // Webhook lookups

// Simple promo codes
const promoSchema = new Schema({
  code: { type: String, unique: true, required: true, uppercase: true },
  description: String,

  // Discount
  discountPercent: Number, // Percentage off (e.g., 20 for 20% off)
  discountAmount: Number, // Fixed amount off in UZS

  // Limits
  maxUses: Number, // Total uses allowed (null = unlimited)
  currentUses: { type: Number, default: 0 },

  // Validity
  validFrom: { type: Number, required: true },
  validUntil: { type: Number, required: true },

  active: { type: Boolean, default: true },
  createdAt: { type: Number, default: () => Date.now() },
});

promoSchema.index({ code: 1, active: 1 });

export const Wallet = model("Wallet", walletSchema);
export const Transaction = model("Transaction", transactionSchema);
export const PromoCode = model("PromoCode", promoSchema);
