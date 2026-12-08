# Complete API Documentation

## Base URLs

```
Client Routes:    /v1/client
Staff Routes:     /v1/staff
Admin Routes:     /v1/admin
```

## Authentication

All routes require authentication. Include headers/cookies based on platform:

**Mobile:**

```json
{
  "Content-Type": "application/json",
  "mobile": "true",
  "deviceid": "your-uuid",
  "access": "your-access-token"
}
```

**Web:**

```json
{
  "Content-Type": "application/json"
}
// Cookies (Access, Refresh) sent automatically
```

---

# 📱 CLIENT ROUTES

All routes prefixed with `/v1/client`

## Profile Management

### GET /profile

Get current user profile

**Response:**

```json
{
  "data": {
    "client": {
      "_id": "...",
      "username": "johndoe",
      "phone": "+998901234567",
      "email": "john@example.com",
      "status": 2,
      "createdAt": 1706774400000
    }
  }
}
```

### PUT /profile

Update profile

**Body:**

```json
{
  "email": "newemail@example.com"
}
```

---

## Resume Management

### GET /resume

Get user's resume

**Response:**

```json
{
  "data": {
    "resume": {
      "_id": "...",
      "CID": "...",
      "firstname": "John",
      "lastname": "Doe",
      "bio": "...",
      "experience": [...],
      "education": [...],
      "skills": ["JavaScript", "TypeScript"],
      "profileCompletion": 85
    }
  }
}
```

### PUT /resume

Update resume

**Body:**

```json
{
  "firstname": "John",
  "lastname": "Doe",
  "bio": "Software engineer with 5 years experience",
  "experience": [
    {
      "title": "Senior Developer",
      "company": "Tech Corp",
      "start": 1609459200000,
      "end": 1706774400000,
      "current": false,
      "desc": "Led development team"
    }
  ],
  "education": [...],
  "skills": ["JavaScript", "TypeScript", "React"],
  "jobpref": {
    "jobtype": 1,
    "field": [1, 2],
    "location": [1],
    "min": 3000000,
    "max": 5000000,
    "remote": true
  }
}
```

---

## Job Search

### GET /jobs/search

Search jobs with filters

**Query Parameters:**

- `field` (number): Job field/industry
- `type` (number): Job type (1-fulltime, 2-parttime, etc)
- `region` (number): Region ID
- `experienceLevel` (number): Experience level required
- `minSalary` (number): Minimum salary
- `maxSalary` (number): Maximum salary
- `page` (number): Page number (default: 1)
- `limit` (number): Results per page (default: 20)

**Example:**

```
GET /v1/client/jobs/search?field=1&type=1&region=1&page=1&limit=20
```

**Response:**

```json
{
  "data": {
    "jobs": [
      {
        "_id": "...",
        "title": "Senior Backend Developer",
        "companyName": "Tech Corp",
        "companyLogo": "https://...",
        "field": 1,
        "type": 1,
        "region": 1,
        "salary": {
          "min": 3000000,
          "max": 5000000,
          "visible": true
        },
        "experienceLevel": 3,
        "createdAt": 1706774400000
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8
    }
  }
}
```

### GET /jobs/:id

Get job details

**Response:**

```json
{
  "data": {
    "job": {
      "_id": "...",
      "title": "Senior Backend Developer",
      "description": "Full job description...",
      "requirements": "5+ years experience...",
      "benefits": "Health insurance...",
      "type": 1,
      "location": 1,
      "region": 1,
      "salary": {...},
      "questions": [
        {
          "question": "Why do you want this job?",
          "required": true,
          "type": 1
        }
      ],
      "views": 150,
      "applications": 25
    }
  }
}
```

---

## Applications

### POST /jobs/:id/apply

Apply to a job

**Body:**

```json
{
  "answers": [
    {
      "question": "Why do you want this job?",
      "answer": "Because I'm passionate about..."
    }
  ]
}
```

**Response:**

```json
{}
```

### GET /applications

Get my applications

**Query Parameters:**

- `page` (number): Page number
- `limit` (number): Results per page

**Response:**

```json
{
  "data": {
    "applications": [
      {
        "_id": "...",
        "PID": {
          "title": "Senior Backend Developer",
          "companyName": "Tech Corp",
          "status": 2
        },
        "currentStage": 2,
        "stageHistory": [
          { "stage": 1, "movedAt": 1706774400000 },
          { "stage": 2, "movedAt": 1706860800000 }
        ],
        "createdAt": 1706774400000
      }
    ],
    "pagination": {...}
  }
}
```

### GET /applications/:id

Get application details

**Response:**

```json
{
  "data": {
    "application": {
      "_id": "...",
      "PID": {...},
      "currentStage": 2,
      "notes": [
        {
          "text": "Strong candidate",
          "addedBy": "...",
          "addedAt": 1706774400000
        }
      ],
      "rating": 4,
      "interviews": [...]
    }
  }
}
```

---

## Saved Jobs

### POST /jobs/:id/save

Save a job

### DELETE /jobs/:id/save

Unsave a job

### GET /jobs/saved

Get saved jobs

**Query Parameters:**

- `page`, `limit`

**Response:**

```json
{
  "data": {
    "jobs": [...],
    "pagination": {...}
  }
}
```

---

## Messaging

### GET /conversations

Get all conversations

**Response:**

```json
{
  "data": {
    "conversations": [
      {
        "_id": "...",
        "type": 2,
        "AID": "...",
        "title": "Application: Senior Backend Developer",
        "lastMessage": {
          "text": "Thank you for applying",
          "sentAt": 1706774400000
        },
        "updatedAt": 1706774400000
      }
    ]
  }
}
```

### GET /conversations/:id/messages

Get messages in conversation

**Query Parameters:**

- `page`, `limit`

**Response:**

```json
{
  "data": {
    "messages": [
      {
        "_id": "...",
        "senderId": "...",
        "senderType": "Staff",
        "text": "Thank you for applying",
        "messageType": 1,
        "createdAt": 1706774400000,
        "readBy": [...]
      }
    ]
  }
}
```

### POST /conversations/:id/messages

Send a message

**Body:**

```json
{
  "text": "Thank you, I'm very interested!"
}
```

### POST /conversations/:id/read

Mark messages as read

---

## Notifications

### GET /notifications

Get notifications

**Query Parameters:**

- `page`, `limit`

**Response:**

```json
{
  "data": {
    "notifications": [
      {
        "_id": "...",
        "type": 2,
        "title": "Application Update",
        "body": "Your application status has been updated",
        "read": false,
        "deepLink": {
          "type": 2,
          "applicantId": "..."
        },
        "createdAt": 1706774400000
      }
    ],
    "unreadCount": 5,
    "pagination": {...}
  }
}
```

### POST /notifications/:id/read

Mark notification as read

### POST /notifications/read-all

Mark all notifications as read

---

# 💼 STAFF ROUTES

All routes prefixed with `/v1/staff`

## Dashboard

### GET /dashboard

Get business dashboard

**Response:**

```json
{
  "data": {
    "business": {
      "_id": "...",
      "name": "Tech Corp",
      "tin": "123456789",
      "status": 2,
      "stats": {
        "posts": 25,
        "views": 1500,
        "applicants": 150,
        "hires": 10
      }
    },
    "stats": {
      "activeJobs": 5,
      "totalApplicants": 150
    },
    "recentApplications": [...]
  }
}
```

### PUT /business

Update business info

**Body:**

```json
{
  "name": "Tech Corp LLC",
  "address": "Tashkent, Uzbekistan",
  "bio": "Leading tech company...",
  "contact": {
    "website": "https://techcorp.uz",
    "phone": "+998711234567"
  },
  "logo": "https://...",
  "size": 50
}
```

---

## Job Posts

### POST /jobs

Create job post

**Body:**

```json
{
  "title": "Senior Backend Developer",
  "description": "We are looking for...",
  "requirements": "5+ years experience...",
  "benefits": "Health insurance...",
  "type": 1,
  "location": 1,
  "region": 1,
  "address": "Tashkent, Mirzo Ulugbek",
  "salary": {
    "min": 3000000,
    "max": 5000000,
    "visible": true
  },
  "field": 1,
  "experienceLevel": 3,
  "educationLevel": 2,
  "questions": [
    {
      "question": "Why do you want this job?",
      "required": true,
      "type": 1
    }
  ],
  "deadline": 1709452800000
}
```

**Response:**

```json
{
  "data": {
    "post": {
      "_id": "...",
      "title": "...",
      "status": 1
    }
  }
}
```

### GET /jobs

Get business job posts

**Query Parameters:**

- `status` (number): Filter by status (1-draft, 2-active, 3-paused, 4-closed)
- `page`, `limit`

### PUT /jobs/:id

Update job post

### POST /jobs/:id/publish

Publish draft job

### POST /jobs/:id/close

Close active job

### DELETE /jobs/:id

Delete draft job

---

## Applicants

### GET /applicants

Get applicants

**Query Parameters:**

- `jobId` (string): Filter by job
- `stage` (number): Filter by stage
- `page`, `limit`

**Response:**

```json
{
  "data": {
    "applicants": [
      {
        "_id": "...",
        "CID": {
          "username": "johndoe"
        },
        "RID": {
          "firstname": "John",
          "lastname": "Doe",
          "experience": [...],
          "skills": [...]
        },
        "PID": {
          "title": "Senior Backend Developer"
        },
        "currentStage": 2,
        "rating": 4,
        "createdAt": 1706774400000
      }
    ],
    "pagination": {...}
  }
}
```

### GET /applicants/:id

Get applicant details

### POST /applicants/:id/stage

Move applicant to different stage

**Body:**

```json
{
  "stage": 3
}
```

### POST /applicants/:id/notes

Add note to applicant

**Body:**

```json
{
  "note": "Strong technical skills, good communication"
}
```

### POST /applicants/:id/rating

Rate applicant

**Body:**

```json
{
  "rating": 4
}
```

---

## Interviews

### POST /interviews

Schedule interview

**Body:**

```json
{
  "applicantId": "...",
  "postId": "...",
  "title": "Technical Interview",
  "type": 2,
  "scheduledAt": 1709452800000,
  "duration": 60,
  "location": "https://meet.google.com/...",
  "interviewers": ["staff_id_1", "staff_id_2"]
}
```

### GET /interviews

Get interviews

**Query Parameters:**

- `status` (number): Filter by status
- `upcoming` (boolean): Only upcoming interviews

### PUT /interviews/:id/status

Update interview status

**Body:**

```json
{
  "status": 2
}
```

### POST /interviews/:id/feedback

Add interview feedback

**Body:**

```json
{
  "rating": 4,
  "notes": "Strong technical skills",
  "recommend": true
}
```

---

## Team Management

### GET /team

Get team members

**Response:**

```json
{
  "data": {
    "staff": [
      {
        "_id": "...",
        "name": "John Doe",
        "email": "john@techcorp.uz",
        "role": 1,
        "permissions": {
          "manageJobs": true,
          "manageApplicants": true,
          "manageTeam": true,
          "manageBilling": true
        },
        "status": 1
      }
    ]
  }
}
```

### PUT /team/:id/permissions

Update staff permissions

**Body:**

```json
{
  "manageJobs": true,
  "manageApplicants": true,
  "manageTeam": false,
  "manageBilling": false
}
```

### DELETE /team/:id

Remove team member

---

## Messaging

### GET /conversations

Get business conversations

### POST /conversations/:id/messages

Send message to applicant

**Body:**

```json
{
  "text": "Thank you for applying. We'd like to schedule an interview."
}
```

---

## Analytics

### GET /analytics

Get business analytics

**Response:**

```json
{
  "data": {
    "totalPosts": 25,
    "activePosts": 5,
    "totalApplicants": 150,
    "applicantsByStage": [
      { "_id": 1, "count": 50 },
      { "_id": 2, "count": 30 }
    ],
    "recentApplications": 15
  }
}
```

---

# 👨‍💼 ADMIN ROUTES

All routes prefixed with `/v1/admin`

## Dashboard

### GET /dashboard

Get admin dashboard

**Response:**

```json
{
  "data": {
    "stats": {
      "totalClients": 5000,
      "totalBusinesses": 250,
      "pendingBusinesses": 15,
      "activeJobs": 120,
      "pendingReports": 8
    },
    "recentClients": [...],
    "recentBusinesses": [...]
  }
}
```

---

## Business Management

### GET /businesses/pending

Get businesses pending verification

**Query Parameters:**

- `page`, `limit`

### GET /businesses/search

Search businesses

**Query Parameters:**

- `q` (string): Search query
- `status` (number): Filter by status
- `page`, `limit`

### POST /businesses/:id/verify

Verify business

### POST /businesses/:id/reject

Reject business

**Body:**

```json
{
  "reason": "Invalid TIN number"
}
```

### POST /businesses/:id/suspend

Suspend business

**Body:**

```json
{
  "reason": "Fraudulent activity detected"
}
```

---

## Client Management

### GET /clients/search

Search clients

**Query Parameters:**

- `q` (string): Search query (username, phone, email)
- `status` (number): Filter by status
- `page`, `limit`

### POST /clients/:id/suspend

Suspend client

**Body:**

```json
{
  "reason": "Spam behavior"
}
```

### POST /clients/:id/unsuspend

Unsuspend client

---

## Job Post Moderation

### GET /jobs/search

Search job posts

**Query Parameters:**

- `q` (string): Search query
- `status` (number): Filter by status
- `page`, `limit`

### POST /jobs/:id/remove

Remove job post

**Body:**

```json
{
  "reason": "Violates content policy"
}
```

---

## Report Management

### GET /reports

Get reports

**Query Parameters:**

- `status` (number): Filter by status (1-pending, 3-resolved, 4-dismissed)
- `type` (number): Filter by target type
- `page`, `limit`

**Response:**

```json
{
  "data": {
    "reports": [
      {
        "_id": "...",
        "TID": "...",
        "TT": 1,
        "reporter": "...",
        "category": 1,
        "reason": "This job post is fake",
        "status": 1,
        "createdAt": 1706774400000
      }
    ],
    "pagination": {...}
  }
}
```

### POST /reports/:id/review

Review and take action on report

**Body:**

```json
{
  "action": 3,
  "notes": "Content removed for policy violation"
}
```

**Actions:**

- 1: No action taken
- 2: Warning issued
- 3: Content removed
- 4: User suspended
- 5: User banned

### POST /reports/:id/dismiss

Dismiss report

**Body:**

```json
{
  "notes": "Report is invalid, no violation found"
}
```

---

## Analytics

### GET /analytics

Get platform analytics

**Response:**

```json
{
  "data": {
    "users": {
      "total": 5000,
      "newLast30Days": 250,
      "newLast7Days": 45
    },
    "businesses": {
      "total": 250,
      "verified": 230
    },
    "jobs": {
      "total": 500,
      "active": 120,
      "newLast30Days": 80
    }
  }
}
```

---

## Common Status Codes

- `200` - Success
- `400` - Bad Request (validation error)
- `401` - Unauthorized (no token or expired)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

---

## Error Response Format

```json
{
  "error": "Error message here"
}
```

---

## Pagination Format

All paginated endpoints return:

```json
{
  "data": {
    "items": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8
    }
  }
}
```
