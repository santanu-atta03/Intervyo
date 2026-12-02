import mongoose from "mongoose";

const commentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      validate: {
        validator(value) {
          if (typeof value === "string") return value.trim().length > 0;
          return (
            Array.isArray(value) &&
            value.length > 0 &&
            value.every(
              (block) =>
                block &&
                typeof block === "object" &&
                typeof block.type === "string",
            )
          );
        },
        message: "Content must be text or a non-empty array of typed blocks",
      },
    },
    excerpt: {
      type: String,
      maxlength: 300,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tags: [
      {
        type: String,
        lowercase: true,
        trim: true,
      },
    ],
    coverImage: {
      type: String,
      default: null,
    },
    coverImageAlt: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
    },
    views: {
      type: Number,
      default: 0,
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    comments: [commentSchema],
    readTime: {
      type: Number, // in minutes
      default: 5,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    publishedAt: Date,
  },
  {
    timestamps: true,
  },
);

// Create slug from title before saving
blogSchema.pre("save", function (next) {
  if (this.isModified("title")) {
    this.slug =
      this.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") +
      "-" +
      Date.now();
  }

  // Calculate read time (avg 200 words per minute)
  if (this.content) {
    const text = Array.isArray(this.content)
      ? this.content
          .flatMap((block) => [
            block.text,
            block.code,
            ...(Array.isArray(block.items) ? block.items : []),
          ])
          .filter((value) => typeof value === "string")
          .join(" ")
      : this.content;
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    this.readTime = Math.ceil(wordCount / 200);
  }

  // Auto-generate excerpt if not provided
  if (!this.excerpt && this.content) {
    const text = Array.isArray(this.content)
      ? this.content
          .flatMap((block) => [
            block.text,
            block.code,
            ...(Array.isArray(block.items) ? block.items : []),
          ])
          .filter((value) => typeof value === "string")
          .join(" ")
      : this.content;
    this.excerpt = text.substring(0, 297) + "...";
  }

  next();
});

// Indexes for better search performance
blogSchema.index({ title: "text", content: "text", tags: "text" });
blogSchema.index({ tags: 1 });
blogSchema.index({ author: 1 });
blogSchema.index({ status: 1, publishedAt: -1 });

export default mongoose.model("Blog", blogSchema);
