import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import dotenv from "dotenv";
import slugify from "slugify";
import Blog from "../models/Blog.model.js";
import User from "../models/User.model.js";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(scriptDirectory, "../.env") });

function getContentText(content) {
  if (typeof content === "string") return content.trim();
  return content
    .flatMap((block) => [
      block.text,
      ...(Array.isArray(block.items) ? block.items : []),
    ])
    .filter((value) => typeof value === "string")
    .join(" ")
    .trim();
}

function validateBlog(blog, index) {
  const label = `Blog at index ${index}`;
  if (!blog || typeof blog !== "object" || Array.isArray(blog)) {
    throw new Error(`${label} must be a JSON object.`);
  }
  if (typeof blog.title !== "string" || !blog.title.trim()) {
    throw new Error(`${label} needs a non-empty title.`);
  }
  if (
    typeof blog.excerpt !== "string" ||
    !blog.excerpt.trim() ||
    blog.excerpt.length > 300
  ) {
    throw new Error(`${label} needs an excerpt of 1-300 characters.`);
  }
  if (
    !Array.isArray(blog.content) ||
    blog.content.length === 0 ||
    blog.content.some(
      (block) =>
        !block ||
        typeof block !== "object" ||
        typeof block.type !== "string",
    )
  ) {
    throw new Error(`${label} content must be a non-empty array of typed blocks.`);
  }
  if (!getContentText(blog.content)) {
    throw new Error(`${label} content must contain readable text.`);
  }
  if (
    typeof blog.coverImage !== "string" ||
    !/^https?:\/\//i.test(blog.coverImage)
  ) {
    throw new Error(`${label} needs an HTTP(S) coverImage URL.`);
  }
  if (typeof blog.coverImageAlt !== "string" || !blog.coverImageAlt.trim()) {
    throw new Error(`${label} needs descriptive coverImageAlt text.`);
  }
  if (
    blog.status !== undefined &&
    !["draft", "published"].includes(blog.status)
  ) {
    throw new Error(`${label} status must be "draft" or "published".`);
  }
  if (
    blog.tags !== undefined &&
    (!Array.isArray(blog.tags) ||
      blog.tags.some((tag) => typeof tag !== "string" || !tag.trim()))
  ) {
    throw new Error(`${label} tags must be an array of non-empty strings.`);
  }
}

async function seedBlogs() {
  const mongoURI = process.env.MONGODB_URL || process.env.MONGODB_URI;
  if (!mongoURI) {
    throw new Error("Set MONGODB_URL or MONGODB_URI in Backend/.env before seeding.");
  }

  const authorId = process.env.BLOG_SEED_AUTHOR_ID;
  const authorEmail = process.env.BLOG_SEED_AUTHOR_EMAIL;
  if (!authorId && !authorEmail) {
    throw new Error(
      "Set BLOG_SEED_AUTHOR_ID or BLOG_SEED_AUTHOR_EMAIL to an existing user.",
    );
  }
  if (authorId && !mongoose.Types.ObjectId.isValid(authorId)) {
    throw new Error("BLOG_SEED_AUTHOR_ID must be a valid MongoDB ObjectId.");
  }

  const seedPath = path.resolve(
    process.cwd(),
    process.argv[2] || process.env.BLOGS_SEED_FILE || "data/blogs.seed.json",
  );
  const blogs = JSON.parse(await readFile(seedPath, "utf8"));
  if (!Array.isArray(blogs) || blogs.length === 0) {
    throw new Error("The blog seed file must contain a non-empty JSON array.");
  }
  blogs.forEach(validateBlog);

  const slugs = blogs.map((blog) =>
    slugify(blog.slug || blog.title, { lower: true, strict: true }),
  );
  if (slugs.some((slug) => !slug) || new Set(slugs).size !== slugs.length) {
    throw new Error("Each blog must resolve to a unique, non-empty slug.");
  }

  await mongoose.connect(mongoURI);
  try {
    const author = authorId
      ? await User.findById(authorId)
      : await User.findOne({ email: authorEmail.trim().toLowerCase() });
    if (!author) {
      throw new Error("The configured blog seed author was not found.");
    }

    for (const [index, blog] of blogs.entries()) {
      const contentText = getContentText(blog.content);
      const status = blog.status || "published";
      const publishedAt =
        status === "published"
          ? blog.publishedAt
            ? new Date(blog.publishedAt)
            : new Date()
          : null;

      if (publishedAt && Number.isNaN(publishedAt.getTime())) {
        throw new Error(`Blog at index ${index} has an invalid publishedAt date.`);
      }

      await Blog.updateOne(
        { slug: slugs[index] },
        {
          $setOnInsert: {
            slug: slugs[index],
            title: blog.title.trim(),
            content: blog.content,
            excerpt: blog.excerpt.trim(),
            author: author._id,
            tags: (blog.tags || []).map((tag) => tag.trim()),
            coverImage: blog.coverImage,
            coverImageAlt: blog.coverImageAlt.trim(),
            status,
            featured: Boolean(blog.featured),
            readTime: Math.max(1, Math.ceil(contentText.split(/\s+/).length / 200)),
            publishedAt,
          },
        },
        { upsert: true, runValidators: true, setDefaultsOnInsert: true },
      );
    }

    console.log(
      `Added or preserved ${blogs.length} blog(s) from ${seedPath}; existing slugs were not overwritten.`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

seedBlogs().catch((error) => {
  console.error("Blog seeding failed:", error.message);
  process.exitCode = 1;
});
