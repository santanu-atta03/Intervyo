import jwt from "jsonwebtoken";
import User from "../models/User.model.js";
import { calculateAge, getMinimumUserAge } from "../utils/ageVerification.js";

async function loadAuthenticatedUser(req, res, next) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
    });
    return null;
  }

  let decoded;
  try {
    decoded = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET);
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
    return null;
  }

  try {
    const user = await User.findById(decoded.id).select(
      "-password -resetPasswordToken -resetPasswordExpire +dateOfBirth",
    );
    if (!user) {
      res.status(401).json({
        success: false,
        message: "Account not found",
      });
      return null;
    }

    return user;
  } catch (error) {
    next(error);
    return null;
  }
}

function requireAgeConfirmation(user, res) {
  const minimumAge = getMinimumUserAge();

  if (!user.ageConfirmedAt && !user.ageVerifiedAt) {
    res.status(403).json({
      success: false,
      code: "AGE_CONFIRMATION_REQUIRED",
      message: "Please confirm your age before continuing.",
    });
    return false;
  }

  const age = user.dateOfBirth ? calculateAge(user.dateOfBirth) : null;
  if (user.dateOfBirth && (age === null || age < minimumAge)) {
    res.status(403).json({
      success: false,
      code: "MINIMUM_AGE_NOT_MET",
      message: `You must be at least ${minimumAge} years old to use Intervyo.`,
    });
    return false;
  }

  return true;
}

export const authenticateIdentity = async (req, res, next) => {
  const user = await loadAuthenticatedUser(req, res, next);
  if (!user) return;

  req.authenticatedUser = user;
  req.user = { id: user._id.toString(), email: user.email };
  next();
};

export const authenticate = async (req, res, next) => {
  const user = await loadAuthenticatedUser(req, res, next);
  if (!user) return;

  try {
    if (!requireAgeConfirmation(user, res)) return;
  } catch (error) {
    next(error);
    return;
  }

  req.user = { id: user._id.toString(), email: user.email };
  next();
};

export const protect = async (req, res, next) => {
  const user = await loadAuthenticatedUser(req, res, next);
  if (!user) return;

  try {
    if (!requireAgeConfirmation(user, res)) return;
  } catch (error) {
    next(error);
    return;
  }

  const safeUser = user.toObject();
  delete safeUser.dateOfBirth;
  safeUser.id = user._id.toString();
  req.user = safeUser;
  next();
};
