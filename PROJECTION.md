# ContentForge AI — Backend + Frontend API/Workflow Projection

> This document is a projection/blueprint of the existing codebase behavior: which backend APIs exist, how the frontend calls them, and what “add-ons” (next steps) you can implement.

---

## 1) Backend Projection (Express + MongoDB)

### 1.1 Base URL / Health
- **Health**: `GET /api/health`
  - Response: `{ status: 'ok', service, time }`

All other endpoints are under:
- `POST/GET/PUT/DELETE /api/auth/*`
- `POST/GET/PUT/DELETE /api/articles/*`
- `POST /api/tools/*`
- `GET /api/dashboard/*`

> **Auth model**: Frontend sends JWT as `Authorization: Bearer <token>`.
> Backend protects routes using `protect` middleware.

---

### 1.2 Auth Module

#### Register
- **Route**: `POST /api/auth/register`
- **Access**: Public
- **Request body**:
  - `name` (string, min 2)
  - `email` (valid email)
  - `password` (string, min 6)
- **Response** (201):
  - `user`: sanitized user object
  - `token`: JWT

#### Login
- **Route**: `POST /api/auth/login`
- **Access**: Public
- **Request body**:
  - `email`
  - `password`
- **Response** (200):
  - `user`: sanitized user object
  - `token`: JWT

#### Get current user
- **Route**: `GET /api/auth/me`
- **Access**: Private (`protect`)
- **Response**:
  - `{ user: sanitizedUser }`

---

### 1.3 Articles Module (Protected)

#### Generate article (main workflow)
- **Route**: `POST /api/articles/generate`
- **Access**: Private (`protect` + plan word limit checks in controller)

**Request body (high-level)**
- `topic` (required)
- `primaryKeyword`
- `secondaryKeywords` (array, optional)
- `targetWordCount` (default `1200`)
- `headingsCount` (default `5`)
- `tone` (default `professional`)
- `audience` (default `general readers`)
- `language` (default `English`)
- `articleType` (default `blog`)
- `pointOfView` (default `third`)
- `includeFaqs` (default `true`)
- `includeMeta` (default `true`)
- `includeImages` (default `false`)

**Workflow (exactly what controller does)**
1. **Validate** `topic` is present.
2. **Plan limit enforcement**:
   - If `req.user.wordsUsed + targetWordCount > req.user.wordsLimit` →
     - status `402`
     - throws error: remaining words info.
3. **Research brief**:
   - `fetchResearchBrief({ topic, primaryKeyword, secondaryKeywords })`
   - output includes `brief`, `sources`, `commonSubtopics`.
4. **Multi-model pipeline generation**:
   - `runPipeline({ topic, brief, primaryKeyword, secondaryKeywords, targetWordCount, headingsCount, tone, audience, language, articleType, pointOfView, includeFaqs, includeMeta })`
   - output includes:
     - `content`, `metaTitle`, `metaDescription`
     - `aiScoreBefore`, `aiScoreAfter`
     - `pipelineSteps`
5. **SEO scoring**:
   - `scoreArticle({ content, title: topic, metaTitle, metaDescription, primaryKeyword, secondaryKeywords, targetWordCount })`
   - produces `seoReport` with `overall`.
6. **Suggestions building**:
   - `buildSuggestions({ content, sources, commonSubtopics, articleType, includeFaqs, topic })`
7. **Persist to Mongo**: create `Article` with:
   - content + meta + keywords + settings
   - `wordCount`, `readingTimeMinutes`
   - `seoScore` + `seoReport`
   - `aiScoreBefore/After`, `sources`
   - `suggestions`, `pipelineSteps`
   - `status: 'completed'`
8. **Update plan usage**:
   - `req.user.wordsUsed += wordCount`
   - `req.user.save()`

**Response (201)**
- `{ article }`

#### List articles
- **Route**: `GET /api/articles`
- **Access**: Private
- **Query params** (optional):
  - `q` (search in title)
  - `status`
  - `limit` (default `20`)
  - `page` (default `1`)
- **Response**:
  - `{ items, total, page, limit }`

> Items exclude heavy fields using `.select('-content -seoReport.suggestions -suggestions -sources')`.

#### Get one article
- **Route**: `GET /api/articles/:id`
- **Access**: Private
- **Response**:
  - `{ article }`
- **Errors**:
  - `404` if not found for this user

#### Update article
- **Route**: `PUT /api/articles/:id`
- **Access**: Private
- **Body**: updates only allowed fields:
  - `title`, `content`, `metaTitle`, `metaDescription`, `status`

**Extra behavior**
- If `content` is changed:
  - re-runs `scoreArticle()`
  - updates `seoReport`, `seoScore`, `wordCount`, `readingTimeMinutes`

**Response**
- `{ article }`

#### Delete article
- **Route**: `DELETE /api/articles/:id`
- **Access**: Private
- **Response**:
  - `{ message: 'Deleted' }`

---

### 1.4 Tools Module (Protected)

Each endpoint is a single-purpose LLM/helper operation.

#### Humanize
- **Route**: `POST /api/tools/humanize`
- **Body**: `{ text }`
- **Response**: `humanize(text)` output

#### AI detect
- **Route**: `POST /api/tools/ai-detect`
- **Body**: `{ text }`
- **Response**:
  - `{ score, verdict }`
  - verdict mapping:
    - score >= 60 → Likely AI
    - score >= 30 → Mixed
    - else → Likely human

#### Paraphrase
- **Route**: `POST /api/tools/paraphrase`
- **Body**: `{ text, tone? }` (tone default `natural`)
- **Response**:
  - `{ text: rewritten, model }`

#### Title suggestions
- **Route**: `POST /api/tools/title-suggestions`
- **Body**:
  - `topic` (required)
  - `keyword?`
  - `count?` (default `10`)
- **Response**:
  - `{ titles: string[], model }`

#### SEO score
- **Route**: `POST /api/tools/seo-score`
- **Body**:
  - `content` (required)
  - `title?`, `metaTitle?`, `metaDescription?`
  - `primaryKeyword?`, `secondaryKeywords?`
  - `targetWordCount?`
- **Response**:
  - `{ report }`

#### Rewrite inline
- **Route**: `POST /api/tools/rewrite`
- **Body**:
  - `text` (required)
  - `action?` in { `rephrase`, `expand`, `shorten`, `formal`, `casual` }
  - default action `rephrase`
- **Response**:
  - `{ text: rewritten, model }`

---

### 1.5 Dashboard Module (Protected)

#### Dashboard stats
- **Route**: `GET /api/dashboard/stats`
- **Access**: Private
- **Response**:
  - `totalArticles`
  - `avgSeoScore`
  - `avgAiScore`
  - `totalWords`
  - `wordsUsed`, `wordsLimit`, `plan`
  - `recent`: last 5 articles with `{ title, seoScore, aiScoreAfter, wordCount, createdAt }`

---

## 2) Frontend Projection (React + Vite + Redux)

### 2.1 How frontend calls backend
- Frontend axios instance: `client/src/services/api.js`
  - `baseURL: '/api'`
  - request interceptor:
    - reads JWT from `localStorage.getItem('cf_token')`
    - sets `Authorization: Bearer <token>`
  - response interceptor:
    - if `401`:
      - clears `cf_token` and `cf_user`
      - redirects to `/login`

### 2.2 Pages → API mapping

#### Login/Register pages
- `client/src/pages/Login.jsx`
  - calls: `POST /api/auth/login`
  - on success stores token in localStorage (behavior handled in slice/components)
- `client/src/pages/Register.jsx`
  - calls: `POST /api/auth/register`

#### Dashboard
- `client/src/pages/Dashboard.jsx`
  - calls: `GET /api/dashboard/stats`

#### Generator (main UI flow)
- `client/src/pages/Generator.jsx`
  - calls: `POST /api/articles/generate`
  - after success navigates to article view route (e.g. `navigate(/articles/:id)`)

#### History
- `client/src/pages/History.jsx`
  - calls: `GET /api/articles` (list)

#### ArticleView
- `client/src/pages/ArticleView.jsx`
  - calls: `GET /api/articles/:id`
  - actions:
    - update: `PUT /api/articles/:id`
    - delete: `DELETE /api/articles/:id`

#### Tools
- `client/src/pages/Tools.jsx`
  - calls:
    - `POST /api/tools/humanize`
    - `POST /api/tools/ai-detect`
    - `POST /api/tools/paraphrase`
    - `POST /api/tools/title-suggestions`
    - `POST /api/tools/seo-score`
    - `POST /api/tools/rewrite`

---

## 3) Add-on Checklist (kya add on karna hai)

### 3.1 API documentation
- Add Swagger/OpenAPI:
  - document all routes under `/api/*`
  - generate interactive docs at `/api-docs`

### 3.2 Consistent request/response validation
- Add `express-validator` schemas for each `/api/tools/*` endpoint:
  - currently some endpoints validate minimally.
- Ensure consistent error response format across controllers:
  - e.g. `{ message, code, details }`

### 3.3 Job/workflow handling (for long generation)
- Convert `POST /api/articles/generate` to an async job:
  - enqueue with a queue (BullMQ + Redis)
  - return `jobId`
  - frontend polls `/api/jobs/:jobId` or uses WebSocket

### 3.4 Rate limiting + fairness
- The server currently uses one limiter for `/api/articles` and `/api/tools`.
- Add separate limits per endpoint (humanize vs generate) to avoid:
  - blocking light tools
  - heavy generation exhaustion

### 3.5 Security improvements
- Use strict CORS + environment-based allowed origins.
- Add refresh tokens (optional) to reduce forced logouts.
- Add input size limits for AI tools (avoid huge prompts).

### 3.6 Observability
- Add correlation id middleware:
  - log request id with winston/morgan
- Track:
  - pipeline duration
  - which provider/model was used
  - token usage (if provider exposes)

### 3.7 Testing
- Backend tests:
  - supertest for routes
  - mock AI calls (`aiPipeline`, `smartComplete`, webScraper)

### 3.8 Frontend UX improvements
- Add loading/progress states for generation + tools.
- If async jobs are added:
  - show step progress (Research → Generate → Score → Save)

---

## Summary (Quick)
- **Backend** supports Auth, Articles (generate is full pipeline), Tools, Dashboard stats.
- **Frontend** uses axios interceptor to attach JWT and auto-logout on 401.
- **Add-ons** focus on docs, validation, async jobs for long tasks, observability, testing, and UX.

