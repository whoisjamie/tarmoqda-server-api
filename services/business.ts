import { Business, Post, Staff } from "../models/Business";
import { Transaction, Wallet } from "../models/Payment";
import { Applicant, Resume } from "../models/Client";
import { Conversation, Message, Notification } from "../models/Messaging";
import { logger } from "../utils";

// ============================================
// COMPANY PROFILE SERVICES
// ============================================

export async function getCompany(id: string) {
  const biz = await Business.findById(id);
  if (!biz) return { status: false, error: "Company not found" };
  return { status: true, data: biz };
}

export async function getDash(id: string) {
  const staff = await Staff.findById(id).populate("BID").select("-password");
  if (!staff) return { status: false, error: "staff not found" };
  const biz = await Business.findById(staff.BID);
  if (!biz) return { status: false, error: "business not found" };
  if (!staff.permissions?.manageBilling)
    return { status: true, data: { staff, biz } };
  const wallet = await Wallet.findById(biz.WID);
  return { status: true, data: { staff, biz, wallet } };
}

export async function updateAbout(
  id: string,
  bio?: string,
  industry?: number,
  address?: string,
  size?: number,
) {
  const biz = await Business.findById(id);
  if (!biz) return { status: false, error: "Company not found" };

  // Only update fields that are provided
  if (bio !== undefined) biz.bio = bio;
  if (industry !== undefined) biz.industry = industry;
  if (address !== undefined) biz.address = address;
  if (size !== undefined) biz.size = size;

  biz.updatedAt = Date.now();
  await biz.save();

  return { status: true, data: biz };
}

export async function updateContact(
  id: string,
  website?: string,
  phone?: string,
  telegram?: string,
  instagram?: string,
) {
  const biz = await Business.findById(id);
  if (!biz || !biz.contact)
    return { status: false, error: "Company not found" };

  // Update only provided fields
  if (website !== undefined) biz.contact.website = website;
  if (phone !== undefined) biz.contact.phone = phone;
  if (telegram !== undefined) biz.contact.telegram = telegram;
  if (instagram !== undefined) biz.contact.instagram = instagram;

  biz.updatedAt = Date.now();
  await biz.save();

  return { status: true, data: biz };
}

export async function getJobs(businessId: string) {
  try {
    const jobs = await Post.find({ BID: businessId })
      .sort({ createdAt: -1 })
      .limit(3)
      .select("title industry status createdAt companyLogo");

    return { status: true, data: jobs };
  } catch (error) {
    return { status: false, error: "Failed to fetch jobs" };
  }
}

// ============================================
// IAM (IDENTITY & ACCESS MANAGEMENT) SERVICES
// ============================================

export async function getStaffs(id: string) {
  const staff = await Staff.find({ BID: id }).select("-password");
  if (!staff) return { status: false, error: "staff not found" };
  return { status: true, data: staff };
}

export async function getStaff(id: string) {
  const staff = await Staff.findById(id).select("-password");
  if (!staff) return { status: false, error: "staff not found" };
  return { status: true, data: staff };
}

export async function editStaff(id: string, name: string, img: string) {
  let edit = await Staff.findById(id).select("-password");
  if (!edit) return { status: false, error: "staff missing" };
  if (name) edit.name = name;
  if (img) edit.avatar = img;
  edit.updatedAt = Date.now();
  await edit.save();
  return { status: true, data: edit };
}

export async function permitStaff(permissions: any, id: string) {
  try {
    const staff = await Staff.findByIdAndUpdate(
      id,
      { permissions },
      { new: true },
    ).select("-password");
    if (!staff) return { status: false, error: "staff not found" };
    return { status: true, data: staff };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to edit permits" };
  }
}

export async function deleteStaff(id: string, actor: string, biz: string) {
  try {
    const compare = await Staff.findById(actor);
    if (!compare) return { status: false, error: "user not found" };
    if (!compare.permissions?.manageTeam || compare.BID.toString() !== biz)
      return { status: false, error: "not authorized" };
    const staff = await Staff.findByIdAndUpdate(
      id,
      { status: 4 },
      { new: true },
    ).select("-password");
    return { status: true, data: staff };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Error while terminating staff" };
  }
}

export async function suspendStaff(
  id: string,
  status: number,
  actor: string,
  biz: string,
) {
  try {
    const compare = await Staff.findById(actor);
    if (!compare) return { status: false, error: "user not found" };
    if (!compare.permissions?.manageTeam || compare.BID.toString() !== biz)
      return { status: false, error: "not authorized" };
    const staff = await Staff.findByIdAndUpdate(
      id,
      { status },
      { new: true },
    ).select("-password");
    return { status: true, data: staff };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Error while suspending staff" };
  }
}

// ============================================
// JOB POST MANAGEMENT SERVICES
// ============================================

export async function postJob(payload: any) {
  try {
    const wallet = await Wallet.findOne({ BID: payload.BID });

    if (!wallet) return { status: false, error: "Missing wallet or company" };

    // Validate posting ability
    const canPost = validateJobPost(wallet, payload.visibility);
    if (!canPost.status) return { status: false, error: canPost.error };

    await wallet.save();

    const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;

    const job = await Post.create({
      BID: payload.BID,
      createdBy: payload.SID,

      title: payload.title,
      description: payload.desc,
      requirements: payload.requirements,
      benefits: payload.benefits,

      type: payload.type,
      location: payload.place,
      region: payload.region,
      address: payload.address,

      salary: payload.salary,
      field: payload.field,
      experienceLevel: payload.experienceLevel,

      questions: payload.extra?.questions,
      pipeline: payload.pipeline,

      visibility: payload.visibility,
      status: payload.visibility === 1 ? 1 : 2,

      publishedAt: payload.visibility === 1 ? undefined : Date.now(),
      expiresAt,
    });

    return { status: true, data: job };
  } catch (err) {
    logger.error(err);
    return { status: false, error: "Error while creating post" };
  }
}

export async function getposts(BID: string) {
  try {
    const jobs = await Post.find({ BID });
    return { status: true, data: jobs };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Error while fetching job posts" };
  }
}

export async function getPost(id: string) {
  try {
    const post = await Post.findById(id);
    if (!post) return { status: false, error: "Post not found" };
    return { status: true, data: post };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Error while fetching post" };
  }
}

export async function modifyPost(p: any) {
  try {
    const modified = await Post.findByIdAndUpdate(
      p._id,
      {
        title: p.title,
        desc: p.desc,
        requirements: p.requirements,
        benefits: p.benefits,
        whyUs: p.whyUs,
        type: p.type,
        place: p.place,
        salary: p.salary,
        field: p.field,
        industry: p.industry,
        experienceLevel: p.experienceLevel,
        educationLevel: p.educationLevel,
        gender: p.gender,
        ageRange: p.ageRange,
        region: p.region,
        address: p.address,
        startDate: p.startDate,
        deadline: p.deadline,
        tags: p.tags,
        images: p.images,
        extra: p.extra,
        updatedAt: Date.now(),
      },
      { new: true },
    );
    return { status: true, data: modified };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Error while modifying post" };
  }
}

export async function pausePost(postid: string, staffId: string) {
  try {
    const post = await Post.findByIdAndUpdate(
      postid,
      {
        status: 4, // Paused
        pausedAt: Date.now(),
        pausedBy: staffId,
      },
      { new: true },
    );
    if (!post) return { status: false, error: "Post not found" };
    return { status: true, data: post };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Error while pausing post" };
  }
}

export async function closePost(postid: string) {
  try {
    const post = await Post.findByIdAndUpdate(
      postid,
      {
        status: 3, // Closed
        closedAt: Date.now(),
      },
      { new: true },
    );
    if (!post) return { status: false, error: "Post not found" };
    return { status: true, data: post };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Error while closing post" };
  }
}

export async function repost(postid: string, bid: string) {
  try {
    const wallet = await Wallet.findOne({ BID: bid });
    if (!wallet) return { status: false, error: "Wallet not found" };

    const post = await Post.findById(postid);
    if (!post) return { status: false, error: "Post not found" };

    const canPost = validateJobPost(wallet, post.visibility);
    if (!canPost.status) return { status: false, error: canPost.error };

    post.status = 2;
    post.publishedAt = Date.now();
    post.expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;

    await post.save();
    await wallet.save();

    return { status: true, data: post };
  } catch (err) {
    logger.error(err);
    return { status: false, error: "Error while reposting" };
  }
}

export async function deletePost(id: string) {
  try {
    const post = await Post.findByIdAndDelete(id);
    if (!post) return { status: false, error: "post not found" };
    return { status: true, data: post };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to delete post" };
  }
}

interface ValidateResult {
  status: boolean;
  error?: string;
}

function validateJobPost(wallet: any, visibility: number): ValidateResult {
  // Draft posts are always free
  if (!visibility || visibility === 1) {
    return { status: true };
  }

  const sub = wallet.subscription;

  // Subscription active
  if (sub?.status === 1 && sub.expiresAt && sub.expiresAt > Date.now()) {
    // Pro plan → unlimited
    if (sub.plan === 3) {
      return { status: true };
    }

    // Basic / Free plans can still be limited later
    // For now: allow posting
    return { status: true };
  }

  // No active subscription → use credits
  if (wallet.jobPostCredits > 0) {
    wallet.jobPostCredits -= 1;
    return { status: true };
  }

  return { status: false, error: "No active subscription or job credits" };
}

// ============================================
// ATS (APPLICANT TRACKING SYSTEM) SERVICES
// ============================================

export async function fetchApplicants(jobId: string) {
  try {
    const applicants = await Applicant.find({ post: jobId })
      .populate("RID", "firstname lastname avatar headline") // Get basic resume info
      .sort({ updatedAt: -1 });

    const post = await Post.findById(jobId);
    return { status: true, data: { post, applicants } };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to fetch applicants" };
  }
}

export async function fetchResume(id: string) {
  try {
    const resume = await Resume.findById(id);
    if (!resume) return { status: false, error: "Resume not found" };
    return { status: true, data: resume };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to fetch resume" };
  }
}

export async function changeStage(appid: string, stage: number) {
  try {
    let applicant = await Applicant.findById(appid);
    if (!applicant) return { status: false, error: "Applicant not found" };

    // Add stage change to history
    applicant.currentStage = stage;
    applicant.stageHistory.push({ stage, movedAt: Date.now() });
    applicant.updatedAt = Date.now();
    await applicant.save();

    return { status: true, data: applicant };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to change stage for applicant" };
  }
}

export async function addNote(
  applicantId: string,
  text: string,
  staffId: string,
) {
  try {
    const applicant = await Applicant.findByIdAndUpdate(
      applicantId,
      {
        $push: {
          notes: {
            text,
            addedBy: staffId,
            addedAt: Date.now(),
          },
        },
        $set: { updatedAt: Date.now() },
      },
      { new: true },
    );

    if (!applicant) return { status: false, error: "Applicant not found" };
    return { status: true, data: applicant };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to add note" };
  }
}

export async function addTag(applicantId: string, tag: string) {
  try {
    const applicant = await Applicant.findByIdAndUpdate(
      applicantId,
      {
        $addToSet: { tags: tag }, // addToSet prevents duplicates
        $set: { updatedAt: Date.now() },
      },
      { new: true },
    );

    if (!applicant) return { status: false, error: "Applicant not found" };
    return { status: true, data: applicant };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to add tag" };
  }
}

export async function removeTag(applicantId: string, tag: string) {
  try {
    const applicant = await Applicant.findByIdAndUpdate(
      applicantId,
      {
        $pull: { tags: tag },
        $set: { updatedAt: Date.now() },
      },
      { new: true },
    );

    if (!applicant) return { status: false, error: "Applicant not found" };
    return { status: true, data: applicant };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to remove tag" };
  }
}

export async function rateApplicant(applicantId: string, rating: number) {
  try {
    // Validate rating is between 1-100
    if (rating < 1 || rating > 100) {
      return { status: false, error: "Rating must be between 1 and 100" };
    }

    const applicant = await Applicant.findByIdAndUpdate(
      applicantId,
      {
        rating,
        updatedAt: Date.now(),
      },
      { new: true },
    );

    if (!applicant) return { status: false, error: "Applicant not found" };
    return { status: true, data: applicant };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to rate applicant" };
  }
}
// ============================================
// MESSAGING & NOTIFICATION SERVICES
// ============================================

export async function fetchConversations(bid: string, staffId: string) {
  try {
    // Get all conversations where this staff member is a participant
    const conversations = await Conversation.find({
      BID: bid,
      "participants.userId": staffId,
      status: 1, // Active only
    })
      .sort({ updatedAt: -1 })
      .populate("participants.userId", "name avatar email") // Populate staff/client info
      .limit(50);

    return { status: true, data: conversations };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to fetch conversations" };
  }
}

export async function fetchMessages(
  conversationId: string,
  limit: number = 50,
  before?: number,
) {
  try {
    const query: any = { CID: conversationId };

    // Pagination: fetch messages before a certain timestamp
    if (before) {
      query.createdAt = { $lt: before };
    }

    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("sender", "name avatar");

    return { status: true, data: messages.reverse() }; // Reverse to show oldest first
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to fetch messages" };
  }
}

export async function sendMessage(
  conversationId: string,
  staffId: string,
  text: string,
  metadata?: any,
) {
  try {
    // Create message
    const message = await Message.create({
      CID: conversationId,
      sender: staffId,
      text,
      messageType: metadata ? 2 : 1, // 2 = system message, 1 = regular
      metadata,
    });

    // Update conversation's lastMessage cache
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: {
        text: text.substring(0, 100), // Preview first 100 chars
        SID: staffId,
        senderType: "Staff",
        at: Date.now(),
      },
      updatedAt: Date.now(),
      $inc: { messageCount: 1 },
    });

    return { status: true, data: message };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to send message" };
  }
}

export async function markAsRead(conversationId: string, staffId: string) {
  try {
    const now = Date.now();

    // Update all unread messages in this conversation
    await Message.updateMany(
      {
        CID: conversationId,
        "readBy.userId": { $ne: staffId }, // Not already read by this user
      },
      {
        $push: {
          readBy: {
            userId: staffId,
            at: now,
          },
        },
      },
    );

    // Update lastRead timestamp in conversation participant
    await Conversation.updateOne(
      {
        _id: conversationId,
        "participants.userId": staffId,
      },
      {
        $set: {
          "participants.$.lastRead": now,
        },
      },
    );

    return { status: true, data: { marked: true } };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to mark as read" };
  }
}

export async function fetchNotifications(
  staffId: string,
  limit: number = 20,
  unreadOnly: boolean = false,
) {
  try {
    const query: any = {
      RID: staffId,
      RT: "Staff",
    };

    if (unreadOnly) {
      query.read = false;
    }

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(limit);

    return { status: true, data: notifications };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to fetch notifications" };
  }
}

export async function markNotifRead(notificationId: string) {
  try {
    const notification = await Notification.findByIdAndUpdate(
      notificationId,
      {
        read: true,
        readAt: Date.now(),
      },
      { new: true },
    );

    if (!notification)
      return { status: false, error: "Notification not found" };
    return { status: true, data: notification };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to mark notification as read" };
  }
}

export async function clearNotifs(staffId: string, readOnly: boolean = false) {
  try {
    const query: any = { RID: staffId, RT: "Staff" };

    if (readOnly) {
      query.read = true;
    }

    await Notification.deleteMany(query);
    return { status: true, data: { cleared: true } };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to clear notifications" };
  }
}

// ============================================
// BILLING & WALLET SERVICES
// ============================================

export async function fetchBalance(biz: string) {
  try {
    const wallet = await Wallet.findOne({ BID: biz });
    if (!wallet) return { status: false, error: "Wallet not found" };

    const transactions = await Transaction.find({ WID: wallet._id })
      .sort({ createdAt: -1 })
      .limit(50);

    return { status: true, data: { wallet, transactions } };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Error while fetching billing info" };
  }
}

export async function promote(
  bid: string,
  plan: 1 | 2 | 3,
  trial: boolean = false,
) {
  try {
    // Wallet is linked by BID, not wallet _id
    const wallet = await Wallet.findOne({ BID: bid });
    if (!wallet) {
      return { status: false, error: "Wallet not found" };
    }

    const now = Date.now();

    // Define subscription duration (example: 30 days)
    const DURATION = 30 * 24 * 60 * 60 * 1000;

    wallet.subscription = {
      plan,
      status: trial ? 4 : 1, // 4 = trial, 1 = active
      expiresAt: now + DURATION,
      autoRenew: !trial,
    };

    /**
     * Job credits logic
     * ------------------
     * If you want subscriptions to include credits → set here
     * If Pro is unlimited → credits are ignored anyway
     */
    if (plan === 1) {
      // Free
      wallet.jobPostCredits = trial ? 3 : 1;
    }

    if (plan === 2) {
      // Basic
      wallet.jobPostCredits = trial ? 5 : 10;
    }

    if (plan === 3) {
      // Pro → unlimited, credits irrelevant
      wallet.jobPostCredits = 0;
    }

    wallet.updatedAt = now;
    await wallet.save();

    return { status: true, data: wallet };
  } catch (error) {
    logger.error(error);
    return {
      status: false,
      error: "Error while promoting subscription",
    };
  }
}

// ============================================
// DASHBOARD & ANALYTICS SERVICES
// ============================================

export async function getDashStats(bid: string) {
  try {
    const company = await Business.findById(bid);
    if (!company) return { status: false, error: "Company not found" };

    // Get active jobs count
    const activeJobs = await Post.countDocuments({
      BID: bid,
      status: { $in: [2] }, // Open
    });

    // Get total applicants this month
    const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const newApplicants = await Applicant.countDocuments({
      BID: bid,
      updatedAt: { $gte: monthAgo },
    });

    // Get staff count
    const staffCount = await Staff.countDocuments({
      BID: bid,
      status: { $in: [1, 2] }, // Active/verified only
    });

    // Get total views this month (sum of all job post views)
    const posts = await Post.find({ BID: bid });
    const totalViews = posts.reduce((sum, post) => sum + (post.views || 0), 0);

    return {
      status: true,
      data: {
        activeJobs,
        newApplicants,
        staffCount,
        totalViews,
        companyStats: company.stats,
      },
    };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to get dashboard stats" };
  }
}

export async function getActivityFeed(bid: string, limit: number = 20) {
  try {
    // Get recent applicants with their current stage
    const recentApplicants = await Applicant.find({ BID: bid })
      .sort({ updatedAt: -1 })
      .limit(limit)
      .populate("RID", "firstname lastname avatar")
      .populate("post", "title");

    // Format activity feed
    const feed = recentApplicants.map((app) => {
      return {
        type: "applicant_stage_change",
        applicant: app.RID,
        stage: app.currentStage,
        timestamp: app.updatedAt,
      };
    });

    return { status: true, data: feed };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to get activity feed" };
  }
}

export async function getTopPosts(bid: string, limit: number = 5) {
  try {
    // Get top performing posts by views + applicant count
    const posts = await Post.find({ BID: bid })
      .sort({ views: -1, clicks: -1 })
      .limit(limit)
      .select("title views clicks saves status createdAt");

    // Get applicant count for each post
    const postsWithStats = await Promise.all(
      posts.map(async (post) => {
        const applicantCount = await Applicant.countDocuments({
          post: post._id,
        });
        return {
          ...post.toObject(),
          applicantCount,
        };
      }),
    );

    return { status: true, data: postsWithStats };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "Failed to get top posts" };
  }
}
