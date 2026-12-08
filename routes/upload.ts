import multer from "multer";
import path from "path";
import { mkdir, unlink } from "node:fs/promises";
import {
  Router,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import {
  badRequest,
  check,
  serverError,
  success,
  type Auth,
} from "../middlewares";
import {generatePasscode, logger} from "../utils";
import { Resume } from "../models/Client";
import { Business, Staff } from "../models/Business";

const router = Router();

const ensureDir = async (dir: string) => {
  await mkdir(dir, { recursive: true });
};

const imageFolders: Record<string, string> = {
  avatar: "avatar",
  logo: "logo",
  bg: "bg",
};

const is = multer.diskStorage({
  destination: async (req, file, cb) => {
    const type = req.params.type;

    if (!type || !imageFolders[type]) {
      return cb(new Error("Invalid image type"), "");
    }

    const dir = path.join(process.cwd(), "public", imageFolders[type]);
    await ensureDir(dir);
    cb(null, dir);
  },

  filename: (req: Auth, file, cb) => {
    const type = req.params.type;

    // 👉 LOGO: always use business id as filename
    if (type === "logo") {
      if (!req.user?.biz) {
        return cb(new Error("Business id missing"), "");
      }

      const ext = path.extname(file.originalname) || ".png";
      return cb(null, `${req.user.biz}${ext}`);
    }

    // 👉 avatar & bg keep old behavior
    const name = `${generatePasscode()}-${Date.now()}${path.extname(
      file.originalname
    )}`;
    cb(null, name);
  },
});

const iu = multer({
  storage: is,
  limits: { fileSize: 6 * 1024 * 1024 },
  fileFilter(_, file, cb) {
    file.mimetype.startsWith("image/")
      ? cb(null, true)
      : cb(new Error("Only image files allowed"));
  },
});
const pi = multer.diskStorage({
  destination: async (_, __, cb) => {
    const dir = path.join(process.cwd(), "public", "post");
    await ensureDir(dir);
    cb(null, dir);
  },

  filename: (_, file, cb) => {
    const name = `${generatePasscode()}-${Date.now()}${path.extname(
      file.originalname
    )}`;
    cb(null, name);
  },
});

const pu = multer({
  storage: pi,
  limits: { fileSize: 6 * 1024 * 1024 },
  fileFilter(_, file, cb) {
    file.mimetype.startsWith("image/")
      ? cb(null, true)
      : cb(new Error("Only image files allowed"));
  },
});

const cs = multer.diskStorage({
  destination: async (_, __, cb) => {
    const dir = path.join(process.cwd(), "public", "certs");
    await ensureDir(dir);
    cb(null, dir);
  },

  filename: (_, file, cb) => {
    const name = `${generatePasscode()}-${Date.now()}${path.extname(
      file.originalname
    )}`;
    cb(null, name);
  },
});

const cu = multer({
  storage: cs,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter(_, file, cb) {
    file.mimetype === "application/pdf"
      ? cb(null, true)
      : cb(new Error("Only PDF files allowed"));
  },
});

// POST /upload/img/:type (avatar | logo | bg)
router.post("/img/:type", check, iu.single("image"), async (req: Auth, res) => {
  if (!req.file) return badRequest(res, "No image uploaded");
  const imgtype = req.params.type;
  const url = `/${imgtype}/${req.file.filename}`;

  const id = req.user?.id;
  const biz = req.user?.biz;
  const type = req.user?.type;
  let obj;
  if (imgtype == "avatar") {
    if (type == 1)
      obj = await Resume.findOneAndUpdate(
        { CID: id },
        { avatar: url },
        { new: true }
      );
    if (type == 2)
      obj = await Staff.findByIdAndUpdate(id, { avatar: url }, { new: true });
  } else if (imgtype == "logo")
    obj = await Business.findByIdAndUpdate(biz, { logo: url }, { new: true });
  else if (imgtype == "bg") {
    if (type == 1)
      obj = await Resume.findOneAndUpdate(
        { CID: id },
        { bg: url },
        { new: true }
      );
    if (type == 2)
      obj = await Business.findByIdAndUpdate(biz, { bg: url }, { new: true });
  } else return badRequest(res, "incorrect image type");
  success(res, { data: obj });
});

// DELETE /upload/img/:filename
router.delete("/img/:type/:fn", check, async (req: Auth, res: Response) => {
  try {
    const fn = req.params.fn; // fn is gonna be like this : logo/3203234.jpg so we get logo part
    const itype = req.params.type;
    if (!fn || !itype) return badRequest(res, "Invalid image url");

    const id = req.user?.id;
    const biz = req.user?.biz;
    const type = req.user?.type;
    const url = `/${itype}/${fn}`;
    let obj;

    // 1. Check ownership and update DB FIRST
    if (itype == "avatar") {
      if (type == 1)
        obj = await Resume.findOneAndUpdate({ CID: id, avatar: url }, { avatar: "" }, { new: true });
      if (type == 2)
        obj = await Staff.findOneAndUpdate({ _id: id, avatar: url }, { avatar: "" }, { new: true });
    } else if (itype == "logo")
      obj = await Business.findOneAndUpdate({ _id: biz, logo: url }, { logo: "" }, { new: true });
    else if (itype == "bg") {
      if (type == 1)
        obj = await Resume.findOneAndUpdate({ CID: id, bg: url }, { bg: "" }, { new: true });
      if (type == 2)
        obj = await Business.findOneAndUpdate({ _id: biz, bg: url }, { bg: "" }, { new: true });
    } else return badRequest(res, "incorrect image type");

    if (!obj) return badRequest(res, "Image not found or access denied");

    // 2. Only unlink if DB update confirmed ownership
    const filePath = path.join(process.cwd(), "public", itype, fn);
    await unlink(filePath).catch(() => logger.error(`Failed to unlink ${filePath}`));

    success(res, { data: obj });
  } catch {
    serverError(res, "Failed to delete image");
  }
});
router.post("/post/", check, pu.single("image"), async (req: Auth, res) => {
  if (!req.file) return badRequest(res, "No image uploaded");
  const url = `post/${req.file.filename}`;

  success(res, { data: url });
});

router.delete("/post/:url", check, async (req: Auth, res: Response) => {
  try {
    const url = req.params.url;
    if (!url) return badRequest(res, "Invalid image url");

    const filePath = path.join(process.cwd(), "public", "post", url);
    await unlink(filePath);

    success(res);
  } catch {
    serverError(res, "Failed to delete image");
  }
});

// POST /upload/cert
router.post("/cert", check, cu.single("pdf"), (req, res) => {
  if (!req.file) return badRequest(res, "No certificate uploaded");

  const url = `/certs/${req.file.filename}`;
  success(res, { data: url });
});

// DELETE /upload/cert/:filename
router.delete("/cert/:fn", check, async (req: Request, res: Response) => {
  try {
    const fn = req.params.fn;
    if (!fn) return badRequest(res, "missing filename");
    const filePath = path.join(process.cwd(), "public", "certs", fn);
    await unlink(filePath);

    success(res, { removed: fn });
  } catch {
    serverError(res, "Failed to delete certificate");
  }
});

router.use((err: Error, _: Request, res: Response, __: NextFunction) => {
  if (err instanceof multer.MulterError) return badRequest(res, err.message);
  return serverError(res, err.message);
});

export default router;
