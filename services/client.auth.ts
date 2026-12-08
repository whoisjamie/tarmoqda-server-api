import { password } from "bun";
import { Client, Resume } from "../models/Client";
import {
  findit,
  logger,
  parseUserAgent,
  removeit,
  send,
  generateClientQr,
} from "../utils";
import type { SR } from "../types";

// ============================================
// CLIENT SIGNUP (Phone + OTP)
// ============================================

// Step 1: Send OTP to phone
export async function sendClientOTP(phone: string): Promise<SR<void>> {
  try {
    // Check if phone already registered
    const existing = await Client.exists({ phone });
    if (existing) {
      return {
        status: false,
        error: "Telefon raqam allaqachon ro'yhatdan o'tkazilgan",
      };
    }
    // Send OTP via SMS
    await send(phone);
    return { status: true };
  } catch (error) {
    logger.error("Send OTP error:", error);
    return { status: false, error: "OTP jo'natishda hatolik" };
  }
}

// Step 2: Verify OTP and create account
export async function verifyClientOTP(phone: string, otp: string) {
  try {
    // Verify OTP
    const storedOTP = await findit(phone);
    if (!storedOTP) {
      return { status: false, error: "OTP muddati o'tgan" };
    }
    if (otp !== storedOTP) {
      return { status: false, error: "OTP kodi noto'g'ri" };
    }
    // Clean up OTP
    await removeit(phone);

    return { status: true };
  } catch (error) {
    logger.error("Verify OTP error:", error);
    return { status: false, error: "Tekshirishda hatolik" };
  }
}
// Step 3: create account
export async function createClient(
  phone: string,
  username: string,
  pwd: string,
  did: string,
  ua: string,
  first?: string,
  last?: string,
) {
  try {
    // Hash password
    const hashed = await password.hash(pwd, { algorithm: "bcrypt", cost: 10 });

    // Parse device info
    const deviceInfo = parseUserAgent(ua);
    const now = Date.now();

    // Create client
    const client = await Client.create({
      phone,
      username,
      password: hashed,
      status: 2, // Verified (since they passed OTP)
      devices: [
        {
          DT: deviceInfo.type,
          os: deviceInfo.os,
          did,
          lastActive: now,
        },
      ],
      lastLogin: now,
      createdAt: now,
    });

    // Create empty resume
    await Resume.create({
      CID: client._id,
      firstname: first,
      lastname: last,
      profileCompletion: 10,
    });

    // Generate QR code
    await generateClientQr(client._id.toString());

    // Clean up OTP
    await removeit(phone);

    return { status: true, data: { client } };
  } catch (error) {
    logger.error("Verify OTP error:", error);
    return { status: false, error: "Ro'yhatdan o'tishda hatolik" };
  }
}

// ============================================
// CLIENT SIGNIN
// ============================================

export async function signinClient(
  phone: string,
  pwd: string,
  did: string,
  ua: string,
) {
  try {
    // Find client
    const client = await Client.findOne({ phone });
    if (!client) {
      return { status: false, error: "Hisob topilmadi" };
    }

    // Verify password
    const match = await password.verify(pwd, client.password);
    if (!match) {
      return { status: false, error: "Noto'g'ri parol" };
    }

    // Update device info
    const deviceInfo = parseUserAgent(ua);
    const now = Date.now();

    const existingDevice = client.devices.find((d) => d.did === did);
    if (existingDevice) {
      existingDevice.lastActive = now;
      existingDevice.os = deviceInfo.os;
      existingDevice.DT = deviceInfo.type;
    } else {
      client.devices.push({
        DT: deviceInfo.type,
        os: deviceInfo.os,
        did,
        lastActive: now,
      });
    }

    client.lastLogin = now;
    await client.save();

    return { status: true, data: { client } };
  } catch (error) {
    logger.error("Signin error:", error);
    return { status: false, error: "Tizimga kirishda hatolik" };
  }
}

// ============================================
// FORGOT PASSWORD (Phone + OTP)
// ============================================

// Step 1: Send OTP to phone
export async function forgotClientPassword(phone: string): Promise<SR<void>> {
  try {
    const exists = await Client.exists({ phone });
    if (!exists) {
      return { status: false, error: "Hisob topilmadi" };
    }

    await send(phone);
    return { status: true };
  } catch (error) {
    logger.error("Forgot password error:", error);
    return { status: false, error: "OTP jo'natishda hatolik" };
  }
}

// Step 2: Verify OTP (returns temp token)
export async function verifyResetOTP(phone: string, otp: string) {
  try {
    const storedOTP = await findit(phone);
    if (!storedOTP) {
      return { status: false, error: "OTP kod muddati tugagan" };
    }
    if (otp !== storedOTP) {
      return { status: false, error: "Noto'gri OTP" };
    }

    await removeit(phone);
    return { status: true };
  } catch (error) {
    logger.error("Verify reset OTP error:", error);
    return { status: false, error: "Verification failed" };
  }
}

// Step 3: Reset password with temp token
export async function resetClientPassword(phone: string, newPassword: string) {
  try {
    const client = await Client.findOne({ phone });
    if (!client) {
      return { status: false, error: "Foydalanuvchi topilmadi" };
    }

    const hashed = await password.hash(newPassword, {
      algorithm: "bcrypt",
      cost: 10,
    });
    client.password = hashed;
    await client.save();

    return { status: true };
  } catch (error) {
    logger.error("Reset password error:", error);
    return { status: false, error: "Parol yangilashda hatolik" };
  }
}

// ============================================
// UTILITY
// ============================================

export async function checkUsername(username: string): Promise<SR<void>> {
  const exists = await Client.exists({ username });
  if (exists) {
    return { status: false, error: "Username band!" };
  }
  return { status: true };
}

export async function checkPhone(phone: string): Promise<SR<void>> {
  const exists = await Client.exists({ phone });
  if (exists) {
    return {
      status: false,
      error: "Telefon raqam allaqachon ro'yhatdan o'tkazilgan",
    };
  }
  return { status: true };
}
