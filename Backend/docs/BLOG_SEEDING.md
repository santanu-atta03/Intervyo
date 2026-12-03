# Blog content and seeding

Edit [`../data/blogs.seed.json`](../data/blogs.seed.json). It must contain a JSON array of articles. The file is the import source for MongoDB and is also used to generate published article metadata in the frontend sitemap.

Each article needs a `title`, `excerpt` (up to 300 characters), `coverImage` (HTTP(S) URL), `coverImageAlt`, and a non-empty `content` array. The example file shows the complete shape. Optional fields include `slug`, `tags`, `featured`, `status`, and `publishedAt`.

Supported content block types:

- `paragraph`, `heading`, `subheading`, `quote`, and `callout`: use a `text` string.
- `list`: use an `items` array of strings and optionally set `ordered` to `true`.
- `image`: use `src` and `alt`; `caption` is optional.
- `code`: use a `code` string.
- `divider`: no additional fields.

To seed, make sure `MONGODB_URL` or `MONGODB_URI` is set in `Backend/.env`, then run these PowerShell commands from the `Backend` directory:

```powershell
$env:BLOG_SEED_AUTHOR_EMAIL = "email-for-an-existing-user"
npm run seed:blogs
```

Alternatively, set `BLOG_SEED_AUTHOR_ID` to an existing MongoDB user ID. The importer inserts blogs by slug and leaves existing blogs with the same slug unchanged; it does not delete other blogs. Only published articles are returned by the public blog API. After editing the JSON, run the frontend production build to refresh the static SEO pages and sitemap.
