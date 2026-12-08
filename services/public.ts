import { Report } from "../models/Admin";
import { Inquiry } from "../models/Messaging";
import { logger } from "../utils";

export async function handleMessage(name: string, email: string, text: string) {
  try {
    if (!name || !email || !text)
      return { status: false, error: "missing a field" };
    const now = Date.now();
    await Inquiry.create({ name, email, text, createdAt: now });
    return { status: true };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "error happened while saving message" };
  }
}
export async function handleReport(
  jobid: string,
  reason: string,
  type: number,
) {
  try {
    if (!jobid || !reason || !type)
      return { status: false, error: "missing a field" };
    await Report.create({
      TID: jobid,
      TT: type,
      reason,
      status: 1,
    });
    return { status: true };
  } catch (error) {
    logger.error(error);
    return { status: false, error: "error happened while saving message" };
  }
}
