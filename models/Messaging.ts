import { model, Schema, Types } from "mongoose";

// Fixed conversation schema
const conversationSchema = new Schema({
  // Conversation type: 1-dm, 2-application_chat, 3-team_group
  type: { type: Number, required: true },

  // Who's in this chat
  participants: [
    {
      // User type: "Client" or "Staff"
      userType: { type: String, enum: ["Client", "Staff"], required: true },
      userId: {
        type: Types.ObjectId,
        refPath: "participants.userType",
        required: true,
      },
      name: String, // Cache for display
      avatar: String,

      joinedAt: { type: Number, default: () => Date.now() },
      lastRead: { type: Number, default: () => Date.now() }, // For unread count
      muted: { type: Boolean, default: false },
    },
  ],

  BID: { type: Types.ObjectId, ref: "Business", required: true },

  // For application chats only
  AID: { type: Types.ObjectId, ref: "Applicant" }, // Links to application

  // Chat title (auto-generated for applications, custom for groups)
  title: String,

  // Last message cache - so inbox doesn't need to query messages
  lastMessage: {
    text: String,
    senderId: Types.ObjectId,
    senderType: String, // "Client" or "Staff"
    sentAt: Number,
  },

  // Status: 1-active, 2-archived
  status: { type: Number, default: 1 },

  createdAt: { type: Number, default: () => Date.now() },
  updatedAt: { type: Number, default: () => Date.now() },
});

conversationSchema.index({ BID: 1, type: 1 }); // Business conversations by type
conversationSchema.index({ "participants.userId": 1 }); // User's conversations
conversationSchema.index({ AID: 1 }, { unique: true, sparse: true }); // One chat per application
conversationSchema.index({ updatedAt: -1 }); // Recent activity

// Fixed message schema
const messageSchema = new Schema({
  CID: { type: Types.ObjectId, ref: "Conversation", required: true },

  // Who sent this
  senderId: { type: Types.ObjectId, required: true },
  senderType: { type: String, enum: ["Client", "Staff"], required: true },

  text: { type: String, required: true },

  // Message type: 1-text, 2-system_notification, 3-interview_link
  messageType: { type: Number, default: 1 },

  // For system messages and special content
  metadata: {
    // Stage change notifications
    stageFrom: Number,
    stageTo: Number,

    // Interview scheduling
    interviewId: Types.ObjectId,
    interviewLink: String,

    // Action type for system msgs
    action: String, // "stage_change", "interview_scheduled", etc
  },

  // Who read this message
  readBy: [
    {
      userId: Types.ObjectId,
      readAt: { type: Number, default: () => Date.now() },
    },
  ],

  createdAt: { type: Number, default: () => Date.now() },

  // For edits (future feature)
  edited: { type: Boolean, default: false },
  editedAt: Number,
});

messageSchema.index({ CID: 1, createdAt: -1 }); // Messages for conversation
messageSchema.index({ senderId: 1, createdAt: -1 }); // User's sent messages

// Fixed notification schema
const notificationSchema = new Schema({
  // Who receives this
  recipientId: { type: Types.ObjectId, required: true },
  recipientType: { type: String, enum: ["Client", "Staff"], required: true },

  // Notification type:
  // 1-new_message, 2-application_update, 3-interview_scheduled,
  // 4-interview_reminder, 5-new_applicant, 6-job_expiring
  type: { type: Number, required: true },

  title: { type: String, required: true },
  body: { type: String, required: true },

  // Where this notification should navigate to
  deepLink: {
    type: String, // "conversation", "applicant", "interview", "job"
    conversationId: Types.ObjectId,
    applicantId: Types.ObjectId,
    interviewId: Types.ObjectId,
    jobId: Types.ObjectId,
  },

  // Status
  read: { type: Boolean, default: false },
  readAt: Number,

  // Push notification tracking
  pushed: { type: Boolean, default: false },
  pushedAt: Number,

  createdAt: { type: Number, default: () => Date.now() },

  // Auto-delete after 30 days
  expiresAt: {
    type: Number,
    default: () => Date.now() + 30 * 24 * 60 * 60 * 1000,
  },
});

const inquiry = new Schema({
  name: String,
  email: String,
  text: String,
  createdAt: { type: Number },
});

notificationSchema.index({ recipientId: 1, createdAt: -1 }); // User notifications
notificationSchema.index({ recipientId: 1, read: 1 }); // Unread count
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL auto-delete

export const Conversation = model("Conversation", conversationSchema);
export const Message = model("Message", messageSchema);
export const Notification = model("Notification", notificationSchema);
export const Inquiry = model("Inquiry", inquiry);
