import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Search, Plus, TrendingUp, Clock, Eye, Heart, MessageCircle,
  Tag, User, Calendar, Edit, Trash2, Share2, Bookmark, Filter,
  ChevronRight, Sparkles, X, ArrowLeft, Send, MoreVertical, Star,
  BookOpen
} from 'lucide-react';
import { AnimatePresence, motion as Motion } from "framer-motion";
import { useScroll, useSpring } from 'framer-motion';
import { Helmet } from 'react-helmet-async';

import { useContext } from "react";
import { useSelector } from "react-redux";
import { ThemeContext } from "../../components/shared/ThemeContext";
import ThemeToggle from "../../components/ThemeToggle";
import BrandLogo from "../shared/BrandLogo";
import { IntervyoLoader } from "../Loader/Loader";
import { blogService } from "../../services/operations/blogAPI";
import { BASE_URL } from "../../services/apis";
const API_URL = BASE_URL;

const BLOG_CSS = `
.blog-root {
  --blog-ink: #111111;
  --blog-on-ink: #ffffff;
  --blog-canvas: #ffffff;
  --blog-cloud: #f5f5f5;
  --blog-hairline: #cacacb;
  --blog-hairline-soft: #e5e5e5;
  --blog-charcoal: #39393b;
  --blog-mute: #707072;
  --blog-success: #007d48;
  --blog-danger: #d30005;
  --blog-ease: cubic-bezier(.22, 1, .36, 1);

  min-height: 100vh;
  background: var(--blog-canvas);
  color: var(--blog-ink);
  font-family:
    "Helvetica Now Text",
    "Helvetica Neue",
    Inter,
    Helvetica,
    Arial,
    sans-serif;
  -webkit-font-smoothing: antialiased;
}

.blog-root[data-blog-theme="dark"] {
  --blog-ink: #ffffff;
  --blog-on-ink: #111111;
  --blog-canvas: #111111;
  --blog-cloud: #1f1f21;
  --blog-hairline: #39393b;
  --blog-hairline-soft: #2a2a2c;
  --blog-charcoal: #cacacb;
  --blog-mute: #9e9ea0;
  --blog-success: #1eaa52;
  --blog-danger: #ff5b61;
}

.blog-root *,
.blog-root *::before,
.blog-root *::after {
  box-sizing: border-box;
}

.blog-root button,
.blog-root input,
.blog-root textarea,
.blog-root select {
  font: inherit;
}

.blog-root button {
  cursor: pointer;
}

.blog-root button:disabled {
  cursor: not-allowed;
}

.blog-root :is(button, input, textarea, select, a):focus-visible {
  outline: 2px solid var(--blog-ink);
  outline-offset: 3px;
}

.blog-container {
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 48px;
}

.blog-header {
  position: sticky;
  top: 0;
  z-index: 50;
  min-height: 72px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--blog-hairline-soft);
  background: color-mix(in srgb, var(--blog-canvas) 92%, transparent);
  backdrop-filter: blur(18px);
}

.blog-header-inner {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.blog-brand {
  display: flex;
  align-items: center;
  gap: 11px;
}

.blog-brand-name {
  font-size: 15px;
  font-weight: 500;
}

.blog-brand-subtitle {
  margin-top: 2px;
  color: var(--blog-mute);
  font-size: 12px;
}

.blog-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.blog-btn {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 19px;
  border: 0;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 500;
  transition:
    transform .2s var(--blog-ease),
    background-color .25s ease,
    color .25s ease,
    opacity .25s ease;
}

.blog-btn:hover:not(:disabled) {
  transform: translateY(-2px);
}

.blog-btn-primary {
  background: var(--blog-ink);
  color: var(--blog-on-ink);
}

.blog-btn-primary:hover:not(:disabled) {
  background: var(--blog-charcoal);
}

.blog-btn-secondary {
  background: var(--blog-cloud);
  color: var(--blog-ink);
}

.blog-btn-secondary:hover:not(:disabled) {
  background: var(--blog-hairline-soft);
}

.blog-btn:disabled {
  opacity: .4;
}

.blog-main {
  padding: 56px 0 80px;
}

.blog-page-intro {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 30px;
}

.blog-kicker {
  display: inline-flex;
  align-items: center;
  min-height: 29px;
  padding: 0 12px;
  border: 1px solid var(--blog-hairline);
  border-radius: 999px;
  color: var(--blog-mute);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: .06em;
  text-transform: uppercase;
}

.blog-page-title {
  margin: 17px 0 0;
  font-size: clamp(36px, 6vw, 68px);
  font-weight: 500;
  line-height: .95;
  letter-spacing: -.06em;
  text-transform: uppercase;
}

.blog-page-description {
  max-width: 560px;
  margin: 14px 0 0;
  color: var(--blog-mute);
  font-size: 17px;
  line-height: 1.55;
}

.blog-search {
  position: relative;
  margin-bottom: 30px;
}

.blog-search svg {
  position: absolute;
  top: 50%;
  left: 16px;
  color: var(--blog-mute);
  transform: translateY(-50%);
}

.blog-search input,
.blog-editor-field,
.blog-editor-textarea {
  width: 100%;
  border: 1px solid var(--blog-hairline);
  outline: none;
  background: var(--blog-canvas);
  color: var(--blog-ink);
  transition:
    border-color .25s ease,
    box-shadow .25s ease;
}

.blog-search input {
  height: 52px;
  padding: 0 18px 0 48px;
}

.blog-search input::placeholder,
.blog-editor-field::placeholder,
.blog-editor-textarea::placeholder {
  color: var(--blog-mute);
}

.blog-search input:focus,
.blog-editor-field:focus,
.blog-editor-textarea:focus {
  border-color: var(--blog-ink);
  box-shadow: 0 0 0 3px color-mix(
    in srgb,
    var(--blog-ink) 10%,
    transparent
  );
}

.blog-featured {
  margin-bottom: 42px;
}

.blog-section-heading {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 16px;
}

.blog-section-heading h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 500;
}

.blog-section-heading p {
  margin: 4px 0 0;
  color: var(--blog-mute);
  font-size: 13px;
}

.blog-featured-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.blog-featured-card,
.blog-card {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--blog-hairline-soft);
  background: var(--blog-canvas);
  cursor: pointer;
  transition:
    transform .35s var(--blog-ease),
    border-color .25s ease,
    box-shadow .25s ease;
}

.blog-featured-card:hover,
.blog-card:hover {
  transform: translateY(-5px);
  border-color: var(--blog-hairline);
  box-shadow: 0 18px 44px rgba(17, 17, 17, .08);
}

.blog-featured-cover {
  height: 240px;
  position: relative;
  overflow: hidden;
  display: grid;
  place-items: center;
  background:
    linear-gradient(
      135deg,
      var(--blog-ink),
      var(--blog-charcoal)
    );
  color: var(--blog-on-ink);
}

.blog-featured-cover img,
.blog-card-cover img,
.blog-detail-cover img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
}

.blog-featured-cover img,
.blog-card-cover img {
  transition: transform .6s var(--blog-ease);
}

.blog-featured-card:hover .blog-featured-cover img,
.blog-card:hover .blog-card-cover img {
  transform: scale(1.035);
}

.blog-featured-cover span {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border: 1px solid currentColor;
  border-radius: 50%;
}

.blog-card-body {
  padding: 26px;
}

.blog-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.blog-tag {
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  padding: 0 9px;
  border: 1px solid var(--blog-hairline);
  border-radius: 999px;
  color: var(--blog-mute);
  font-size: 11px;
  font-weight: 500;
}

.blog-tag.is-selected {
  border-color: var(--blog-ink);
  background: var(--blog-ink);
  color: var(--blog-on-ink);
}

.blog-card-title {
  margin: 18px 0 0;
  color: var(--blog-ink);
  font-size: 24px;
  font-weight: 500;
  line-height: 1.2;
}

.blog-card-excerpt {
  margin: 12px 0 0;
  color: var(--blog-mute);
  font-size: 15px;
  line-height: 1.7;
}

.blog-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px solid var(--blog-hairline-soft);
  color: var(--blog-mute);
  font-size: 12px;
}

.blog-card-stats {
  display: flex;
  align-items: center;
  gap: 12px;
}

.blog-card-stat {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.blog-layout {
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  gap: 32px;
}

.blog-sidebar {
  align-self: start;
  position: sticky;
  top: 96px;
}

.blog-sidebar-card {
  padding: 20px;
  border: 1px solid var(--blog-hairline-soft);
  background: var(--blog-cloud);
}

.blog-sidebar-card + .blog-sidebar-card {
  margin-top: 8px;
}

.blog-sidebar-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  color: var(--blog-ink);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: .04em;
  text-transform: uppercase;
}

.blog-sort-list {
  display: grid;
  gap: 5px;
}

.blog-sort-button {
  width: 100%;
  min-height: 38px;
  padding: 0 11px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--blog-mute);
  text-align: left;
  font-size: 13px;
  transition:
    background-color .25s ease,
    color .25s ease,
    border-color .25s ease;
}

.blog-sort-button:hover,
.blog-sort-button.is-active {
  border-color: var(--blog-hairline);
  background: var(--blog-canvas);
  color: var(--blog-ink);
}

.blog-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.blog-card-cover {
  height: 250px;
  overflow: hidden;
  background:
    linear-gradient(135deg, var(--blog-ink), var(--blog-charcoal));
}

.blog-card-author {
  display: flex;
  align-items: center;
  gap: 9px;
}

.blog-avatar {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--blog-ink);
  color: var(--blog-on-ink);
  font-size: 13px;
  font-weight: 500;
}

.blog-author-name {
  color: var(--blog-ink);
  font-size: 13px;
  font-weight: 500;
}

.blog-author-role {
  margin-top: 2px;
  color: var(--blog-mute);
  font-size: 10px;
  letter-spacing: .06em;
  text-transform: uppercase;
}

.blog-pagination {
  display: flex;
  justify-content: center;
  gap: 5px;
  margin-top: 28px;
}

.blog-page-button {
  min-width: 38px;
  height: 38px;
  padding: 0 13px;
  border: 1px solid var(--blog-hairline);
  border-radius: 999px;
  background: var(--blog-canvas);
  color: var(--blog-mute);
  font-size: 12px;
  font-weight: 500;
}

.blog-page-button:hover:not(:disabled),
.blog-page-button.is-active {
  background: var(--blog-ink);
  color: var(--blog-on-ink);
}

.blog-page-button:disabled {
  opacity: .35;
}

.blog-detail {
  max-width: 1320px;
  margin: 0 auto;
  padding: 48px 0 80px;
}

.blog-detail-article {
  border: 1px solid var(--blog-hairline-soft);
  background: var(--blog-canvas);
  box-shadow: 0 22px 70px rgba(17, 17, 17, .06);
}

.blog-detail-cover {
  height: clamp(300px, 42vw, 560px);
  overflow: hidden;
  position: relative;
  display: grid;
  place-items: center;
  background: var(--blog-ink);
  color: var(--blog-on-ink);
}

.blog-detail-cover span {
  position: absolute;
  right: 32px;
  bottom: 32px;
  width: 66px;
  height: 66px;
  display: grid;
  place-items: center;
  border: 1px solid currentColor;
  border-radius: 50%;
}

.blog-detail-body {
  padding: clamp(28px, 6vw, 76px);
}

.blog-detail-author {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 28px;
}

.blog-detail-author-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.blog-detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 6px;
  color: var(--blog-mute);
  font-size: 12px;
}

.blog-detail-title {
  margin: 0;
  color: var(--blog-ink);
  font-size: clamp(34px, 6vw, 62px);
  font-weight: 500;
  line-height: .98;
  letter-spacing: -.055em;
}

.blog-detail-content {
  max-width: 920px;
  margin: 38px auto 0;
  padding-top: 38px;
  border-top: 1px solid var(--blog-hairline-soft);
  color: var(--blog-ink);
  font-size: 18px;
  line-height: 1.85;
}

.blog-content-block {
  margin: 0 0 24px;
}

.blog-content-heading,
.blog-content-subheading {
  margin: 42px 0 16px;
  color: var(--blog-ink);
  line-height: 1.2;
  letter-spacing: -.035em;
}

.blog-content-heading {
  font-size: clamp(27px, 3vw, 36px);
  font-weight: 500;
}

.blog-content-subheading {
  font-size: clamp(21px, 2.4vw, 27px);
  font-weight: 500;
}

.blog-content-list {
  display: grid;
  gap: 10px;
  margin: 0 0 28px;
  padding-left: 26px;
}

.blog-content-list li {
  padding-left: 5px;
}

.blog-content-quote {
  margin: 34px 0;
  padding: 8px 0 8px 24px;
  border-left: 3px solid var(--blog-ink);
  color: var(--blog-ink);
  font-size: 22px;
  line-height: 1.55;
}

.blog-content-callout {
  margin: 32px 0;
  padding: 22px 26px;
  border-left: 3px solid var(--blog-ink);
  background: var(--blog-cloud);
  color: var(--blog-ink);
}

.blog-content-image {
  margin: 36px 0;
}

.blog-content-image img {
  width: 100%;
  max-height: 620px;
  display: block;
  object-fit: cover;
}

.blog-content-image figcaption {
  margin-top: 10px;
  color: var(--blog-mute);
  font-size: 13px;
}

.blog-content-code {
  overflow-x: auto;
  margin: 28px 0;
  padding: 22px;
  background: var(--blog-cloud);
  color: var(--blog-ink);
  font-size: 14px;
  line-height: 1.65;
}

.blog-content-divider {
  margin: 38px 0;
  border: 0;
  border-top: 1px solid var(--blog-hairline-soft);
}

.blog-detail-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 30px;
  padding-top: 22px;
  border-top: 1px solid var(--blog-hairline-soft);
}

.blog-comments {
  margin-top: 42px;
  padding-top: 30px;
  border-top: 1px solid var(--blog-hairline-soft);
}

.blog-comment-form {
  margin-top: 18px;
}

.blog-comment-form textarea {
  width: 100%;
  min-height: 110px;
  padding: 14px;
  resize: vertical;
}

.blog-comment {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  margin-top: 8px;
  padding: 16px;
  background: var(--blog-cloud);
}

.blog-comment-content {
  min-width: 0;
  flex: 1;
}

.blog-comment-meta {
  display: flex;
  align-items: center;
  gap: 9px;
  color: var(--blog-ink);
  font-size: 13px;
  font-weight: 500;
}

.blog-comment-date {
  color: var(--blog-mute);
  font-size: 11px;
  font-weight: 400;
}

.blog-comment p {
  margin: 7px 0 0;
  color: var(--blog-mute);
  font-size: 13px;
  line-height: 1.55;
}

.blog-editor {
  max-width: 1000px;
  margin: 0 auto;
  padding: 48px 0 80px;
}

.blog-editor-card {
  padding: 38px;
  border: 1px solid var(--blog-hairline-soft);
  background: var(--blog-canvas);
  box-shadow: 0 22px 70px rgba(17, 17, 17, .06);
}

.blog-editor-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 32px;
}

.blog-editor-title {
  margin: 0;
  color: var(--blog-ink);
  font-size: 32px;
  font-weight: 500;
  letter-spacing: -.04em;
}

.blog-editor-field,
.blog-editor-textarea {
  padding: 14px 16px;
}

.blog-editor-field {
  height: 50px;
}

.blog-editor-textarea {
  min-height: 380px;
  resize: vertical;
  line-height: 1.65;
}

.blog-editor-label {
  display: block;
  margin-bottom: 8px;
  color: var(--blog-ink);
  font-size: 13px;
  font-weight: 500;
}

.blog-editor-group {
  margin-top: 22px;
}

.blog-editor-help {
  margin-top: 6px;
  color: var(--blog-mute);
  font-size: 11px;
}

.blog-editor-preview {
  margin-top: 30px;
  padding: 24px;
  border: 1px solid var(--blog-hairline-soft);
  background: var(--blog-cloud);
}

.blog-editor-preview h3 {
  margin: 0;
  color: var(--blog-ink);
  font-size: 18px;
  font-weight: 500;
}

.blog-editor-preview-content {
  margin-top: 20px;
  color: var(--blog-mute);
  font-size: 14px;
  line-height: 1.7;
  white-space: pre-wrap;
}

.blog-empty,
.blog-loading {
  min-height: 260px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 12px;
  border: 1px solid var(--blog-hairline-soft);
  background: var(--blog-cloud);
  color: var(--blog-mute);
  text-align: center;
}

@media (max-width: 1000px) {
  .blog-container {
    padding-left: 32px;
    padding-right: 32px;
  }

  .blog-featured-grid {
    grid-template-columns: 1fr;
  }

  .blog-card-cover,
  .blog-featured-cover {
    height: 220px;
  }

  .blog-layout {
    grid-template-columns: 1fr;
  }

  .blog-sidebar {
    position: static;
  }
}

@media (max-width: 640px) {
  .blog-container {
    padding-left: 16px;
    padding-right: 16px;
  }

  .blog-page-intro,
  .blog-editor-top,
  .blog-detail-author {
    align-items: flex-start;
    flex-direction: column;
  }

  .blog-main {
    padding-top: 32px;
  }

  .blog-grid {
    grid-template-columns: 1fr;
  }

  .blog-detail-body,
  .blog-editor-card {
    padding: 24px 17px;
  }

  .blog-detail-cover {
    height: 190px;
  }

  .blog-card-body {
    padding: 21px;
  }

  .blog-detail-content {
    font-size: 16px;
  }

  .blog-content-quote {
    font-size: 19px;
  }

  .blog-detail-title {
    font-size: 38px;
  }

  .blog-header-inner {
    padding-left: 16px;
    padding-right: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .blog-root *,
  .blog-root *::before,
  .blog-root *::after {
    animation: none !important;
    transition: none !important;
  }
}
`;

const ReadingProgressBar = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });
  return <Motion.div className="fixed top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-orange-500 via-purple-500 to-cyan-500 z-[100] origin-left" style={{ scaleX }} />;
};
// ============================================
// MAIN BLOG PAGE
// ============================================
export default function BlogPlatform() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(slug ? "detail" : "list");
  const [selectedBlog, setSelectedBlog] = useState(null);
  const [blogNotFound, setBlogNotFound] = useState(false);
  const [blogs, setBlogs] = useState([]);
  const [featuredBlogs, setFeaturedBlogs] = useState([]);
  const [popularTags, setPopularTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [blogError, setBlogError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [sortBy, setSortBy] = useState("-publishedAt");
  const [currentPageNum, setCurrentPageNum] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const { theme } = useContext(ThemeContext);
const blogTheme = theme === "dark" ? "dark" : "light";

  const currentUser = useSelector((state) => state.auth.user);

  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    setBlogError("");
    try {
      const params = new URLSearchParams({
        page: currentPageNum,
        limit: 12,
        search: searchQuery,
        tag: selectedTag,
        sort: sortBy,
      });
      const response = await fetch(`${API_URL}/blogs?${params}`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load articles from the database.");
      }
      setBlogs(Array.isArray(data.blogs) ? data.blogs : []);
      setTotalPages(data.pagination?.pages || 1);
    } catch (error) {
      console.error("Error fetching blogs:", error);
      setBlogs([]);
      setTotalPages(1);
      setBlogError(error.message || "Unable to load articles from the database.");
    } finally {
      setLoading(false);
    }
  }, [currentPageNum, searchQuery, selectedTag, sortBy]);

  const fetchFeaturedBlogs = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/blogs/featured`);
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load featured articles.");
      }
      setFeaturedBlogs(Array.isArray(data.blogs) ? data.blogs : []);
    } catch (error) {
      console.error("Error fetching featured blogs:", error);
      setFeaturedBlogs([]);
    }
  }, []);

  const fetchPopularTags = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/blogs/tags`);
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load article topics.");
      }
      setPopularTags(Array.isArray(data.tags) ? data.tags : []);
    } catch (error) {
      console.error("Error fetching tags:", error);
      setPopularTags([]);
    }
  }, []);

  const displayBlogs = useMemo(() => {
    const query = searchQuery.toLowerCase();

    return blogs.filter((blog) => {
      const titleMatch = (blog.title || "").toLowerCase().includes(query);
      const excerptMatch = (blog.excerpt || "").toLowerCase().includes(query);
      const tagMatch = (blog.tags || []).some((tag) =>
        tag.toLowerCase().includes(query),
      );
      return (
        (titleMatch || excerptMatch || tagMatch) &&
        (!selectedTag || (blog.tags || []).includes(selectedTag))
      );
    });
  }, [blogs, searchQuery, selectedTag]);

  const viewBlog = useCallback(async (blog) => {
    if (blog && typeof blog === "object") {
      setSelectedBlog(blog);
      setCurrentPage("detail");
      navigate(`/blog/${blog.slug}`);
      return;
    }

    const slugOrId = blog;
    try {
      const response = await fetch(`${API_URL}/blogs/${slugOrId}`);
      const data = await response.json();
      if (!response.ok || !data.success || !data.blog) {
        throw new Error(data.message || "Article not found.");
      }
      setSelectedBlog(data.blog);
      setCurrentPage("detail");
    } catch (error) {
      console.error("Error fetching blog:", error);
      setSelectedBlog(null);
      setBlogNotFound(true);
    }
  }, [navigate]);

  useEffect(() => {
    fetchBlogs();
    fetchFeaturedBlogs();
    fetchPopularTags();

    if (slug) {
      setBlogNotFound(false);
      viewBlog(slug);
    } else {
      setCurrentPage("list");
      setSelectedBlog(null);
      setBlogNotFound(false);
    }
  }, [
    fetchBlogs,
    fetchFeaturedBlogs,
    fetchPopularTags,
    searchQuery,
    selectedTag,
    sortBy,
    currentPageNum,
    slug,
    viewBlog,
  ]);

  if (loading) {
    return <IntervyoLoader label="Loading articles" />;
  }

  return (
  <div className="blog-root" data-blog-theme={blogTheme}>
    <style>{BLOG_CSS}</style>
    <Helmet>
      <meta
        name="robots"
        content={slug && !selectedBlog && !blogNotFound ? "noindex, follow" : "index, follow"}
      />
    </Helmet>

    <BlogHeader
      onCreateBlog={() => setCurrentPage("create")}
      onBack={() => {
        setCurrentPage("list");
        navigate("/blog");
      }}
    />

    {currentPage === "list" && (
      <BlogList
        blogs={displayBlogs}
        blogError={blogError}
        featuredBlogs={featuredBlogs}
        popularTags={popularTags}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedTag={selectedTag}
        setSelectedTag={setSelectedTag}
        sortBy={sortBy}
        setSortBy={setSortBy}
        currentPage={currentPageNum}
        totalPages={totalPages}
        setCurrentPage={setCurrentPageNum}
        onViewBlog={viewBlog}
        onCreateBlog={() => setCurrentPage("create")}
        currentUser={currentUser}
      />
    )}

    {currentPage === "detail" && selectedBlog && (
      <BlogDetail
        blog={selectedBlog}
        currentUser={currentUser}
        onBack={() => {
          setCurrentPage("list");
          navigate("/blog");
        }}
        onEdit={() => setCurrentPage("edit")}
      />
    )}

    {currentPage === "detail" && blogNotFound && (
      <main className="blog-main">
        <div className="blog-container">
          <h1>Article not found</h1>
          <p>This article may have been removed or the address may be incorrect.</p>
          <button
            type="button"
            className="blog-btn blog-btn-secondary"
            onClick={() => {
              setCurrentPage("list");
              navigate("/blog");
            }}
          >
            Back to articles
          </button>
        </div>
      </main>
    )}

    {currentPage === "create" && (
      <BlogEditor
        mode="create"
        currentUser={currentUser}
        onBack={() => setCurrentPage("list")}
        onSuccess={() => {
          setCurrentPage("list");
          fetchBlogs();
        }}
      />
    )}

    {currentPage === "edit" && selectedBlog && (
      <BlogEditor
        mode="edit"
        blog={selectedBlog}
        currentUser={currentUser}
        onBack={() => setCurrentPage("detail")}
        onSuccess={(updatedBlog) => {
          setSelectedBlog(updatedBlog);
          setCurrentPage("detail");
          fetchBlogs();
        }}
      />
    )}
  </div>
);
}

function BlogHeader({ onCreateBlog, onBack }) {
  return (
    <header className="blog-header">
      <div className="blog-container blog-header-inner">
        <button
          type="button"
          className="blog-brand"
          onClick={onBack}
          style={{
            border: 0,
            padding: 0,
            background: "transparent",
            textAlign: "left",
          }}
        >
          <BrandLogo className="text-lg" />

          <span>
            <span className="blog-brand-name">Knowledge Hub</span>
            <span className="blog-brand-subtitle">
              Learn, share, and grow together
            </span>
          </span>
        </button>

        <div className="blog-header-actions">
          <ThemeToggle />

          <button
            type="button"
            className="blog-btn blog-btn-primary"
            onClick={onCreateBlog}
          >
            <Plus size={16} />
            Write article
          </button>
        </div>
      </div>
    </header>
  );
}

// ============================================
// BLOG LIST PAGE
// ============================================
function BlogList({
  blogs,
  blogError,
  featuredBlogs,
  popularTags,
  searchQuery,
  setSearchQuery,
  selectedTag,
  setSelectedTag,
  sortBy,
  setSortBy,
  currentPage,
  totalPages,
  setCurrentPage,
  onViewBlog,
  onCreateBlog,
}) {
  return (
    <main className="blog-main">
      <div className="blog-container">
        <section className="blog-page-intro">
          <div>
            <span className="blog-kicker">Intervyo knowledge hub</span>

            <h1 className="blog-page-title">
              Ideas worth
              <br />
              sharing.
            </h1>

            <p className="blog-page-description">
              Practical insights, interview strategies, and lessons from
              the developer community.
            </p>
          </div>

          <button
            type="button"
            className="blog-btn blog-btn-secondary"
            onClick={onCreateBlog}
          >
            <Plus size={16} />
            Create article
          </button>
        </section>

        <div className="blog-search">
          <Search size={18} />

          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search articles, topics, or tags"
            aria-label="Search articles"
          />
        </div>

        {featuredBlogs.length > 0 && (
          <section className="blog-featured">
            <div className="blog-section-heading">
              <Star size={18} />
              <div>
                <h2>Featured articles</h2>
                <p>Selected ideas from the community.</p>
              </div>
            </div>

            <div className="blog-featured-grid">
              {featuredBlogs.slice(0, 3).map((blog) => (
                <article
                  key={blog._id || blog.slug}
                  className="blog-featured-card"
                  onClick={() => onViewBlog(blog)}
                >
                  <div className="blog-featured-cover">
                    {blog.coverImage ? (
                      <img
                        src={blog.coverImage}
                        alt={blog.coverImageAlt || blog.title}
                        loading="lazy"
                      />
                    ) : (
                      <BookOpen size={34} aria-hidden="true" />
                    )}
                    <span>
                      <Star size={21} />
                    </span>
                  </div>

                  <div className="blog-card-body">
                    <div className="blog-tags">
                      {(blog.tags || []).slice(0, 2).map((tag) => (
                        <span className="blog-tag" key={tag}>
                          {tag}
                        </span>
                      ))}
                    </div>

                    <h3 className="blog-card-title">{blog.title}</h3>

                    <p className="blog-card-excerpt">
                      {blog.excerpt}
                    </p>

                    <div className="blog-card-footer">
                      <span className="blog-card-stat">
                        <Heart size={14} />
                        {blog.likesCount || 0}
                      </span>

                      <span className="blog-card-stat">
                        <Clock size={14} />
                        {blog.readTime || 1} min
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <div className="blog-layout">
          <aside className="blog-sidebar">
            <div className="blog-sidebar-card">
              <div className="blog-sidebar-title">
                <Filter size={15} />
                Discover
              </div>

              <div className="blog-sort-list">
                {[
                  {
                    label: "Latest stories",
                    value: "-publishedAt",
                  },
                  {
                    label: "Most viewed",
                    value: "-views",
                  },
                  {
                    label: "Highly rated",
                    value: "-likes",
                  },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`blog-sort-button ${
                      sortBy === option.value ? "is-active" : ""
                    }`}
                    onClick={() => setSortBy(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="blog-sidebar-card">
              <div className="blog-sidebar-title">
                <Tag size={15} />
                Topics
              </div>

              <div className="blog-tags">
                <button
                  type="button"
                  className={`blog-tag ${
                    !selectedTag ? "is-selected" : ""
                  }`}
                  onClick={() => setSelectedTag("")}
                >
                  All topics
                </button>

                {popularTags.map((tag) => (
                  <button
                    type="button"
                    key={tag.name}
                    className={`blog-tag ${
                      selectedTag === tag.name ? "is-selected" : ""
                    }`}
                    onClick={() => setSelectedTag(tag.name)}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <section>
            {blogError ? (
              <div className="blog-empty" role="alert">
                <BookOpen size={28} />
                <strong>Articles are temporarily unavailable</strong>
                <span>{blogError}</span>
              </div>
            ) : blogs.length === 0 ? (
              <div className="blog-empty">
                <BookOpen size={28} />
                <strong>No articles found</strong>
                <span>Try another search or write the first article.</span>

                <button
                  type="button"
                  className="blog-btn blog-btn-primary"
                  onClick={onCreateBlog}
                >
                  <Plus size={16} />
                  Write article
                </button>
              </div>
            ) : (
              <>
                <div className="blog-grid">
                  {blogs.map((blog) => (
                    <BlogCard
                      key={blog._id || blog.slug}
                      blog={blog}
                      onView={onViewBlog}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="blog-pagination">
                    <button
                      type="button"
                      className="blog-page-button"
                      disabled={currentPage === 1}
                      onClick={() =>
                        setCurrentPage(Math.max(1, currentPage - 1))
                      }
                    >
                      Previous
                    </button>

                    {Array.from({
                      length: Math.min(5, totalPages),
                    }).map((_, index) => {
                      const page = index + 1;

                      return (
                        <button
                          type="button"
                          key={page}
                          className={`blog-page-button ${
                            currentPage === page ? "is-active" : ""
                          }`}
                          onClick={() => setCurrentPage(page)}
                        >
                          {page}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      className="blog-page-button"
                      disabled={currentPage === totalPages}
                      onClick={() =>
                        setCurrentPage(
                          Math.min(totalPages, currentPage + 1),
                        )
                      }
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

// ============================================
// BLOG CARD COMPONENT
// ============================================
function BlogCard({ blog, onView }) {
  return (
    <Motion.article
      layout
      className="blog-card"
      onClick={() => onView(blog)}
      whileHover={{ y: -5 }}
    >
      <div className="blog-card-cover">
        {blog.coverImage ? (
          <img
            src={blog.coverImage}
            alt={blog.coverImageAlt || blog.title}
            loading="lazy"
          />
        ) : (
          <BookOpen size={34} aria-hidden="true" />
        )}
      </div>

      <div className="blog-card-body">
        <div className="blog-card-author">
          <span className="blog-avatar">
            {blog.author?.avatar ||
              blog.author?.name?.charAt(0) ||
              "U"}
          </span>

          <span>
            <span className="blog-author-name">
              {blog.author?.name || "Intervyo member"}
            </span>

            <span className="blog-author-role">
              Community contributor
            </span>
          </span>
        </div>

        <h3 className="blog-card-title">{blog.title}</h3>

        <p className="blog-card-excerpt">
          {blog.excerpt ||
            getBlogText(blog.content).slice(0, 150) ||
            "Read this article from the Intervyo community."}
        </p>

        <div className="blog-tags" style={{ marginTop: 18 }}>
          {(blog.tags || []).slice(0, 3).map((tag) => (
            <span className="blog-tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>

        <div className="blog-card-footer">
          <div className="blog-card-stats">
            <span className="blog-card-stat">
              <Heart size={14} />
              {blog.likesCount || 0}
            </span>

            <span className="blog-card-stat">
              <MessageCircle size={14} />
              {blog.commentsCount || 0}
            </span>

            <span className="blog-card-stat">
              <Eye size={14} />
              {blog.views || 0}
            </span>
          </div>

          <ChevronRight size={17} />
        </div>
      </div>
    </Motion.article>
  );
}

function getBlogText(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .flatMap((block) => [
      block?.text,
      block?.code,
      ...(Array.isArray(block?.items) ? block.items : []),
    ])
    .filter((text) => typeof text === "string")
    .join(" ");
}

function getEditorPreviewContent(content) {
  if (!content.trimStart().startsWith("[")) return content;
  try {
    const parsedContent = JSON.parse(content);
    return Array.isArray(parsedContent) ? parsedContent : content;
  } catch {
    return content;
  }
}

function BlogContent({ content }) {
  if (typeof content === "string") {
    return <p className="blog-content-block">{content}</p>;
  }
  if (!Array.isArray(content)) return null;

  return content.map((block, index) => {
    if (!block || typeof block !== "object") return null;
    const key = `${block.type}-${index}`;

    switch (block.type) {
      case "heading":
        return <h2 className="blog-content-heading" key={key}>{block.text}</h2>;
      case "subheading":
        return <h3 className="blog-content-subheading" key={key}>{block.text}</h3>;
      case "paragraph":
        return <p className="blog-content-block" key={key}>{block.text}</p>;
      case "list": {
        const ListTag = block.ordered ? "ol" : "ul";
        return (
          <ListTag className="blog-content-list" key={key}>
            {(Array.isArray(block.items) ? block.items : []).map((item, itemIndex) => (
              <li key={`${key}-${itemIndex}`}>{item}</li>
            ))}
          </ListTag>
        );
      }
      case "quote":
        return <blockquote className="blog-content-quote" key={key}>{block.text}</blockquote>;
      case "callout":
        return <aside className="blog-content-callout" key={key}>{block.text}</aside>;
      case "image":
        return block.src ? (
          <figure className="blog-content-image" key={key}>
            <img src={block.src} alt={block.alt || ""} loading="lazy" />
            {block.caption && <figcaption>{block.caption}</figcaption>}
          </figure>
        ) : null;
      case "code":
        return (
          <pre className="blog-content-code" key={key}>
            <code>{block.code || block.text}</code>
          </pre>
        );
      case "divider":
        return <hr className="blog-content-divider" key={key} />;
      default:
        return block.text ? (
          <p className="blog-content-block" key={key}>{block.text}</p>
        ) : null;
    }
  });
}

// ============================================
// BLOG DETAIL PAGE
// ============================================
function BlogDetail({ blog, currentUser, onBack, onEdit }) {
  const [liked, setLiked] = useState(Boolean(blog.liked));
  const [likesCount, setLikesCount] = useState(
    blog.likesCount ?? blog.likes?.length ?? 0,
  );
  const [comments, setComments] = useState(
    Array.isArray(blog.comments) ? blog.comments : [],
  );
  const [newComment, setNewComment] = useState("");
  const [interactionError, setInteractionError] = useState("");

  useEffect(() => {
    const userId = currentUser?._id || currentUser?.id;
    const blogLikes = Array.isArray(blog.likes) ? blog.likes : [];
    setLiked(
      Boolean(blog.liked) ||
        blogLikes.some((like) =>
          String(like?._id || like) === String(userId),
        ),
    );
    setLikesCount(blog.likesCount ?? blogLikes.length);
    setComments(Array.isArray(blog.comments) ? blog.comments : []);
    setNewComment("");
    setInteractionError("");
  }, [blog, currentUser]);

  const handleLike = async () => {
    setInteractionError("");

    if (!localStorage.getItem("token")) {
      setInteractionError("Sign in to like this article.");
      return;
    }

    try {
      const result = await blogService.toggleLike(blog._id);
      if (!result.success) {
        throw new Error(result.message || "Unable to update your like.");
      }
      setLiked(Boolean(result.liked));
      setLikesCount(result.likesCount ?? 0);
    } catch (error) {
      setInteractionError(
        error.response?.data?.message ||
          error.message ||
          "Unable to update your like.",
      );
    }
  };

  const handleAddComment = async () => {
    const content = newComment.trim();
    if (!content) return;
    setInteractionError("");

    if (!localStorage.getItem("token")) {
      setInteractionError("Sign in to comment on this article.");
      return;
    }

    try {
      const result = await blogService.addComment(blog._id, content);
      if (!result.success) {
        throw new Error(result.message || "Unable to post your comment.");
      }
      setComments(Array.isArray(result.comments) ? result.comments : []);
      setNewComment("");
    } catch (error) {
      setInteractionError(
        error.response?.data?.message ||
          error.message ||
          "Unable to post your comment.",
      );
    }
  };

  return (
    <main className="blog-detail">
      <Helmet>
        <title>{blog.title} | Intervyo</title>
        <meta
          name="description"
          content={blog.excerpt || blog.title}
        />
        <link
          rel="canonical"
          href={`https://intervyo.xyz/blog/${blog.slug}`}
        />
        <meta
          property="og:url"
          content={`https://intervyo.xyz/blog/${blog.slug}`}
        />
      </Helmet>

      <button
        type="button"
        className="blog-btn blog-btn-secondary"
        onClick={onBack}
        style={{ marginBottom: 20 }}
      >
        <ArrowLeft size={16} />
        Back to articles
      </button>

      <article className="blog-detail-article">
        <div className="blog-detail-cover">
          {blog.coverImage ? (
            <img
              src={blog.coverImage}
              alt={blog.coverImageAlt || blog.title}
            />
          ) : (
            <span>
              <BookOpen size={28} />
            </span>
          )}
        </div>

        <div className="blog-detail-body">
          <div className="blog-detail-author">
            <div className="blog-detail-author-info">
              <span className="blog-avatar">
                {blog.author?.avatar ||
                  blog.author?.name?.charAt(0) ||
                  "U"}
              </span>

              <div>
                <strong className="blog-author-name">
                  {blog.author?.name || "Intervyo member"}
                </strong>

                <div className="blog-detail-meta">
                  <span>
                    <Calendar size={13} />
                    {new Date(
                      blog.publishedAt || Date.now(),
                    ).toLocaleDateString()}
                  </span>

                  <span>
                    <Clock size={13} />
                    {blog.readTime || 1} min read
                  </span>

                  <span>
                    <Eye size={13} />
                    {blog.views || 0} views
                  </span>
                </div>
              </div>
            </div>

            {String(blog.author?._id || blog.author) ===
              String(currentUser?._id || currentUser?.id) && (
              <button
                type="button"
                className="blog-btn blog-btn-secondary"
                onClick={onEdit}
              >
                <Edit size={15} />
                Edit
              </button>
            )}
          </div>

          <h1 className="blog-detail-title">{blog.title}</h1>

          <div className="blog-tags" style={{ marginTop: 24 }}>
            {(blog.tags || []).map((tag) => (
              <span className="blog-tag" key={tag}>
                {tag}
              </span>
            ))}
          </div>

          <div className="blog-detail-content">
            <BlogContent content={blog.content} />
          </div>

          <div className="blog-detail-actions">
            <button
              type="button"
              className="blog-btn blog-btn-primary"
              onClick={handleLike}
            >
              <Heart fill={liked ? "currentColor" : "none"} size={16} />
              {likesCount}
            </button>

            <button
              type="button"
              className="blog-btn blog-btn-secondary"
            >
              <Share2 size={16} />
              Share
            </button>

            <button
              type="button"
              className="blog-btn blog-btn-secondary"
            >
              <Bookmark size={16} />
              Save
            </button>
          </div>

          {interactionError && (
            <p role="alert" style={{ color: "var(--blog-danger)" }}>
              {interactionError}
            </p>
          )}

          <section className="blog-comments">
            <div className="blog-section-heading">
              <MessageCircle size={18} />
              <div>
                <h2>Comments</h2>
                <p>{comments.length} community responses</p>
              </div>
            </div>

            <div className="blog-comment-form">
              <textarea
                value={newComment}
                onChange={(event) =>
                  setNewComment(event.target.value)
                }
                className="blog-editor-textarea"
                placeholder="Share your thoughts..."
              />

              <button
                type="button"
                className="blog-btn blog-btn-primary"
                style={{ marginTop: 10 }}
                onClick={handleAddComment}
                disabled={!newComment.trim()}
              >
                <Send size={15} />
                Post comment
              </button>
            </div>

            <div style={{ marginTop: 24 }}>
              {comments.map((comment) => (
                <div
                  className="blog-comment"
                  key={comment._id || `${comment.createdAt}-${comment.content}`}
                >
                  <span className="blog-avatar">
                    {comment.userId?.avatar ||
                      comment.userId?.name?.charAt(0) ||
                      "U"}
                  </span>

                  <div className="blog-comment-content">
                    <div className="blog-comment-meta">
                      <span>
                        {comment.userId?.name || "Community member"}
                      </span>

                      <span className="blog-comment-date">
                        {new Date(
                          comment.createdAt || Date.now(),
                        ).toLocaleDateString()}
                      </span>
                    </div>

                    <p>{comment.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </article>
    </main>
  );
}

// ============================================
// BLOG EDITOR (Create/Edit)
// ============================================
function BlogEditor({
  mode,
  blog,
  onBack,
  onSuccess,
}) {
  const [title, setTitle] = useState(blog?.title || "");
  const [tags, setTags] = useState((blog?.tags || []).join(", "));
  const [content, setContent] = useState(
    !blog
      ? ""
      : typeof blog.content === "string"
        ? blog.content
        : JSON.stringify(blog.content || [], null, 2),
  );
  const [coverImage, setCoverImage] = useState(blog?.coverImage || "");
  const [coverImageAlt, setCoverImageAlt] = useState(
    blog?.coverImageAlt || "",
  );
  const [status, setStatus] = useState(blog?.status || "draft");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const handleSave = async () => {
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle || !trimmedContent) {
      setSaveError("Article title and content are required.");
      return;
    }
    if (!coverImage.trim() || !coverImageAlt.trim()) {
      setSaveError("A cover image URL and descriptive alt text are required.");
      return;
    }

    let articleContent = trimmedContent;
    if (trimmedContent.startsWith("[")) {
      try {
        articleContent = JSON.parse(trimmedContent);
        if (
          !Array.isArray(articleContent) ||
          articleContent.length === 0 ||
          articleContent.some(
            (block) =>
              !block ||
              typeof block !== "object" ||
              typeof block.type !== "string",
          )
        ) {
          throw new Error("Content JSON must be a non-empty array of typed blocks.");
        }
      } catch (error) {
        setSaveError(error.message || "Content must be valid JSON.");
        return;
      }
    }

    setSaving(true);
    setSaveError("");
    try {
      const blogData = {
        title: trimmedTitle,
        content: articleContent,
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        coverImage: coverImage.trim(),
        coverImageAlt: coverImageAlt.trim(),
        status,
      };
      const result =
        mode === "edit"
          ? await blogService.updateBlog(blog._id, blogData)
          : await blogService.createBlog(blogData);
      const savedBlog = result.blog || result.blogs;

      if (!result.success || !savedBlog) {
        throw new Error(result.message || "Unable to save this article.");
      }
      onSuccess(savedBlog);
    } catch (error) {
      setSaveError(
        error.response?.data?.message ||
          error.message ||
          "Unable to save this article.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="blog-editor">
      <div className="blog-editor-top">
        <button
          type="button"
          className="blog-btn blog-btn-secondary"
          onClick={onBack}
        >
          <ArrowLeft size={16} />
          Cancel
        </button>

        <div className="blog-header-actions">
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="blog-editor-field"
            style={{ width: "auto", height: 44 }}
          >
            <option value="draft">Save as draft</option>
            <option value="published">Publish</option>
          </select>

          <button
            type="button"
            className="blog-btn blog-btn-primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save article"}
            <Send size={15} />
          </button>
        </div>
      </div>

      <section className="blog-editor-card">
        {saveError && (
          <p role="alert" style={{ color: "var(--blog-danger)" }}>
            {saveError}
          </p>
        )}
        <span className="blog-kicker">
          {mode === "create" ? "New article" : "Edit article"}
        </span>

        <h1 className="blog-editor-title" style={{ marginTop: 16 }}>
          {mode === "create"
            ? "Write something useful."
            : "Refine your article."}
        </h1>

        <div className="blog-editor-group">
          <label className="blog-editor-label" htmlFor="blog-title">
            Article title
          </label>

          <input
            id="blog-title"
            className="blog-editor-field"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Enter a clear, useful title"
          />
        </div>

        <div className="blog-editor-group">
          <label className="blog-editor-label" htmlFor="blog-tags">
            Topics
          </label>

          <input
            id="blog-tags"
            className="blog-editor-field"
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder="javascript, react, interviews"
          />

          <div className="blog-editor-help">
            Separate topics with commas.
          </div>
        </div>

        <div className="blog-editor-group">
          <label className="blog-editor-label" htmlFor="blog-content">
            Content
          </label>

          <textarea
            id="blog-content"
            className="blog-editor-textarea"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Write your article here..."
          />

          <div className="blog-editor-help">
            Use plain text, or paste a structured JSON block array. See
            Backend/data/blogs.seed.json for the supported format.
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 7,
              color: "var(--blog-mute)",
              fontSize: 11,
            }}
          >
            <span>
              {content.split(/\s+/).filter(Boolean).length} words
            </span>
            <span>{content.length} characters</span>
          </div>
        </div>

        <div className="blog-editor-group">
          <label className="blog-editor-label" htmlFor="blog-cover-image">
            Cover image URL
          </label>
          <input
            id="blog-cover-image"
            className="blog-editor-field"
            type="url"
            value={coverImage}
            onChange={(event) => setCoverImage(event.target.value)}
            placeholder="https://example.com/article-cover.jpg"
          />
        </div>

        <div className="blog-editor-group">
          <label className="blog-editor-label" htmlFor="blog-cover-alt">
            Cover image description
          </label>
          <input
            id="blog-cover-alt"
            className="blog-editor-field"
            value={coverImageAlt}
            onChange={(event) => setCoverImageAlt(event.target.value)}
            placeholder="Describe the image for screen readers"
          />
        </div>

        <div className="blog-editor-preview">
          <div className="blog-section-heading">
            <Eye size={17} />
            <div>
              <h2>Preview</h2>
              <p>How your article will appear to readers.</p>
            </div>
          </div>

          <h3 style={{ marginTop: 24 }}>
            {title || "Your article title"}
          </h3>

          <div className="blog-tags" style={{ marginTop: 14 }}>
            {tags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean)
              .map((tag) => (
                <span className="blog-tag" key={tag}>
                  {tag}
                </span>
              ))}
          </div>

          <div className="blog-editor-preview-content">
            {content ? (
              <BlogContent content={getEditorPreviewContent(content)} />
            ) : (
              "Your article content will appear here."
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
