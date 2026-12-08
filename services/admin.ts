import { Admin } from "../models/Admin";
import { Business, Post } from "../models/Business";
import { Client } from "../models/Client";
import { Report } from "../models/Admin";
import { logger, addit, findit } from "../utils";
import type { SR } from "../types";

// ============================================
// DASHBOARD & STATS
// ============================================

export async function getAdminDashboard(): Promise<SR<any>> {
  try {
    const [
      totalClients,
      totalBusinesses,
      pendingBusinesses,
      activeJobs,
      pendingReports,
      recentClients,
      recentBusinesses,
    ] = await Promise.all([
      Client.countDocuments({ status: 2 }), // Verified clients
      Business.countDocuments({ status: 2 }), // Verified businesses
      Business.countDocuments({ status: 1 }), // Pending verification
      Post.countDocuments({ status: 2 }), // Active jobs
      Report.countDocuments({ status: 1 }), // Pending reports
      Client.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .select("-password -devices"),
      Business.find().sort({ createdAt: -1 }).limit(10),
    ]);

    return {
      status: true,
      data: {
        stats: {
          totalClients,
          totalBusinesses,
          pendingBusinesses,
          activeJobs,
          pendingReports,
        },
        recentClients,
        recentBusinesses,
      },
    };
  } catch (error) {
    logger.error("Get admin dashboard error:", error);
    return { status: false, error: "Failed to fetch dashboard" };
  }
}

// ============================================
// BUSINESS MANAGEMENT
// ============================================

export async function getPendingBusinesses(
  page: number = 1,
  limit: number = 20,
): Promise<SR<any>> {
  try {
    const skip = (page - 1) * limit;

    const [businesses, total] = await Promise.all([
      Business.find({ status: 1 }) // Pending
        .sort({ createdAt: 1 }) // Oldest first
        .skip(skip)
        .limit(limit),
      Business.countDocuments({ status: 1 }),
    ]);

    return {
      status: true,
      data: {
        businesses,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("Get pending businesses error:", error);
    return { status: false, error: "Failed to fetch businesses" };
  }
}

export async function verifyBusiness(
  adminId: string,
  businessId: string,
): Promise<SR<void>> {
  try {
    const business = await Business.findById(businessId);
    if (!business) return { status: false, error: "Business not found" };

    if (business.status !== 1) {
      return { status: false, error: "Business not pending verification" };
    }

    business.status = 2; // Verified
    business.updatedAt = Date.now();
    await business.save();

    // Log action (if you implement audit logs)
    logger.info(`Admin ${adminId} verified business ${businessId}`);

    return { status: true };
  } catch (error) {
    logger.error("Verify business error:", error);
    return { status: false, error: "Failed to verify business" };
  }
}

export async function rejectBusiness(
  adminId: string,
  businessId: string,
  reason: string,
): Promise<SR<void>> {
  try {
    const business = await Business.findById(businessId);
    if (!business) return { status: false, error: "Business not found" };

    // Store rejection reason in memcached for 30 days
    await addit(`rejection:${businessId}`, reason, 30 * 24 * 60 * 60);

    business.status = 4; // Deleted/rejected
    business.updatedAt = Date.now();
    await business.save();

    logger.info(`Admin ${adminId} rejected business ${businessId}: ${reason}`);

    return { status: true };
  } catch (error) {
    logger.error("Reject business error:", error);
    return { status: false, error: "Failed to reject business" };
  }
}

export async function suspendBusiness(
  adminId: string,
  businessId: string,
  reason: string,
): Promise<SR<void>> {
  try {
    const business = await Business.findById(businessId);
    if (!business) return { status: false, error: "Business not found" };

    // Store suspension reason
    await addit(`suspension:${businessId}`, reason, 90 * 24 * 60 * 60);

    business.status = 3; // Suspended
    business.updatedAt = Date.now();
    await business.save();

    // Deactivate all their job posts
    await Post.updateMany(
      { BID: businessId, status: 2 },
      { status: 4 }, // Closed
    );

    logger.info(`Admin ${adminId} suspended business ${businessId}: ${reason}`);

    return { status: true };
  } catch (error) {
    logger.error("Suspend business error:", error);
    return { status: false, error: "Failed to suspend business" };
  }
}

export async function searchBusinesses(
  query: string,
  status?: number,
  page: number = 1,
  limit: number = 20,
): Promise<SR<any>> {
  try {
    const skip = (page - 1) * limit;
    const searchQuery: any = {};

    if (query) {
      searchQuery.$or = [
        { name: { $regex: query, $options: "i" } },
        { tin: { $regex: query, $options: "i" } },
      ];
    }

    if (status !== undefined) {
      searchQuery.status = status;
    }

    const [businesses, total] = await Promise.all([
      Business.find(searchQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Business.countDocuments(searchQuery),
    ]);

    return {
      status: true,
      data: {
        businesses,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("Search businesses error:", error);
    return { status: false, error: "Failed to search businesses" };
  }
}

// ============================================
// CLIENT MANAGEMENT
// ============================================

export async function searchClients(
  query: string,
  status?: number,
  page: number = 1,
  limit: number = 20,
): Promise<SR<any>> {
  try {
    const skip = (page - 1) * limit;
    const searchQuery: any = {};

    if (query) {
      searchQuery.$or = [
        { username: { $regex: query, $options: "i" } },
        { phone: { $regex: query, $options: "i" } },
        { email: { $regex: query, $options: "i" } },
      ];
    }

    if (status !== undefined) {
      searchQuery.status = status;
    }

    const [clients, total] = await Promise.all([
      Client.find(searchQuery)
        .select("-password -devices")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Client.countDocuments(searchQuery),
    ]);

    return {
      status: true,
      data: {
        clients,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("Search clients error:", error);
    return { status: false, error: "Failed to search clients" };
  }
}

export async function suspendClient(
  adminId: string,
  clientId: string,
  reason: string,
): Promise<SR<void>> {
  try {
    const client = await Client.findById(clientId);
    if (!client) return { status: false, error: "Client not found" };

    // Store suspension reason
    await addit(`suspension:client:${clientId}`, reason, 90 * 24 * 60 * 60);

    client.status = 3; // Suspended
    client.updatedAt = Date.now();
    await client.save();

    logger.info(`Admin ${adminId} suspended client ${clientId}: ${reason}`);

    return { status: true };
  } catch (error) {
    logger.error("Suspend client error:", error);
    return { status: false, error: "Failed to suspend client" };
  }
}

export async function unsuspendClient(
  adminId: string,
  clientId: string,
): Promise<SR<void>> {
  try {
    const client = await Client.findById(clientId);
    if (!client) return { status: false, error: "Client not found" };
    if (client.status !== 3) {
      return { status: false, error: "Client not suspended" };
    }

    client.status = 2; // Verified
    client.updatedAt = Date.now();
    await client.save();

    logger.info(`Admin ${adminId} unsuspended client ${clientId}`);

    return { status: true };
  } catch (error) {
    logger.error("Unsuspend client error:", error);
    return { status: false, error: "Failed to unsuspend client" };
  }
}

// ============================================
// JOB POST MODERATION
// ============================================

export async function searchJobPosts(
  query?: string,
  status?: number,
  page: number = 1,
  limit: number = 20,
): Promise<SR<any>> {
  try {
    const skip = (page - 1) * limit;
    const searchQuery: any = {};

    if (query) {
      searchQuery.$or = [
        { title: { $regex: query, $options: "i" } },
        { companyName: { $regex: query, $options: "i" } },
      ];
    }

    if (status !== undefined) {
      searchQuery.status = status;
    }

    const [jobs, total] = await Promise.all([
      Post.find(searchQuery).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Post.countDocuments(searchQuery),
    ]);

    return {
      status: true,
      data: {
        jobs,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("Search job posts error:", error);
    return { status: false, error: "Failed to search jobs" };
  }
}

export async function removeJobPost(
  adminId: string,
  postId: string,
  reason: string,
): Promise<SR<void>> {
  try {
    const post = await Post.findById(postId);
    if (!post) return { status: false, error: "Job post not found" };

    // Store removal reason
    await addit(`job_removed:${postId}`, reason, 90 * 24 * 60 * 60);

    post.status = 4; // Closed
    await post.save();

    logger.info(`Admin ${adminId} removed job post ${postId}: ${reason}`);

    return { status: true };
  } catch (error) {
    logger.error("Remove job post error:", error);
    return { status: false, error: "Failed to remove job post" };
  }
}

// ============================================
// REPORT MANAGEMENT
// ============================================

export async function getReports(
  status?: number,
  type?: number,
  page: number = 1,
  limit: number = 20,
): Promise<SR<any>> {
  try {
    const skip = (page - 1) * limit;
    const query: any = {};

    if (status !== undefined) query.status = status;
    if (type !== undefined) query.TT = type;

    const [reports, total] = await Promise.all([
      Report.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Report.countDocuments(query),
    ]);

    return {
      status: true,
      data: {
        reports,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    };
  } catch (error) {
    logger.error("Get reports error:", error);
    return { status: false, error: "Failed to fetch reports" };
  }
}

export async function reviewReport(
  adminId: string,
  reportId: string,
  action: number, // 1-no_action, 2-warned, 3-removed_content, 4-suspended, 5-banned
): Promise<SR<void>> {
  try {
    const report = await Report.findById(reportId);
    if (!report) return { status: false, error: "Report not found" };

    report.status = 3; // Resolved
    report.reviewedBy = adminId as any;
    report.reviewedAt = Date.now();
    report.action = action;
    await report.save();

    // Take action based on review
    if (action === 3) {
      // Remove content
      if (report.TT === 1) {
        // Job post
        await Post.findByIdAndUpdate(report.TID, { status: 4 }); // Close
      }
    } else if (action === 4) {
      // Suspend user
      if (report.TT === 3) {
        // Client profile
        await Client.findByIdAndUpdate(report.TID, { status: 3 }); // Suspend
      } else if (report.TT === 4) {
        // Business profile
        await Business.findByIdAndUpdate(report.TID, { status: 3 });
      }
    }

    logger.info(
      `Admin ${adminId} reviewed report ${reportId}: action ${action}`,
    );

    return { status: true };
  } catch (error) {
    logger.error("Review report error:", error);
    return { status: false, error: "Failed to review report" };
  }
}

export async function dismissReport(
  adminId: string,
  reportId: string,
  notes: string,
): Promise<SR<void>> {
  try {
    const report = await Report.findById(reportId);
    if (!report) return { status: false, error: "Report not found" };

    report.status = 4; // Dismissed
    report.reviewedBy = adminId as any;
    report.reviewedAt = Date.now();
    await report.save();

    logger.info(`Admin ${adminId} dismissed report ${reportId}`);

    return { status: true };
  } catch (error) {
    logger.error("Dismiss report error:", error);
    return { status: false, error: "Failed to dismiss report" };
  }
}

// ============================================
// PLATFORM ANALYTICS
// ============================================

export async function getPlatformAnalytics(): Promise<SR<any>> {
  try {
    const now = Date.now();
    const last30Days = now - 30 * 24 * 60 * 60 * 1000;
    const last7Days = now - 7 * 24 * 60 * 60 * 1000;

    const [
      totalUsers,
      newUsersLast30Days,
      newUsersLast7Days,
      totalBusinesses,
      verifiedBusinesses,
      totalJobs,
      activeJobs,
      newJobsLast30Days,
    ] = await Promise.all([
      Client.countDocuments(),
      Client.countDocuments({ createdAt: { $gte: last30Days } }),
      Client.countDocuments({ createdAt: { $gte: last7Days } }),
      Business.countDocuments(),
      Business.countDocuments({ status: 2 }),
      Post.countDocuments(),
      Post.countDocuments({ status: 2 }),
      Post.countDocuments({ createdAt: { $gte: last30Days } }),
    ]);

    return {
      status: true,
      data: {
        users: {
          total: totalUsers,
          newLast30Days: newUsersLast30Days,
          newLast7Days: newUsersLast7Days,
        },
        businesses: {
          total: totalBusinesses,
          verified: verifiedBusinesses,
        },
        jobs: {
          total: totalJobs,
          active: activeJobs,
          newLast30Days: newJobsLast30Days,
        },
      },
    };
  } catch (error) {
    logger.error("Get platform analytics error:", error);
    return { status: false, error: "Failed to fetch analytics" };
  }
}
