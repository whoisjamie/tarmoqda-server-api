import memjs from "memjs";
import winston from "winston";
import config from "./config";
import QRCode from "qrcode";
import sharp from "sharp";
import path from "path";
import fs from "fs/promises";
import { Resend } from "resend";
const code = process.env.eskiz || "";
const email = process.env.email || "";
const re = process.env.resend || "";
const AUTH = "https://notify.eskiz.uz/api/auth/login";
const SEND = "https://notify.eskiz.uz/api/message/sms/send";
const STATUS = "https://notify.eskiz.uz/api/user/totals";
const gov = "https://api.birdarcha.uz/v1/application/documents/search";
export const base = "https://biz.tarmoqda.uz/v1/staff/signup/";

const memcached = memjs.Client.create(process.env.MEM);
const resend = new Resend(re);

export function addit(
  id: string,
  payload: string,
  time = 14400,
): Promise<void> {
  return new Promise((resolve, reject) => {
    memcached.set(id, payload, { expires: time }, (err: any) => {
      if (err) {
        logger.error("Failed to store payload", err);
        reject(err);
      } else resolve();
    });
  });
}
export function findit(id: string): Promise<string> {
  return new Promise((resolve, reject) => {
    memcached.get(id, (err, data) => {
      if (err) {
        logger.error("Failed to retrieve payload", err);
        reject(err);
      } else resolve(data ? data.toString() : ""); // ✅ convert Buffer to string
    });
  });
}
export function removeit(id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    memcached.delete(id, (err) => {
      if (err) {
        logger.error("Failed to delete payload", err);
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

export async function sendotpemail(email: string) {
  const otp = generatePasscode();
  addit(email, otp, 300);
  resend.emails.send({
    from: "no-reply@mail.tarmoqda.uz",
    to: email,
    subject: "Hello World",
    html: `this is ur otp password: ${otp}`,
  });
  console.log(email, otp);
}

export function parseUserAgent(ua: string) {
  if (!ua) return { type: "Unknown", os: "Unknown" };

  const osMatch =
    ua.match(/Windows|Mac OS|Linux|Android|iOS|iPhone|iPad/i)?.[0] || "Unknown";
  const browserMatch =
    ua.match(/Chrome|Safari|Firefox|Edge|Opera|Bun/i)?.[0] || "Unknown";

  return { os: osMatch, type: browserMatch };
}
export async function checkCompany(
  number: string,
  identifier: string,
): Promise<any> {
  try {
    const payload = { number, identifier };

    const res = await fetch(gov, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    let data: any = null; // Try parsing response safely
    try {
      data = await res.json();
      console.log(data);
    } catch {
      // in case server sends empty / invalid JSON
      return { message: "invalid" };
    }
    // Non-OK response or invalid structure
    if (!res.ok || !data || Object.keys(data).length === 0) {
      return { message: "invalid" };
    }
    // If server responds with recognizable “no data” pattern
    if (data.error || data.status === "error" || data.message === "not found") {
      return { message: "invalid" };
    }
    // everything looks good
    return data;
  } catch (err) {
    return { message: "invalid" };
  }
}
// Convert "DD.MM.YYYY" → Unix timestamp (milliseconds)
export function properstamp(str: string): number {
  if (!str) return 0;

  const [day, month, year] = str.split(".").map(Number);

  // JS months are 0-based → month - 1
  const date = new Date(year || 0, month || 0 - 1, day);

  return date.getTime(); // milliseconds (correct for JS Date)
}

export const generateUniqueKey = (input: string): string => {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36).slice(0, 8); // Convert to base36 and take 8 chars
};

export const generatePasscode = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};
// Create a Winston logger instance
export const logger = winston.createLogger({
  level: config.logLevel,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message }) => {
      return `[${timestamp}] ${level.toUpperCase()}: ${message}`;
    }),
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: "logs/error.log", level: "error" }),
    new winston.transports.File({ filename: "logs/combined.log" }),
  ],
});

export async function generateComQr(tin: string): Promise<boolean> {
  const outputDir = path.join(process.cwd(), "public", "qr");
  const outputFile = `${tin}.png`;
  const outputPath = path.join(outputDir, outputFile);

  // Make sure directory exists
  await fs.mkdir(outputDir, { recursive: true });
  const url = "https://tarmoqda.uz/biz/" + tin;
  // Create QR code buffer
  const qrBuffer = await QRCode.toBuffer(url, {
    errorCorrectionLevel: "H", // VERY IMPORTANT when using a logo
    type: "png",
    width: 600,
    margin: 2,
    color: {
      dark: "#000000",
      light: "#ffffff",
    },
  });

  // Load logo
  const logoPath = path.join(process.cwd(), "public", "logo.png");

  // Size of logo
  const logoSize = 130;
  const cornerRadius = 24; // adjust this if you want more/less round

  // Create rounded rectangle mask
  const roundedMask = Buffer.from(
    `<svg width="${logoSize}" height="${logoSize}">
     <rect 
       x="0" 
       y="0" 
       width="${logoSize}" 
       height="${logoSize}" 
       rx="${cornerRadius}" 
       ry="${cornerRadius}"
       fill="white"/>
   </svg>`,
  );

  // Load logo, resize it, and apply rounded mask
  const logoBuffer = await sharp(logoPath)
    .resize(logoSize, logoSize, { fit: "contain" })
    .composite([
      {
        input: roundedMask,
        blend: "dest-in", // this is the magic
      },
    ])
    .png()
    .toBuffer();

  // Combine QR + logo
  await sharp(qrBuffer)
    .composite([
      {
        input: logoBuffer,
        gravity: "center",
      },
    ])
    .png()
    .toFile(outputPath);

  return true;
}

export async function generateClientQr(id: string): Promise<boolean> {
  const outputDir = path.join(process.cwd(), "public", "qr");
  const outputFile = `${id}.png`;
  const outputPath = path.join(outputDir, outputFile);

  // Make sure directory exists
  await fs.mkdir(outputDir, { recursive: true });
  const url = "https://tarmoqda.uz/in/" + id;
  // Create QR code buffer
  const qrBuffer = await QRCode.toBuffer(url, {
    errorCorrectionLevel: "H", // VERY IMPORTANT when using a logo
    type: "png",
    width: 600,
    margin: 2,
    color: {
      dark: "#000000",
      light: "#ffffff",
    },
  });

  // Load logo
  const logoPath = path.join(process.cwd(), "public", "logo.png");

  // Size of logo
  const logoSize = 130;
  const cornerRadius = 24; // adjust this if you want more/less round

  // Create rounded rectangle mask
  const roundedMask = Buffer.from(
    `<svg width="${logoSize}" height="${logoSize}">
     <rect 
       x="0" 
       y="0" 
       width="${logoSize}" 
       height="${logoSize}" 
       rx="${cornerRadius}" 
       ry="${cornerRadius}"
       fill="white"/>
   </svg>`,
  );

  // Load logo, resize it, and apply rounded mask
  const logoBuffer = await sharp(logoPath)
    .resize(logoSize, logoSize, { fit: "contain" })
    .composite([
      {
        input: roundedMask,
        blend: "dest-in", // this is the magic
      },
    ])
    .png()
    .toBuffer();

  // Combine QR + logo
  await sharp(qrBuffer)
    .composite([
      {
        input: logoBuffer,
        gravity: "center",
      },
    ])
    .png()
    .toFile(outputPath);

  return true;
}

async function getToken(email: string, password: string): Promise<string> {
  try {
    const response = await fetch(AUTH, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok)
      throw new Error(`Failed to get token: ${response.statusText}`);

    const data: any = await response.json();

    // The token usually appears as data.data.token
    const token = data?.data.token;
    if (!token) throw new Error("No token found in response");

    return token;
  } catch (error) {
    logger.error("❌ Error fetching token:", error);
    throw error;
  }
}

export async function getTotals(token: string, year: number, month: number) {
  const formdata = new URLSearchParams();
  formdata.append("year", year.toString());
  formdata.append("month", month.toString());

  const response = await fetch(STATUS, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formdata,
  });

  const data = await response.json();
  logger.info("📊 SMS Totals:", data);
  return data;
}

export async function send(phone: string) {
  const otp = generatePasscode();
  addit(phone, otp);
  // then send on sms
  console.log(`${phone} : ${otp}`);
  let token = await findit("sms");
  if (!token) {
    token = await getToken(email, code);
    await addit("sms", token, 604800);
  }
  const message = `Tarmoqda.uz sayti ga ro‘yxatdan o‘tish uchun tasdiqlash kodi: ${otp}`;

  try {
    const formdata = new FormData();
    formdata.append("mobile_phone", phone);
    formdata.append("message", message);
    formdata.append("from", "4546");

    const response = await fetch(SEND, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formdata,
    });

    const result = await response.text();
    return result;
  } catch (error) {
    logger.error("❌ Error sending SMS:", error);
    throw error;
  }
}

export const mockSms = (n: string) => {
  const otp = generatePasscode();
  addit(n, otp);
  // then send on sms
  console.log(`${n} : ${otp}`);
};

export const cookieConfig = {
  access: {
    httpOnly: true,
    secure: true,
    sameSite: "none", // better for security (no CSRF)
    maxAge: 8 * 60 * 60 * 1000, // 4h
  },
  refresh: {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 14 * 24 * 60 * 60 * 1000, // 7d
  },
  device: {
    httpOnly: false,
    secure: true,
    sameSite: "none",
    maxAge: 365 * 24 * 60 * 60 * 1000,
  },
};
