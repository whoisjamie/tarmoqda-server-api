import { password } from "bun";
import { Admin } from "../models/Admin";
import { logger, parseUserAgent } from "../utils";
import type { SR } from "../types";

// ============================================
// ADMIN SIGNIN (Email + Password)
// ============================================

export async function signinAdmin(
  email: string,
  pwd: string,
  did: string,
  ua: string
): Promise<SR<{ admin: any }>> {
  try {
    // Find admin
    const admin = await Admin.findOne({ email });
    if (!admin) {
      return { status: false, error: "Invalid credentials" };
    }

    // Check if suspended
    if (admin.status === 2) {
      return { status: false, error: "Account suspended" };
    }

    // Verify password
    const match = await password.verify(pwd, admin.password);
    if (!match) {
      return { status: false, error: "Invalid credentials" };
    }

    // Update device info
    const deviceInfo = parseUserAgent(ua);
    const now = Date.now();

    const existingDevice = admin.devices?.find((d) => d.did === did);

    if (existingDevice) {
      existingDevice.lastActive = now;
      existingDevice.os = deviceInfo.os;
      existingDevice.DT = deviceInfo.type;
    } else {
      if (!admin.devices) admin.set("devices", []);
      admin.devices.push({
        DT: deviceInfo.type,
        os: deviceInfo.os,
        did,
        lastActive: now,
      });
    }

    admin.lastLogin = now;
    await admin.save();

    return { status: true, data: { admin } };
  } catch (error) {
    logger.error("Admin signin error:", error);
    return { status: false, error: "Sign in failed" };
  }
}

// ============================================
// ADMIN CREATION (Manual - only by superadmin)
// ============================================

export async function createAdmin(
  email: string,
  name: string,
  pwd: string,
  role: number // 1-superadmin, 2-moderator
): Promise<SR<{ admin: any }>> {
  try {
    // Check if email already used
    const exists = await Admin.exists({ email });
    if (exists) {
      return { status: false, error: "Email already in use" };
    }

    // Validate role
    if (role !== 1 && role !== 2) {
      return { status: false, error: "Invalid role" };
    }

    // Hash password
    const hashed = await password.hash(pwd, { algorithm: "bcrypt", cost: 10 });

    // Create admin
    const admin = await Admin.create({
      email,
      name,
      password: hashed,
      role,
      status: 1, // Active
    });

    return { status: true, data: { admin } };
  } catch (error) {
    logger.error("Create admin error:", error);
    return { status: false, error: "Failed to create admin" };
  }
}

// ============================================
// PASSWORD MANAGEMENT
// ============================================

export async function changeAdminPassword(
  adminId: string,
  currentPassword: string,
  newPassword: string
): Promise<SR<void>> {
  try {
    const admin = await Admin.findById(adminId);
    if (!admin) {
      return { status: false, error: "Admin not found" };
    }

    // Verify current password
    const match = await password.verify(currentPassword, admin.password);
    if (!match) {
      return { status: false, error: "Current password incorrect" };
    }

    // Hash new password
    const hashed = await password.hash(newPassword, { algorithm: "bcrypt", cost: 10 });
    admin.password = hashed;
    await admin.save();

    return { status: true };
  } catch (error) {
    logger.error("Change password error:", error);
    return { status: false, error: "Password change failed" };
  }
}

// ============================================
// ADMIN MANAGEMENT (Superadmin only)
// ============================================

export async function suspendAdmin(
  adminId: string,
  reason: string
): Promise<SR<void>> {
  try {
    const admin = await Admin.findById(adminId);
    if (!admin) {
      return { status: false, error: "Admin not found" };
    }

    if (admin.role === 1) {
      return { status: false, error: "Cannot suspend superadmin" };
    }

    admin.status = 2; // Suspended
    await admin.save();

    return { status: true };
  } catch (error) {
    logger.error("Suspend admin error:", error);
    return { status: false, error: "Failed to suspend admin" };
  }
}

export async function reactivateAdmin(adminId: string): Promise<SR<void>> {
  try {
    const admin = await Admin.findById(adminId);
    if (!admin) {
      return { status: false, error: "Admin not found" };
    }

    admin.status = 1; // Active
    await admin.save();

    return { status: true };
  } catch (error) {
    logger.error("Reactivate admin error:", error);
    return { status: false, error: "Failed to reactivate admin" };
  }
}

export async function listAdmins(): Promise<SR<{ admins: any[] }>> {
  try {
    const admins = await Admin.find({}, { password: 0 }); // Exclude password
    return { status: true, data: { admins } };
  } catch (error) {
    logger.error("List admins error:", error);
    return { status: false, error: "Failed to fetch admins" };
  }
}
