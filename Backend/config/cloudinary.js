import { v2 as cloudinary } from "cloudinary";
import CloudinaryStorage from "multer-storage-cloudinary";

import multer from "multer";

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Configure Multer Storage for Cloudinary
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "intervyo/profiles",
    allowed_formats: ["jpg", "jpeg", "png", "gif", "webp"],
    transformation: [
      { width: 500, height: 500, crop: "fill", gravity: "face" },
    ],
  },
});

// Create multer upload middleware
export const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed!"), false);
    }
  },
});

export const uploadToCloudinary = async (file, folder) => {
  try {
    const result = await cloudinary.uploader.upload(file.tempFilePath, {
      folder: folder,
      resource_type: "auto",
    });
    return result;
  } catch (error) {
    console.error("Cloudinary upload error:", error);
    throw new Error("File upload failed");
  }
};

// Helper function to delete image from Cloudinary
export const deleteFromCloudinary = async (imageUrl) => {
  try {
    // Extract public_id from URL
    const publicId = imageUrl.split("/").slice(-2).join("/").split(".")[0];
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error("Error deleting from Cloudinary:", error);
  }
};

export const deleteAccountMediaFromCloudinary = async (mediaUrl) => {
  if (typeof mediaUrl !== "string" || !mediaUrl.startsWith("https://")) {
    return;
  }

  const parsedUrl = new URL(mediaUrl);
  if (parsedUrl.hostname !== "res.cloudinary.com") return;

  const cloudName = cloudinary.config().cloud_name;
  if (!cloudName) {
    throw new Error("Cloudinary is not configured for account media deletion.");
  }

  const pathParts = parsedUrl.pathname.split("/").filter(Boolean);
  if (pathParts[0] !== cloudName) return;

  const resourceTypeIndex = pathParts.findIndex((part) =>
    ["image", "video", "raw"].includes(part),
  );
  if (resourceTypeIndex < 0 || pathParts[resourceTypeIndex + 1] !== "upload") {
    return;
  }

  let publicIdParts = pathParts.slice(resourceTypeIndex + 2);
  if (publicIdParts[0]?.startsWith("v") && /^v\d+$/.test(publicIdParts[0])) {
    publicIdParts = publicIdParts.slice(1);
  }

  const lastPart = publicIdParts.at(-1);
  if (!lastPart) return;
  if (pathParts[resourceTypeIndex] !== "raw") {
    publicIdParts[publicIdParts.length - 1] = lastPart.replace(/\.[^.]+$/, "");
  }

  const publicId = decodeURIComponent(publicIdParts.join("/"));
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: pathParts[resourceTypeIndex],
  });

  if (!["ok", "not found"].includes(result.result)) {
    throw new Error("Cloudinary did not confirm media deletion.");
  }
};

export default cloudinary;
