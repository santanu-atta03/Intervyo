import mongoose from "mongoose";

const accountDeletionChallengeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true,
  },
  codeHash: {
    type: String,
    required: true,
  },
  attempts: {
    type: Number,
    default: 0,
  },
  issuedAt: {
    type: Date,
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
    expires: 0,
  },
});

export default mongoose.models.AccountDeletionChallenge ||
  mongoose.model("AccountDeletionChallenge", accountDeletionChallengeSchema);
