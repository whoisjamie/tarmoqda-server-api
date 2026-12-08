# Client API Documentation (MVP)

**Base URL:** `/api/client`

**Authentication:** Most endpoints require JWT token in `Authorization` header as `Bearer <token>`

---

## Table of Contents

1. [Profile & Resume](#profile--resume)
2. [Job Search & Discovery](#job-search--discovery)
3. [Job Application](#job-application)
4. [Company Discovery](#company-discovery)
5. [Notifications](#notifications)
6. [Data Models](#data-models)
7. [Common Enums](#common-enums)

---

## Profile & Resume

### Get Profile

**GET** `/profile`

**Auth:** Required

**Response:**

```typescript
{
  client: {
    _id: string;
    username: string;
    phone: string;
    email?: string;
    status: number; // 1=not verified, 2=verified, 3=suspended, 4=deleted
    createdAt: number;
    updatedAt?: number;
    lastLogin?: number;
  };
  resume: {
    _id: string;
    CID: string; // Client ID
    headline?: string;
    slug?: string;
    firstname?: string;
    lastname?: string;
    birthday?: number;
    region?: number;
    address?: string;
    bio?: string;
    avatar?: string;
    bg?: string;
    langs?: string[];
    field?: number;
    contact?: {
      web?: string;
      linkedin?: string;
      telegram?: string;
      github?: string;
      x?: string;
      ig?: string;
      phone?: string;
    };
    objective?: string;
    experience?: ExperienceEntry[];
    education?: EducationEntry[];
    skills?: string[];
    interests?: string[];
    jobpref?: JobPreferences;
    profileCompletion?: number; // 0-100
    status: number; // 1=employed, 2=searching while employed, 3=unemployed
    updatedAt?: number;
  } | null;
}
```

---

### Get Dashboard

**GET** `/dashboard`

**Auth:** Required

**Response:**

```typescript
{
  profileCompletion: number; // 0-100
  totalApplications: number;
  stageBreakdown: Array<{
    _id: number; // stage number
    count: number;
  }>;
  recentApplications: Application[]; // last 5
}
```

---

### Update Basic Info

**PUT** `/resume/basics`

**Auth:** Required

**Body:**

```typescript
{
  firstname?: string;
  lastname?: string;
  birthday?: number; // unix timestamp
  region?: number; // 1-13 (Uzbekistan regions)
  field?: number; // industry/field number
  address?: string;
  bio?: string;
  headline?: string; // e.g., "Senior Backend Engineer"
  objective?: string;
}
```

**Response:**

```typescript
{
  // Updated resume object
}
```

**Notes:**

- All fields are optional
- Only send fields you want to update
- `profileCompletion` is automatically recalculated

---

### Update Contact Info

**PUT** `/resume/contact`

**Auth:** Required

**Body:**

```typescript
{
  web?: string;
  linkedin?: string;
  telegram?: string;
  github?: string;
  x?: string;
  ig?: string;
  phone?: string;
}
```

**Response:**

```typescript
{
  // Updated resume object
}
```

---

### Add/Update Experience

**PUT** `/resume/experience`

**Auth:** Required

**Body:**

```typescript
{
  _id?: string; // if updating existing entry
  title: string;
  company: string;
  location?: string;
  start: number; // unix timestamp
  end?: number; // unix timestamp
  current?: boolean; // true if still working here
  desc?: string;
}
```

**Response:**

```typescript
{
  // Updated resume object
}
```

**Notes:**

- If `_id` is provided, updates existing entry
- If no `_id`, creates new entry
- If `current` is true, `end` can be omitted

---

### Delete Experience

**DELETE** `/resume/experience/:index`

**Auth:** Required

**Params:**

- `index` (number): 1-based index of experience entry to delete

**Response:**

```typescript
{
  // Updated resume object
}
```

---

### Add/Update Education

**PUT** `/resume/education`

**Auth:** Required

**Body:**

```typescript
{
  _id?: string; // if updating existing entry
  school: string;
  degree: string;
  field: string;
  start: number; // unix timestamp
  end?: number; // unix timestamp
  grade?: string;
  desc?: string;
}
```

**Response:**

```typescript
{
  // Updated resume object
}
```

---

### Delete Education

**DELETE** `/resume/education/:index`

**Auth:** Required

**Params:**

- `index` (number): 1-based index of education entry to delete

**Response:**

```typescript
{
  // Updated resume object
}
```

---

### Update Skills

**PUT** `/resume/skills`

**Auth:** Required

**Body:**

```typescript
{
  skills: string[]; // e.g., ["TypeScript", "Node.js", "MongoDB"]
  langs: string[]; // e.g., ["English", "Uzbek", "Russian"]
  interests: string[]; // e.g., ["Open source", "AI/ML"]
}
```

**Response:**

```typescript
{
  // Updated resume object
}
```

**Notes:**

- All three arrays are required
- Empty arrays are valid

---

### Update Job Preferences

**PUT** `/resume/jobpref`

**Auth:** Required

**Body:**

```typescript
{
  jobtype?: number; // 1=fulltime, 2=parttime, 3=internship, 4=contract
  field?: number[]; // array of field IDs
  location?: number[]; // array of region IDs
  min?: number; // minimum salary
  max?: number; // maximum salary
  remote?: boolean;
}
```

**Response:**

```typescript
{
  // Updated resume object
}
```

---

## Job Search & Discovery

### Search Jobs

**GET** `/jobs/search`

**Auth:** Not required

**Query Parameters:**

```typescript
{
  field?: number;
  type?: number; // 1=fulltime, 2=parttime, 3=contract, 4=internship
  location?: number; // 1=onsite, 2=hybrid, 3=remote
  region?: number;
  experienceLevel?: number; // 1=junior, 2=mid, 3=senior
  salaryMin?: number;
  salaryMax?: number;
  search?: string; // text search in title/description
  page?: number; // default: 1
  limit?: number; // default: 20
}
```

**Response:**

```typescript
{
  jobs: Job[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}
```

---

### Get Job Details

**GET** `/jobs/:id`

**Auth:** Not required

**Params:**

- `id` (string): Job post ID

**Response:**

```typescript
{
  _id: string;
  BID: {
    _id: string;
    name: string;
    logo?: string;
    industry?: number;
    size?: number;
    contact?: ContactInfo;
    bio?: string;
  };
  createdBy: string;
  title: string;
  description: string;
  requirements?: string;
  benefits?: string;
  type: number; // 1=fulltime, 2=parttime, 3=contract, 4=internship
  location: number; // 1=onsite, 2=hybrid, 3=remote
  region?: number;
  address?: string;
  salary: {
    min?: number;
    max?: number;
    visible: boolean;
  };
  field?: number;
  experienceLevel?: number;
  questions?: Question[];
  views: number;
  applications: number;
  status: number; // 1=draft, 2=active, 3=paused, 4=closed
  publishedAt?: number;
  expiresAt?: number;
  createdAt: number;
}
```

---

### Get Recommended Jobs

**GET** `/jobs/recommended`

**Auth:** Required

**Query Parameters:**

```typescript
{
  limit?: number; // default: 20
}
```

**Response:**

```typescript
Job[] // Array of jobs matching user preferences
```

**Notes:**

- Based on user's job preferences in resume
- If no preferences set, returns recent jobs

---

### Get Similar Jobs

**GET** `/jobs/:id/similar`

**Auth:** Not required

**Params:**

- `id` (string): Job post ID to find similar jobs for

**Query Parameters:**

```typescript
{
  limit?: number; // default: 5
}
```

**Response:**

```typescript
Job[] // Array of similar jobs
```

---

### Save Job

**POST** `/jobs/:id/save`

**Auth:** Required

**Params:**

- `id` (string): Job post ID

**Response:**

```typescript
{
} // Empty success response
```

**Error:**

```typescript
{
  error: "Already saved" | "Job not found";
}
```

---

### Unsave Job

**DELETE** `/jobs/:id/save`

**Auth:** Required

**Params:**

- `id` (string): Job post ID

**Response:**

```typescript
{
} // Empty success response
```

---

### Get Saved Jobs

**GET** `/jobs/saved`

**Auth:** Required

**Query Parameters:**

```typescript
{
  page?: number; // default: 1
  limit?: number; // default: 20
}
```

**Response:**

```typescript
{
  jobs: Job[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}
```

---

## Job Application

### Apply to Job

**POST** `/applications/:postId`

**Auth:** Required

**Params:**

- `postId` (string): Job post ID

**Body:**

```typescript
{
  answers?: Array<{
    question: string;
    answer: string | boolean | string[];
  }>;
}
```

**Response:**

```typescript
{
  _id: string;
  PID: string; // Post ID
  BID: string; // Business ID
  RID: string; // Resume ID
  currentStage: number; // 1=applied
  stageHistory: Array<{
    stage: number;
    movedAt: number;
    movedBy?: string;
  }>;
  answers?: Answer[];
  createdAt: number;
}
```

**Error:**

```typescript
{
  error: "Already applied" | "Job not available" | "Resume not found";
}
```

---

### Get Applications

**GET** `/applications`

**Auth:** Required

**Query Parameters:**

```typescript
{
  stage?: number; // filter by stage: 1=applied, 2=screening, 3=interview, 4=offer, 5=hired, 6=rejected
  page?: number; // default: 1
  limit?: number; // default: 20
}
```

**Response:**

```typescript
{
  applications: Array<{
    _id: string;
    PID: {
      _id: string;
      title: string;
      expiresAt?: number;
    };
    BID: {
      _id: string;
      name: string;
      logo?: string;
    };
    RID: string;
    currentStage: number;
    stageHistory: StageHistory[];
    notes?: Note[];
    tags?: string[];
    rating?: number;
    createdAt: number;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  }
}
```

---

### Get Application Details

**GET** `/applications/:id`

**Auth:** Required

**Params:**

- `id` (string): Application ID

**Response:**

```typescript
{
  _id: string;
  PID: Job; // Full job object
  BID: {
    _id: string;
    name: string;
    logo?: string;
    industry?: number;
    contact?: ContactInfo;
  };
  RID: string;
  currentStage: number;
  stageHistory: StageHistory[];
  notes?: Note[];
  tags?: string[];
  rating?: number;
  answers?: Answer[];
  interviews?: string[]; // Interview IDs
  createdAt: number;
  updatedAt?: number;
}
```

---

### Withdraw Application

**DELETE** `/applications/:id`

**Auth:** Required

**Params:**

- `id` (string): Application ID

**Response:**

```typescript
{
} // Empty success response
```

**Error:**

```typescript
{
  error: "Cannot withdraw at this stage" | "Application not found";
}
```

**Notes:**

- Cannot withdraw if stage is 5 (hired) or 6 (rejected)

---

## Company Discovery

### Search Companies

**GET** `/companies/search`

**Auth:** Not required

**Query Parameters:**

```typescript
{
  search?: string; // search in name and bio
  industry?: number;
  region?: number;
  size?: number;
  page?: number; // default: 1
  limit?: number; // default: 20
}
```

**Response:**

```typescript
{
  companies: Array<{
    _id: string;
    name: string;
    logo?: string;
    industry?: number;
    region?: number;
    size?: number;
    bio?: string;
    stats?: {
      activeJobs: number;
      totalApplicants: number;
      totalHires: number;
    };
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  }
}
```

---

### Get Company Profile

**GET** `/companies/:id`

**Auth:** Not required

**Params:**

- `id` (string): Company ID or TIN (tax identification number)

**Response:**

```typescript
{
  company: {
    _id: string;
    name: string;
    tin: string;
    registration?: string;
    registeredAt?: number;
    region?: number;
    address?: string;
    industry?: number;
    contact?: {
      website?: string;
      phone?: string;
      telegram?: string;
      instagram?: string;
    };
    logo?: string;
    bg?: string;
    size?: number;
    bio?: string;
    status: number;
    stats?: {
      activeJobs: number;
      totalApplicants: number;
      totalHires: number;
    };
    createdAt: number;
  };
  jobs: Job[]; // Recent active jobs (max 10)
}
```

---

### Get Company Jobs

**GET** `/companies/:id/jobs`

**Auth:** Not required

**Params:**

- `id` (string): Company ID

**Query Parameters:**

```typescript
{
  page?: number; // default: 1
  limit?: number; // default: 20
}
```

**Response:**

```typescript
{
  jobs: Job[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}
```

---

## Notifications

### Get Notifications

**GET** `/notifications`

**Auth:** Required

**Query Parameters:**

```typescript
{
  unread?: boolean; // if true, only return unread notifications
  page?: number; // default: 1
  limit?: number; // default: 20
}
```

**Response:**

```typescript
{
  notifications: Array<{
    _id: string;
    RID: string; // Recipient ID
    RT: string; // Recipient Type ("Client")
    type: number; // notification type
    title: string;
    message: string;
    data?: any; // additional data (application ID, job ID, etc.)
    read: boolean;
    readAt?: number;
    createdAt: number;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  }
}
```

---

### Mark Notifications as Read

**PUT** `/notifications/read`

**Auth:** Required

**Body:**

```typescript
{
  ids?: string[]; // specific notification IDs to mark as read
  // if empty or not provided, marks ALL as read
}
```

**Response:**

```typescript
{
} // Empty success response
```

---

### Get Unread Count

**GET** `/notifications/unread/count`

**Auth:** Required

**Response:**

```typescript
{
  count: number;
}
```

---

## Data Models

### ExperienceEntry

```typescript
{
  _id?: string;
  title: string;
  company: string;
  location?: string;
  start: number; // unix timestamp
  end?: number; // unix timestamp
  current?: boolean;
  desc?: string;
}
```

### EducationEntry

```typescript
{
  _id?: string;
  school: string;
  degree: string;
  field: string;
  start: number; // unix timestamp
  end?: number; // unix timestamp
  grade?: string;
  desc?: string;
}
```

### JobPreferences

```typescript
{
  jobtype?: number; // 1=fulltime, 2=parttime, 3=internship, 4=contract
  field?: number[]; // array of field IDs
  location?: number[]; // array of region IDs
  min?: number; // minimum salary
  max?: number; // maximum salary
  remote?: boolean;
}
```

### Question

```typescript
{
  question: string;
  required: boolean;
  type: number; // 1=text, 2=yes_no, 3=multiple_choice
  options?: string[]; // for multiple choice
}
```

### Answer

```typescript
{
  question: string;
  answer: string | boolean | string[];
}
```

### StageHistory

```typescript
{
  stage: number; // 1-6
  movedAt: number;
  movedBy?: string; // Staff ID who moved the application
}
```

### Note

```typescript
{
  text: string;
  addedBy: string; // Staff ID
  addedAt: number;
}
```

---

## Common Enums

### Job Type

```typescript
1 = Full - time;
2 = Part - time;
3 = Contract;
4 = Internship;
```

### Location Type

```typescript
1 = On - site;
2 = Hybrid;
3 = Remote;
```

### Experience Level

```typescript
1 = Junior;
2 = Mid - level;
3 = Senior;
```

### Application Stage

```typescript
1 = Applied;
2 = Screening;
3 = Interview;
4 = Offer;
5 = Hired;
6 = Rejected / Withdrawn;
```

### Job Status

```typescript
1 = Draft;
2 = Active(Published);
3 = Paused;
4 = Closed;
```

### Client Status

```typescript
1 = Not verified
2 = Verified
3 = Suspended
4 = Deleted
```

### Employment Status (Resume)

```typescript
1 = Employed
2 = Searching while employed
3 = Unemployed
```

### Uzbekistan Regions

```typescript
1 = Tashkent City
2 = Tashkent Region
3 = Andijan
4 = Bukhara
5 = Fergana
6 = Jizzakh
7 = Namangan
8 = Navoiy
9 = Kashkadarya
10 = Samarkand
11 = Sirdaryo
12 = Surkhandarya
13 = Khorezm
14 = Karakalpakstan
```

---

## Error Handling

All endpoints return errors in this format:

```typescript
{
  error: string; // Human-readable error message
}
```

**Common HTTP Status Codes:**

- `200 OK`: Success
- `201 Created`: Resource created successfully
- `400 Bad Request`: Invalid input or business logic error
- `401 Unauthorized`: Missing or invalid authentication token
- `404 Not Found`: Resource not found
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Server error

---

## Rate Limits

Public endpoints (no auth required):

- `/jobs/search`: 30 requests per minute
- `/jobs/:id`: 60 requests per minute
- `/jobs/:id/similar`: 30 requests per minute
- `/companies/search`: 30 requests per minute
- `/companies/:id`: 60 requests per minute
- `/companies/:id/jobs`: 30 requests per minute

Authenticated endpoints generally have higher limits but may vary.

---

## Best Practices

1. **Timestamps**: All timestamps are Unix timestamps (milliseconds since epoch)
2. **Pagination**: Always handle pagination for list endpoints
3. **Optional Fields**: Check for existence before using (use optional chaining `?.`)
4. **Error Handling**: Always handle errors gracefully
5. **Loading States**: Show loading indicators during API calls
6. **Caching**: Consider caching job listings and company profiles
7. **Debouncing**: Debounce search inputs to reduce API calls
8. **Optimistic Updates**: Update UI optimistically for better UX (e.g., saving jobs)

---

## Examples

### TypeScript API Client Example

```typescript
// Simple API client
class ClientAPI {
  private baseURL = "/api/client";
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<T> {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...options.headers,
    };

    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Request failed");
    }

    return response.json();
  }

  // Profile
  async getProfile() {
    return this.request("/profile");
  }

  async updateBasics(data: any) {
    return this.request("/resume/basics", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  // Jobs
  async searchJobs(filters: any) {
    const params = new URLSearchParams(
      Object.entries(filters).filter(([, v]) => v != null),
    );
    return this.request(`/jobs/search?${params}`);
  }

  async getJobDetails(id: string) {
    return this.request(`/jobs/${id}`);
  }

  async saveJob(id: string) {
    return this.request(`/jobs/${id}/save`, { method: "POST" });
  }

  // Applications
  async applyToJob(postId: string, answers?: any[]) {
    return this.request(`/applications/${postId}`, {
      method: "POST",
      body: JSON.stringify({ answers }),
    });
  }

  async getApplications(filters?: { stage?: number; page?: number }) {
    const params = new URLSearchParams(
      Object.entries(filters || {}).filter(([, v]) => v != null),
    );
    return this.request(`/applications?${params}`);
  }
}

// Usage
const api = new ClientAPI();
api.setToken("your-jwt-token");

// Get profile
const profile = await api.getProfile();

// Search jobs
const jobs = await api.searchJobs({
  field: 1,
  type: 1,
  location: 3,
  salaryMin: 1000000,
});

// Apply to job
await api.applyToJob("job-id-here", [
  { question: "Years of experience?", answer: "3" },
]);
```

---

## Support

If you need help:

1. Check this documentation first
2. Review the TypeScript types in the codebase
3. Contact the backend team

**Last Updated:** February 2026
