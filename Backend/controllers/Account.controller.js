import { createHmac, randomInt, timingSafeEqual } from "crypto";
import mongoose from "mongoose";
import User from "../models/User.model.js";
import Profile from "../models/Profile.model.js";
import Interview from "../models/Interview.model.js";
import Blog from "../models/Blog.model.js";
import Payment from "../models/Payment.model.js";
import OTP from "../models/Otp.model.js";
import AccountDeletionChallenge from "../models/AccountDeletionChallenge.model.js";
import { mailSender } from "../config/email.js";
import { deleteAccountMediaFromCloudinary } from "../config/cloudinary.js";

const CHALLENGE_LIFETIME_MS = 10 * 60 * 1000;
const CHALLENGE_COOLDOWN_MS = 60 * 1000;
const MAX_CHALLENGE_ATTEMPTS = 5;
const OWNER_REFERENCE_FIELDS = new Set([
  "userId",
  "user",
  "author",
  "creator",
  "submittedBy",
  "createdBy",
  "owner",
  "user1",
  "user2",
]);

const hashChallenge = (userId, code) =>
  createHmac("sha256", process.env.JWT_SECRET)
    .update(`${userId}:${code}`)
    .digest("hex");

const safeEqualHex = (expected, received) => {
  if (
    typeof received !== "string" ||
    !/^[a-f\d]{64}$/i.test(received) ||
    expected.length !== received.length
  ) {
    return false;
  }
  return timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(received, "hex"),
  );
};

const paymentRetentionDays = () => {
  const days = Number(process.env.PAYMENT_RECORD_RETENTION_DAYS);
  if (!Number.isInteger(days) || days < 1 || days > 36500) {
    throw new Error(
      "PAYMENT_RECORD_RETENTION_DAYS must be configured as a positive integer.",
    );
  }
  return days;
};

function isUserReference(schemaType) {
  return (
    schemaType?.options?.ref === "User" ||
    schemaType?.caster?.options?.ref === "User"
  );
}

function collectMediaUrls(value, key = "") {
  if (typeof value === "string") {
    return /(url|image|picture|recording|media|resume)/i.test(key) &&
      /^https?:\/\//i.test(value)
      ? [value]
      : [];
  }

  if (Array.isArray(value)) {
    return value.flatMap((item) => collectMediaUrls(item, key));
  }

  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([childKey, childValue]) =>
      collectMediaUrls(childValue, childKey),
    );
  }

  return [];
}

async function removeUserMedia(user) {
  const [profiles, interviews, blogs] = await Promise.all([
    Profile.find({ user: user._id })
      .select("resumeUrl certificates.url")
      .lean(),
    Interview.find({ userId: user._id })
      .select("videoRecording.url")
      .lean(),
    Blog.find({ author: user._id }).select("coverImage").lean(),
  ]);
  const mediaUrls = new Set([
    ...collectMediaUrls(user.toObject()),
    ...collectMediaUrls(profiles),
    ...collectMediaUrls(interviews),
    ...collectMediaUrls(blogs),
  ]);

  for (const mediaUrl of mediaUrls) {
    await deleteAccountMediaFromCloudinary(mediaUrl);
  }
}

async function scrubNestedUserReferences(model, path, userId, session) {
  if (path === "sessions.attendees") {
    await model.updateMany(
      { "sessions.attendees": userId },
      [
        {
          $set: {
            sessions: {
              $map: {
                input: { $ifNull: ["$sessions", []] },
                as: "session",
                in: {
                  $mergeObjects: [
                    "$$session",
                    {
                      attendees: {
                        $filter: {
                          input: { $ifNull: ["$$session.attendees", []] },
                          as: "attendee",
                          cond: {
                            $ne: [
                              "$$attendee",
                              new mongoose.Types.ObjectId(userId),
                            ],
                          },
                        },
                      },
                    },
                  ],
                },
              },
            },
          },
        },
      ],
      { session },
    );
    return;
  }

  const [arrayPath, ...remainingPath] = path.split(".");
  const nestedPath = remainingPath.join(".");
  await model.updateMany(
    { [path]: userId },
    { $pull: { [arrayPath]: { [nestedPath]: userId } } },
    { session },
  );
}

async function deleteOwnedData(userId, session) {
  const models = Object.values(mongoose.models).filter(
    (model) =>
      ![
        "User",
        "Payment",
        "AccountDeletionChallenge",
        "Profile",
      ].includes(model.modelName),
  );

  for (const model of models) {
    const userReferencePaths = Object.entries(model.schema.paths)
      .filter(([, schemaType]) => isUserReference(schemaType))
      .map(([path]) => path);
    const ownedPaths = userReferencePaths.filter(
      (path) =>
        !path.includes(".") && OWNER_REFERENCE_FIELDS.has(path),
    );

    if (ownedPaths.length) {
      await model.deleteMany(
        { $or: ownedPaths.map((path) => ({ [path]: userId })) },
        { session },
      );
    }

    for (const path of userReferencePaths) {
      if (ownedPaths.includes(path)) continue;

      const schemaType = model.schema.path(path);
      if (path.includes(".")) {
        await scrubNestedUserReferences(model, path, userId, session);
      } else if (schemaType.instance === "Array") {
        await model.updateMany(
          { [path]: userId },
          { $pull: { [path]: userId } },
          { session },
        );
      } else {
        await model.updateMany(
          { [path]: userId },
          { $unset: { [path]: 1 } },
          { session },
        );
      }
    }
  }
}

export const requestAccountDeletionCode = async (req, res) => {
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(503).json({
        success: false,
        message: "Account security is not configured. Please contact support.",
      });
    }

    const user = await User.findById(req.user.id).select("email name");
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Account not found. Please sign in again.",
      });
    }

    const currentChallenge = await AccountDeletionChallenge.findOne({
      userId: user._id,
    });
    if (
      currentChallenge &&
      Date.now() - currentChallenge.issuedAt.getTime() < CHALLENGE_COOLDOWN_MS
    ) {
      return res.status(429).json({
        success: false,
        message: "Wait before requesting another deletion code.",
      });
    }

    const code = randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + CHALLENGE_LIFETIME_MS);
    const safeName = user.name.replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);
    await mailSender(
      user.email,
      "Confirm your Intervyo account deletion",
      `<p>Hello ${safeName},</p><p>Use this one-time code to confirm your account deletion: <strong>${code}</strong></p><p>This code expires in 10 minutes. If you did not request account deletion, you can ignore this message.</p>`,
      `Your Intervyo account deletion code is ${code}. It expires in 10 minutes.`,
    );

    await AccountDeletionChallenge.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          codeHash: hashChallenge(user._id.toString(), code),
          attempts: 0,
          issuedAt: new Date(),
          expiresAt,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    return res.json({
      success: true,
      message: "A confirmation code was sent to your account email.",
    });
  } catch (error) {
    console.error("Request account deletion code failed:", error);
    return res.status(500).json({
      success: false,
      message: "Could not send a deletion code. Please try again later.",
    });
  }
};

export const deleteAccount = async (req, res) => {
  const userId = req.user.id;
  const { code, confirmation } = req.body || {};
  if (
    confirmation !== "DELETE" ||
    typeof code !== "string" ||
    !/^\d{6}$/.test(code)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Enter the email code and type "DELETE" to confirm.',
    });
  }

  try {
    const challenge = await AccountDeletionChallenge.findOne({ userId });
    if (
      !challenge ||
      challenge.expiresAt <= new Date() ||
      challenge.attempts >= MAX_CHALLENGE_ATTEMPTS
    ) {
      return res.status(400).json({
        success: false,
        message: "The deletion code is invalid or expired. Request a new code.",
      });
    }

    if (!safeEqualHex(challenge.codeHash, hashChallenge(userId, code))) {
      challenge.attempts += 1;
      await challenge.save();
      return res.status(400).json({
        success: false,
        message: "The deletion code is incorrect.",
      });
    }

    const user = await User.findById(userId).select(
      "-password -resetPasswordToken -resetPasswordExpire",
    );
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Account not found. Please sign in again.",
      });
    }

    const paidPayments = await Payment.countDocuments({
      userId,
      status: "paid",
    });
    const paymentInProgress = await Payment.exists({
      userId,
      status: "processing",
    });
    if (paymentInProgress) {
      return res.status(409).json({
        success: false,
        message:
          "A payment is still being confirmed. Please wait for confirmation or contact support before deleting your account.",
      });
    }
    let retentionDays = null;
    if (paidPayments > 0) {
      try {
        retentionDays = paymentRetentionDays();
      } catch (error) {
        console.error("Payment retention configuration error:", error);
        return res.status(503).json({
          success: false,
          message:
            "Account deletion is temporarily unavailable until payment-record retention is configured.",
        });
      }
    }

    await removeUserMedia(user);

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        if (paidPayments > 0) {
          const retentionExpiresAt = new Date(
            Date.now() + retentionDays * 24 * 60 * 60 * 1000,
          );
          await Payment.updateMany(
            { userId, status: "paid" },
            {
              $set: {
                userId: null,
                anonymizedAt: new Date(),
                retentionExpiresAt,
              },
            },
            { session },
          );
        }

        await Payment.deleteMany(
          { userId, status: { $ne: "paid" } },
          { session },
        );
        await deleteOwnedData(user._id, session);
        await Profile.deleteMany({ user: user._id }, { session });
        await AccountDeletionChallenge.deleteOne({ userId }, { session });
        await OTP.deleteMany({ email: user.email }, { session });
        await User.deleteOne({ _id: user._id }, { session });
      });
    } finally {
      await session.endSession();
    }

    req.app.get("io")?.in(`account:${userId}`).disconnectSockets(true);
    return res.json({
      success: true,
      message: "Your account and associated personal data have been deleted.",
    });
  } catch (error) {
    console.error("Account deletion failed:", error);
    return res.status(500).json({
      success: false,
      message:
        "Account deletion could not be completed. Please contact support before trying again.",
    });
  }
};
