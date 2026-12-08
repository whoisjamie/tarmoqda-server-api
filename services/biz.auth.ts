import { password } from "bun";
import { Business, Invite, Staff } from "../models/Business";
import {
  findit,
  generateComQr,
  logger,
  parseUserAgent,
  properstamp,
  removeit,
  sendotpemail,
} from "../utils";

import type { SR } from "../types";
import { Wallet } from "../models/Payment";

// ============================================
// BUSINESS REGISTRATION
// ============================================

export async function verifyBusiness(
  tin: string,
  name: string,
  registration: string,
  address: string,
  date: string,
) {
  try {
    // Check if TIN already registered
    const existing = await Business.exists({ tin });
    if (existing) {
      return { status: false, error: "Business already registered" };
    }

    // Create business
    const registeredAt = properstamp(date);
    const business = await Business.create({
      tin,
      name,
      registration,
      address,
      registeredAt,
      status: 1, // Pending verification
    });

    // Create wallet
    await Wallet.create({ BID: business._id });

    // Generate QR code
    await generateComQr(tin);

    return { status: true, data: { business } };
  } catch (error) {
    logger.error("Verify business error:", error);
    return { status: false, error: "Business registration failed" };
  }
}

// ============================================
// STAFF SIGNUP (First owner)
// ============================================

export async function signupStaff(
  BID: string,
  email: string,
  name: string,
  pwd: string,
  did: string,
) {
  try {
    // Check if email already used
    const emailExists = await Staff.exists({ email });
    if (emailExists) {
      return { status: false, error: "Email already in use" };
    }

    // Check if business exists and doesn't have owner yet
    const business = await Business.findById(BID);
    if (!business) {
      return { status: false, error: "Business not found" };
    }
    if (business.ownerId)
      return { status: false, error: "Business already has owner" };

    // Hash password
    const hashed = await password.hash(pwd, { algorithm: "bcrypt", cost: 10 });

    // Create staff (owner)
    const staff = await Staff.create({
      BID,
      email,
      name,
      password: hashed,
      role: 1, // Owner
      status: 1, // Not verified yet
      permissions: {
        manageJobs: true,
        manageApplicants: true,
        manageTeam: true,
        manageBilling: true,
      },
    });

    // Set as business owner
    business.ownerId = staff._id;
    await business.save();

    // Send verification email
    await sendotpemail(email);

    return { status: true };
  } catch (error) {
    logger.error("Signup staff error:", error);
    return { status: false, error: "Registration failed" };
  }
}

// ============================================
// EMAIL VERIFICATION
// ============================================

export async function verifyStaffEmail(email: string, otp: string) {
  try {
    const storedOTP = await findit(email);
    if (!storedOTP) {
      return { status: false, error: "OTP expired" };
    }
    if (otp !== storedOTP) {
      return { status: false, error: "Invalid OTP" };
    }

    // Update staff status to verified
    await Staff.findOneAndUpdate({ email }, { status: 2 });
    await removeit(email);

    return { status: true };
  } catch (error) {
    logger.error("Verify email error:", error);
    return { status: false, error: "Verification failed" };
  }
}

export async function resendStaffOTP(email: string) {
  try {
    const exists = await Staff.exists({ email });
    if (!exists) {
      return { status: false, error: "Email not found" };
    }

    await removeit(email);
    await sendotpemail(email);
    return { status: true };
  } catch (error) {
    logger.error("Resend OTP error:", error);
    return { status: false, error: "Failed to resend OTP" };
  }
}

// ============================================
// STAFF SIGNIN
// ============================================

export async function signinStaff(
  email: string,
  pwd: string,
  did: string,
  ua: string,
) {
  try {
    // Find staff
    const staff = await Staff.findOne({ email });
    if (!staff) {
      return { status: false, error: "Account not found" };
    }

    // Verify password
    const match = await password.verify(pwd, staff.password);
    if (!match) {
      return { status: false, error: "Invalid password" };
    }

    // Update device info
    const deviceInfo = parseUserAgent(ua);
    const now = Date.now();

    const existingDevice = staff.devices?.find((d) => d.did === did);
    let newDevice = false;

    if (existingDevice) {
      existingDevice.lastActive = now;
      existingDevice.os = deviceInfo.os;
      existingDevice.DT = deviceInfo.type;
    } else {
      // New device - require email verification
      newDevice = true;
      if (!staff.devices) staff.set("devices", []);
      staff.devices.push({
        DT: deviceInfo.type,
        os: deviceInfo.os,
        did,
        lastActive: now,
      });
      await sendotpemail(email);
    }

    staff.lastLogin = now;
    await staff.save();

    return { status: true, data: { staff, newDevice } };
  } catch (error) {
    logger.error("Signin staff error:", error);
    return { status: false, error: "Sign in failed" };
  }
}

// ============================================
// FORGOT PASSWORD
// ============================================

export async function forgotStaffPassword(email: string) {
  try {
    const exists = await Staff.exists({ email });
    if (!exists) {
      return { status: false, error: "Email not found" };
    }

    await sendotpemail(email);
    return { status: true };
  } catch (error) {
    logger.error("Forgot password error:", error);
    return { status: false, error: "Failed to send OTP" };
  }
}

export async function resetStaffPassword(email: string, newPassword: string) {
  try {
    const staff = await Staff.findOne({ email });
    if (!staff) {
      return { status: false, error: "Account not found" };
    }

    const hashed = await password.hash(newPassword, {
      algorithm: "bcrypt",
      cost: 10,
    });
    staff.password = hashed;
    await staff.save();

    return { status: true };
  } catch (error) {
    logger.error("Reset password error:", error);
    return { status: false, error: "Password reset failed" };
  }
}

// ============================================
// STAFF INVITES
// ============================================

export async function createInvite(
  BID: string,
  email: string,
  role: number,
  permissions: any,
  invitedBy: string,
) {
  try {
    // Check if email already used
    const emailExists = await Staff.exists({ email });
    if (emailExists) {
      return { status: false, error: "Email already in use" };
    }

    // Create invite
    const token = crypto.randomUUID();
    const invite = await Invite.create({
      BID,
      email,
      role,
      permissions,
      token,
      invitedBy,
    });

    // TODO: Send invite email with link containing token

    return { status: true, data: { invite } };
  } catch (error) {
    logger.error("Create invite error:", error);
    return { status: false, error: "Failed to create invite" };
  }
}

export async function checkInvite(token: string) {
  try {
    const invite = await Invite.findOne({ token });
    if (!invite) {
      return { status: false, error: "Invite not found" };
    }

    if (invite.status === 2) {
      return { status: false, error: "Invite already used" };
    }

    if (invite.expiresAt < Date.now()) {
      invite.status = 3;
      await invite.save();
      return { status: false, error: "Invite expired" };
    }

    return { status: true, data: { email: invite.email, invite } };
  } catch (error) {
    logger.error("Check invite error:", error);
    return { status: false, error: "Failed to check invite" };
  }
}

export async function acceptInvite(token: string, name: string, pwd: string) {
  try {
    // Verify invite
    const inviteCheck = await checkInvite(token);
    if (!inviteCheck.status || !inviteCheck.data) {
      return { status: false, error: inviteCheck.error };
    }

    const invite = inviteCheck.data.invite;

    // Hash password
    const hashed = await password.hash(pwd, { algorithm: "bcrypt", cost: 10 });

    // Create staff
    await Staff.create({
      BID: invite.BID,
      email: invite.email,
      name,
      password: hashed,
      role: invite.role,
      permissions: invite.permissions,
      status: 1, // Not verified
    });

    // Mark invite as used
    invite.status = 2;
    await invite.save();

    // Send verification email
    await sendotpemail(invite.email);

    return { status: true };
  } catch (error) {
    logger.error("Accept invite error:", error);
    return { status: false, error: "Failed to accept invite" };
  }
}

export async function getInvites(BID: string): Promise<SR<{ invites: any[] }>> {
  try {
    const invites = await Invite.find({ BID, status: 1 }); // Only pending
    return { status: true, data: { invites } };
  } catch (error) {
    logger.error("Get invites error:", error);
    return { status: false, error: "Failed to fetch invites" };
  }
}

export async function cancelInvite(inviteId: string) {
  try {
    const invite = await Invite.findByIdAndDelete(inviteId);
    if (!invite) {
      return { status: false, error: "Invite not found" };
    }
    return { status: true };
  } catch (error) {
    logger.error("Cancel invite error:", error);
    return { status: false, error: "Failed to cancel invite" };
  }
}

// ============================================
// UTILITY
// ============================================

export async function checkEmail(email: string) {
  const exists = await Staff.exists({ email });
  if (exists) {
    return { status: false, error: "Email already in use" };
  }
  return { status: true };
}

export async function checkTIN(tin: string) {
  const exists = await Business.exists({ tin });
  if (exists) {
    return { status: false, error: "Business already registered" };
  }
  return { status: true };
}
