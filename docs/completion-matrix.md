# Completion matrix

| Area | Status | Notes |
|---|---|---|
| Auth login/me/refresh/logout | Implemented | Rotating hashed refresh sessions; HttpOnly cookie; public registration disabled by default. |
| Blog CRUD/list/status/bulk | Implemented | Sanitized HTML, deterministic pagination, scheduled visibility, optimistic version checks, automatic slug redirects. |
| Categories/dashboard | Implemented | Existing compatible endpoints retained. |
| Media upload/library | Implemented | Supabase storage is retained from the existing stack; 5 MB MIME/extension/magic-byte validation. |
| Tags/authors/series/redirects | Implemented | Existing controllers are now routed and admin mutations are role protected. |
| Public posts/related/feedback | Implemented | Only due published posts are visible on core post endpoints. |
| Analytics/newsletter | Partial | Validation and persistence are implemented; provider sync, webhook signatures, and privacy deduplication remain blocked on provider configuration/product policy. |
| Publish orchestration/scheduler/outbox | Not implemented | Requires queue/runtime and revalidation/IndexNow integration choices. |
| Feed/sitemap/JSON-LD rendering | Partial | DTO helpers exist; feed and sitemap HTTP routes remain. |
| SEO audit | Partial | Existing dashboard audit is available; complete persisted audit suite remains. |
| Supabase Postgres migrations/RLS | Not applicable to current persistence | Existing backend uses MongoDB/Mongoose; changing databases would be a separate migration project. |
| OpenAPI/tests | Partial | OpenAPI for compatibility/core modules and unit contract/security tests are included; database integration suite requires an isolated Mongo test service. |
