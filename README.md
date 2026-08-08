# Solidity Labs Blog API

Node.js + Express.js backend for the Solidity Labs Blog CMS admin frontend.

## Stack

- Node.js and Express.js
- MongoDB with Mongoose
- JWT authentication
- bcrypt password hashing
- express-validator validation
- dotenv and cors

## Setup

```bash
npm install
cp .env.example .env
npm run seed
npm run dev
```

The API runs at:

```text
http://localhost:5001
```

Local MongoDB should be running at:

```text
mongodb://localhost:27017/solidity-labs-blog
```

Configure first-admin credentials in the environment before running the idempotent seed command. Never commit a production password:

```text
ADMIN_NAME=Initial Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-a-strong-secret
```

## Scripts

```bash
npm run dev
npm start
npm run seed
```

## Authentication

Public registration is disabled by default. Set `ALLOW_PUBLIC_REGISTRATION=true` only for controlled development. Create the initial admin with `npm run seed`.

Register (development only):

```bash
curl -X POST http://localhost:5001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@example.com","password":"use-a-strong-development-password"}'
```

Login:

```bash
curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"use-a-strong-development-password"}'
```

Current user:

```bash
curl http://localhost:5001/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Blog Examples

List blogs:

```bash
curl "http://localhost:5001/api/blogs?search=audit&status=published&page=1&limit=10" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Create blog:

```bash
curl -X POST http://localhost:5001/api/blogs \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title":"New Solidity Audit Guide",
    "excerpt":"A short summary for the post.",
    "content":"Full post content goes here.",
    "coverImage":"https://example.com/cover.jpg",
    "category":"CATEGORY_ID",
    "authorName":"Solidity Labs",
    "authorRole":"Research Team",
    "tags":["solidity","audit"],
    "status":"draft",
    "featured":false,
    "seoTitle":"New Solidity Audit Guide",
    "seoDescription":"A guide for smart contract audit preparation."
  }'
```

Publish or draft a blog:

```bash
curl -X PATCH http://localhost:5000/api/blogs/BLOG_ID/status \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"published"}'
```

Get by slug:

```bash
curl http://localhost:5000/api/blogs/slug/how-to-prepare-your-protocol-for-a-smart-contract-audit \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Delete blog:

```bash
curl -X DELETE http://localhost:5000/api/blogs/BLOG_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Category Examples

Create category:

```bash
curl -X POST http://localhost:5000/api/categories \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Security Research","description":"Security analysis and exploit prevention."}'
```

Force delete a category and detach related blog posts:

```bash
curl -X DELETE "http://localhost:5000/api/categories/CATEGORY_ID?force=true" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Dashboard

```bash
curl http://localhost:5000/api/dashboard/stats \
  -H "Authorization: Bearer YOUR_TOKEN"
```

SEO audit panel:

```bash
curl http://localhost:5000/api/dashboard/seo-audit \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Bulk update posts:

```bash
curl -X PATCH http://localhost:5000/api/blogs/bulk \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ids":["BLOG_ID"],"status":"archived"}'
```

Blog posts now support SEO/AEO fields including `metaTitle`, `metaDescription`, `focusKeyword`, `canonicalUrl`, `isNoindex`, `robotsMeta`, `ogImageUrl`, `quickAnswerText`, `faqItems`, `keyTakeaways`, `definitionBlocks`, `statisticsBlocks`, `entityTags`, `authorProfile`, `series`, `scheduledFor`, featured image alt text, reading time, word count, view count, SERP preview, table of contents, share links, and JSON-LD structured data in the DTO.

Public article feedback and related articles:

```bash
curl -X POST http://localhost:5000/api/public/blogs/slug/POST_SLUG/feedback \
  -H "Content-Type: application/json" \
  -d '{"helpful":false,"comment":"Needs fresher stats."}'

curl http://localhost:5000/api/public/blogs/slug/POST_SLUG/related
```

## Media URL Validation

List media library:

```bash
curl "http://localhost:5000/api/media?search=diagram" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

```bash
curl -X POST http://localhost:5000/api/media/validate-url \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com/image.jpg"}'
```

## Response Notes

- All Mongo `_id` values are returned as `id`.
- `__v` is not exposed.
- Blog `category` is populated or returned as `null`.
- When a blog is first published, `publishedAt` is set automatically.
- If a published blog is changed back to `draft`, `publishedAt` is intentionally preserved.
- Error responses use `{ "success": false, "message": "...", "errors": [] }`.
