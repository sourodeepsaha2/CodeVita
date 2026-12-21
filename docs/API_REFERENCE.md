# AlgoLog API Reference

AlgoLog provides a REST API built with Express, MongoDB, Redis, and Judge0. By default, the server listens on `http://localhost:3000`.

---

## 1. System Health

### `GET /health`
Returns readiness checks for database and cache connections.
- **Access**: Public
- **Response**:
  ```json
  {
    "status": "ok",
    "uptimeSeconds": 1240,
    "checks": {
      "database": true,
      "redis": true
    }
  }
  ```

---

## 2. Authentication (`/user`)

### `POST /user/register`
Creates a new learner account and sets an HTTP-only session cookie.
- **Body**:
  ```json
  {
    "username": "coder_dave",
    "emailId": "dave@example.com",
    "password": "StrongPassword123!"
  }
  ```

### `POST /user/login`
Authenticates an existing user and establishes an HTTP-only JWT cookie.
- **Body**:
  ```json
  {
    "email": "dave@example.com",
    "password": "StrongPassword123!"
  }
  ```

### `POST /user/logout`
Blocklists the JWT token in Redis and clears the session cookie.
- **Access**: Authenticated

### `GET /user/profile`
Retrieves the authenticated user's profile details.
- **Access**: Authenticated

---

## 3. Practice Catalog (`/problem`)

### `GET /problem/getAllProblems`
Returns the curated list of problems with titles, difficulties, tags, and acceptance rates.
- **Access**: Public

### `GET /problem/problemById/:id`
Returns problem details, descriptions, visible sample cases, and initial starter code.
- **Access**: Public

### `GET /problem/submittedProblem/:id`
Returns previous submissions by the authenticated user for this problem.
- **Access**: Authenticated (Hidden during Blind Retry mode)

---

## 4. Code Execution & Judge (`/submission`)

### `POST /submission/run/:id`
Runs user code against sample test cases via Judge0 without persisting a permanent submission record.
- **Access**: Authenticated
- **Body**:
  ```json
  {
    "code": "console.log('4');",
    "language": "javascript"
  }
  ```

### `POST /submission/submit/:id`
Submits solution against all visible and hidden test cases, recording status (`Accepted`, `Wrong Answer`, `Time Limit Exceeded`, `Runtime Error`).
- **Access**: Authenticated
- **Body**:
  ```json
  {
    "code": "...",
    "language": "javascript"
  }
  ```

---

## 5. Reflection Journal (`/journal`)

The mistake-memory core of AlgoLog. Allows logging post-attempt thoughts and scheduling spaced reviews.

### `GET /journal/reflections`
Fetches all reflection journal entries for the current user.
- **Query Params**:
  - `filter`: `all` | `due` | `struggle` | `breakthrough`

### `POST /journal/reflections`
Creates a reflection entry linked to a problem attempt.
- **Body**:
  ```json
  {
    "problemId": "654c123...",
    "problemTitle": "Pair Sum",
    "topic": "Array",
    "outcome": "struggle",
    "whatTried": "Nested loop with O(n^2) complexity.",
    "whatLearned": "Use hash map for O(n) one-pass lookup.",
    "confidence": 3
  }
  ```

### `PATCH /journal/reflections/:id/review`
Marks a due reflection as reviewed, calculating the next spaced review date.

### `PATCH /journal/reflections/:id/snooze`
Snoozes an active reflection by 1, 3, or 7 days.
- **Body**:
  ```json
  {
    "days": 3
  }
  ```

---

## 6. Learner Progress (`/progress`)

### `GET /progress`
Aggregates the learner's submissions, six-week activity heatmap, practice streaks, breakthrough counts, repeated weak topics, and personalized next-session recommendation.
- **Access**: Authenticated
- **Response**:
  ```json
  {
    "summary": {
      "attempts": 24,
      "accepted": 8,
      "solved": 6,
      "acceptanceRate": 33,
      "activeDays": 11,
      "currentStreak": 3,
      "longestStreak": 5,
      "dueReflections": 2,
      "breakthroughs": 6,
      "struggles": 4
    },
    "topics": [
      { "topic": "DP", "retries": 5, "problems": 2 }
    ],
    "nextSession": {
      "kind": "due-review",
      "title": "Close the loop on Climbing Steps",
      "action": "Open due reflection",
      "href": "/review?filter=due"
    }
  }
  ```

---

## 7. Response Conventions & Tracing

- **Request Tracing**: Every response includes an `X-Request-Id` header. Clients may send a safe `X-Request-Id` (1–64 alphanumeric, `.`, `_`, or `-` characters) to propagate an existing trace ID; otherwise the server generates a UUID.
- **Security Headers**: Responses set `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer`, and omit `X-Powered-By`.
- **Unknown Routes**: Unmatched endpoints return HTTP `404` with a JSON payload:
  ```json
  { "error": "Route not found." }
  ```
