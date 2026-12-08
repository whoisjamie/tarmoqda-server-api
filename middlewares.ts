import type { Request, Response, NextFunction, CookieOptions } from "express";
import jwt from "jsonwebtoken";
import { logger, cookieConfig } from "./utils";
import { randomUUID } from "crypto";
import { Client } from "./models/Client";
import { Staff } from "./models/Business";
import { Admin } from "./models/Admin";
import memjs from "memjs";

const mem = memjs.Client.create(process.env.MEM);
const S = process.env.S || "chubingo"; // Access token secret
const RS = process.env.RS || "refresh_chubingo"; // Refresh token secret

// User payload in JWT
interface User {
  id: string; // MongoDB ObjectId
  type: number; // 1-client, 2-staff, 3-admin, 4-temp (for verification flows)
  did: string; // Device ID
  biz?: string; // Business ID (only for staff)
  role?: number; // Role (only for staff/admin)
}

// Extended Request with user
export interface Auth extends Request {
  user?: User;
}

// ============================================
// CORE AUTH MIDDLEWARE
// ============================================

// Main auth check - use this on all protected routes
export const check = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const did = checkDID(req);
    if (!did) {
      res.status(401).json({ error: "Device ID yo'q" });
      return;
    }

    // Check both header (mobile) and cookie (web)
    let token = req.headers.access?.toString();
    if (!token) token = req.cookies?.Access;

    if (!token) {
      res.status(401).json({ error: "Access token yo'q" });
      return;
    }

    const decoded = jwt.verify(token, S) as User;

    // Verify device matches
    if (decoded.did !== did) {
      res.status(403).json({ error: "qurilma mos kelmaslik" });
      return;
    }

    // Verify user exists based on type
    let userExists = false;
    if (decoded.type === 1) {
      userExists = !!(await Client.exists({ _id: decoded.id }));
    } else if (decoded.type === 2) {
      userExists = !!(await Staff.exists({ _id: decoded.id }));
    } else if (decoded.type === 3) {
      userExists = !!(await Admin.exists({ _id: decoded.id }));
    }

    if (!userExists) {
      res.status(404).json({ error: "Foydalanuvchi topilmadi" });
      return;
    }

    // Attach user to request
    (req as Auth).user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: "Token muddati tugadi" });
    } else if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: "Noto'gri token" });
    } else {
      logger.error("Auth middleware error:", error);
      res.status(500).json({ error: "Havfsizlik tekshirishda hatolik" });
    }
  }
};

// Role-based access for staff/admin
export const requireRole = (minRole: number) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as Auth).user;
    if (!user || !user.role || user.role > minRole) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    next();
  };
};

// Type-specific checks
export const requireClient = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const user = (req as Auth).user;
  if (!user || user.type !== 1) {
    return res.status(403).json({ error: "Client ruhsat yo'q" });
  }
  next();
};

export const requireStaff = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const user = (req as Auth).user;
  if (!user || user.type !== 2) {
    return res.status(403).json({ error: "Staff ruhsat yo'q" });
  }
  next();
};

export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const user = (req as Auth).user;
  if (!user || user.type !== 3) {
    return res.status(403).json({ error: "Admin ruhsat yo'q" });
  }
  next();
};

// ============================================
// TOKEN MANAGEMENT
// ============================================

// Refresh tokens - handles both web and mobile
export const refreshToken = async (req: Request, res: Response) => {
  try {
    const did = checkDID(req);
    if (!did) {
      res.status(401).json({ error: "Device ID yo'q" });
      return;
    }

    // Check both header (mobile) and cookie (web)
    let token = req.headers.refresh?.toString();
    if (!token) token = req.cookies?.Refresh;

    if (!token) {
      res.status(401).json({ error: "Refresh token yo'q" });
      return;
    }

    const decoded = jwt.verify(token, RS) as User;

    // Verify device
    if (decoded.did !== did) {
      res.status(403).json({ error: "Qurilma mos kelmaslik" });
      return;
    }

    // Fetch user based on type
    let user: any;
    if (decoded.type === 1) {
      user = await Client.findById(decoded.id);
    } else if (decoded.type === 2) {
      user = await Staff.findById(decoded.id);
    } else if (decoded.type === 3) {
      user = await Admin.findById(decoded.id);
    }

    if (!user) {
      res.status(404).json({ error: "Foydalanuvchi topilmadi" });
      return;
    }

    // Generate new tokens
    const newAccess = jwt.sign(
      {
        id: user._id.toString(),
        type: decoded.type,
        did,
        biz: user.BID?.toString(), // Only exists for staff
        role: user.role, // Only exists for staff/admin
      } as User,
      S,
      { expiresIn: "8h" },
    );

    const newRefresh = jwt.sign(
      {
        id: user._id.toString(),
        type: decoded.type,
        did,
        biz: user.BID?.toString(),
        role: user.role,
      } as User,
      RS,
      { expiresIn: "14d" },
    );

    // Mobile: return JSON, Web: set cookies
    if (checkMobile(req)) {
      return res.json({ access: newAccess, refresh: newRefresh });
    } else {
      res.cookie("Access", newAccess, cookieConfig.access as CookieOptions);
      res.cookie("Refresh", newRefresh, cookieConfig.refresh as CookieOptions);
      return res.json({ ok: true });
    }
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: "Refresh token muddati tugadi" });
    } else if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: "Noto'g'ri refresh token" });
    } else {
      logger.error("Refresh token error:", error);
      res.status(500).json({ error: " token yangilashda hatolik" });
    }
  }
};

// ============================================
// TEMPORARY TOKEN (for OTP verification flow)
// ============================================

export const tempCheck = (req: Request) => {
  const sourcedid = checkDID(req);
  let token = req.headers.temporary?.toString();
  if (!token) token = req.cookies?.Temporary;

  if (!token) return { status: false, error: "Temp token missing" };

  try {
    const { id, did, type } = jwt.verify(token, S) as User;
    if (sourcedid !== did)
      return { status: false, error: "Qurilma mos kelmaslik" };
    return { status: true, id, did, type }; // id = phone/email being verified
  } catch {
    return { status: false, error: "Noto'g'ri vaqtinchalik token" };
  }
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

// Get device ID from request
export const checkDID = (req: Request): string | undefined => {
  let did = req.headers.deviceid?.toString();
  if (!did) did = req.cookies?.DID;
  return did;
};
// Check if request is from mobile app
export const checkMobile = (req: Request): boolean => {
  return !!req.headers.mobile;
};

// Set cookies for web users
export const setCookie = (
  res: Response,
  id: string,
  did: string,
  type: number,
  biz?: string,
  role?: number,
) => {
  if (type === 4) {
    // Temporary token for verification
    res.cookie(
      "Temporary",
      jwt.sign({ id, did, type }, S, { expiresIn: "1h" }),
      cookieConfig.access as CookieOptions,
    );
  } else {
    // Full access tokens
    res.cookie(
      "Access",
      jwt.sign({ id, type, biz, role, did }, S, { expiresIn: "8h" }),
      cookieConfig.access as CookieOptions,
    );
    res.cookie(
      "Refresh",
      jwt.sign({ id, type, biz, role, did }, RS, { expiresIn: "14d" }),
      cookieConfig.refresh as CookieOptions,
    );
  }
};

// Get mobile tokens (returns JWT strings instead of setting cookies)
export const setMobileToken = (id: string, did: string, type: number) => {
  return {
    access: jwt.sign({ id, type, did }, S, { expiresIn: "8h" }),
    refresh: jwt.sign({ id, type, did }, RS, { expiresIn: "14d" }),
  };
};

// Remove cookies
export const removeCookie = (res: Response, full: boolean = true) => {
  if (full) {
    res.clearCookie("Access", cookieConfig.access as CookieOptions);
    res.clearCookie("Refresh", cookieConfig.refresh as CookieOptions);
    res.clearCookie("Temporary", cookieConfig.access as CookieOptions);
  }
  res.clearCookie("Temporary", cookieConfig.access as CookieOptions);
};

// Set device ID cookie
export const setDIDCookie = (res: Response): string => {
  const did = randomUUID();
  res.cookie("DID", did, cookieConfig.device as CookieOptions);
  return did;
};

// ============================================
// RESPONSE HELPERS
// ============================================

export const serverError = (res: Response, context = "", error?: any) => {
  if (error) logger.error(`${context}:`, error);
  res.status(500).json({ error: "Internal server error" });
};

export const success = (res: Response, data: any = {}, code: number = 200) => {
  res.status(code).json(data);
};

export const badRequest = (res: Response, msg: string = "Bad request") => {
  res.status(400).json({ error: msg });
};

export function putlimit({
  time = 60,
  max = 20,
}: {
  time?: number;
  max?: number;
}) {
  return async function (req: Request, res: Response, next: NextFunction) {
    const ip = req.ip;
    const key = `ratelimit:${ip}`;

    try {
      const raw = await mem.get(key);
      let count = 0;

      if (raw.value) count = parseInt(raw.value.toString()) || 0;

      if (count >= max) {
        res.setHeader("Retry-After", time.toString());
        return res.status(429).json({ message: "Too many requests" });
      }

      count += 1;

      // Always reset TTL for simplicity and correctness
      await mem.set(key, count.toString(), { expires: time });

      next();
    } catch (err) {
      logger.error("Rate limiter error:", err);
      next(); // fail open
    }
  };
}
