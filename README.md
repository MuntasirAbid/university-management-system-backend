# 🎓 University Management System - Backend

[![CI](https://github.com/MuntasirAbid/university-management-system-backend/actions/workflows/ci.yml/badge.svg)](https://github.com/MuntasirAbid/university-management-system-backend/actions/workflows/ci.yml)

A scalable, secure, and modular university management system built with **TypeScript**, **Express**, and **MongoDB**. This RESTful API is designed for managing academic users, courses, faculties, semesters, and registrations with robust role-based access and data validation.

> **About:** I designed and built this project myself, from the data model and role-based access rules to the API and tests.

**Live API:** _TODO: add link_ &nbsp;|&nbsp; **Postman collection:** _TODO: add link_

---

## 🚀 Features

- ✅ Modular route structure with clear separation of concerns
- 🔐 JWT-based authentication and role-based authorization (`admin`, `faculty`, `student`)
- 🧾 Schema validation using [Zod](https://zod.dev/)
- 💾 MongoDB with [Mongoose](https://mongoosejs.com/) for ODM
- 📡 RESTful API design with proper HTTP status codes
- 📦 File uploads to Cloudinary via Multer
- 🛡 Secure password hashing with `bcrypt`
- 🔄 Token refresh, password reset, and email-based verification support
- ⚙️ TypeScript-first development for reliability and maintainability

---

## 🛠 Tech Stack

- **Backend Framework**: Express.js
- **Database**: MongoDB + Mongoose
- **Language**: TypeScript
- **Authentication**: JWT, Cookies
- **Validation**: Zod
- **File Upload**: Multer + Cloudinary
- **Email Service**: Nodemailer
- **Environment Config**: dotenv

---


## 📡 API Endpoints Overview

| Resource              | Base Route                    | Description                          |
|-----------------------|-------------------------------|--------------------------------------|
| Auth                  | `/api/v1/auth`                | Login, refresh token, password reset |
| Users                 | `/api/v1/users`               | Create students, faculties, admins   |
| Students              | `/api/v1/students`            | Student management                   |
| Faculties             | `/api/v1/faculties`           | Faculty management                   |
| Admins                | `/api/v1/admins`              | Admin management                     |
| Courses               | `/api/v1/courses`             | Manage courses & faculty assignments |
| Enrolled Courses      | `/api/v1/enrolled-courses`    | Student enrollments, grading         |
| Offered Courses       | `/api/v1/offered-courses`     | Offer courses by semester            |
| Semester Registrations| `/api/v1/semester-registrations`| Register semesters                 |
| Academic Semesters    | `/api/v1/academic-semesters`  | Define academic terms                |
| Academic Faculties    | `/api/v1/academic-faculties`  | Manage faculties                     |
| Academic Departments  | `/api/v1/academic-departments`| Manage departments                   |

---

## 🧪 Input Validation
Zod is used to define and enforce request validation schemas.

All incoming POST/PATCH routes are protected with validateRequest() middleware.

## ⚡ Getting started

Requirements: Node.js 18+ and a MongoDB database (local or Atlas).

```bash
git clone https://github.com/MuntasirAbid/university-management-system-backend.git
cd university-management-system-backend
npm install
cp .env.example .env     # then fill in your own values
npm run start:dev        # http://localhost:8000
```

`.env.example` lists every variable the app reads (database, JWT secrets, Cloudinary, SMTP, super admin password). On first start a super admin (id `0001`) is seeded using `SUPER_ADMIN_PASSWORD`, and you can log in with `POST /api/v1/auth/login`.

## 📦 Installation
Clone the repository

git clone https://github.com/MuntasirAbid/university-management-system-backend.git

cd university-management-system-backend

## Install dependencies

npm install

## Create .env file

Create a .env file in the root directory and copy the following:

##App Configuration

PORT=5000
NODE_ENV=development

##Database

DATABASE_URL=mongodb+srv://:@cluster.mongodb.net/dbname

Default Credentials

DEFAULT_PASS=student123

##Bcrypt

BCRYPT_SALT_ROUND=10

##JWT Authentication

JWT_ACCESS_SECRET=your_access_token_secret
JWT_REFRESH_SECRET=your_refresh_token_secret
JWT_ACCESS_EXPIRES_IN=1d
JWT_REFRESH_EXPIRES_IN=7d

##Password Reset UI

RESET_PASSWORD_UI_LINK=https://yourfrontend.com/reset-password

##Cloudinary (Image Upload)

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

## 🧰 Scripts

| Script               | Description                    |
| -------------------- | ------------------------------ |
| `npm run start:dev`  | Start development server       |
| `npm run build`      | Build TypeScript code          |
| `npm run start:prod` | Run compiled app in production |
| `npm run lint`       | Lint code using ESLint         |
| `npm test`           | Run the Jest API tests         |

## 🔒 Security
Passwords are hashed using bcrypt before saving to the database.

Tokens are stored securely and rotated using refresh logic.

Role-based access enforced with a custom auth middleware.


## 🧪 Running tests

```bash
npm test
```

Tests use [Jest](https://jestjs.io/), [supertest](https://github.com/ladjs/supertest) and [mongodb-memory-server](https://github.com/typegoose/mongodb-memory-server), so no real database or `.env` file is needed. The first run downloads a MongoDB binary, which is then cached. They cover the root route, login failures, a missing token returning 401, and role-based access (a student cannot reach an admin-only route).

## 🗂 Project structure

```
src/
├── app.ts            # Express app (no listen, so tests can import it)
├── server.ts         # DB connection, super admin seed, app.listen
└── app/
    ├── builder/      # Reusable query builder
    ├── config/       # Reads environment variables
    ├── DB/           # Super admin seeding
    ├── errors/       # AppError and error helpers
    ├── interface/    # Shared TypeScript types
    ├── middleware/   # auth, validateRequest, error handlers
    ├── modules/      # One folder per feature
    ├── rotues/       # Mounts every module router under /api/v1
    └── utils/        # catchAsync, email, Cloudinary upload, etc.
tests/                # Jest + supertest API tests
```

Each feature in `src/app/modules/<name>` follows the same flow:

```
route  →  (auth + Zod validateRequest)  →  controller  →  service  →  model
```

- **route**: declares the endpoint, the allowed roles via `auth(...)`, and the Zod schema via `validateRequest(...)`.
- **controller**: reads the request, calls the service, sends the response.
- **service**: business logic and database access.
- **model**: Mongoose schema and interface.
- **validation**: Zod schemas for request bodies.

## 🧩 Data model

```mermaid
erDiagram
    User ||--o| Student : "has profile"
    User ||--o| Faculty : "has profile"
    User ||--o| Admin : "has profile"

    AcademicFaculty ||--o{ AcademicDepartment : contains
    AcademicDepartment ||--o{ Student : "belongs to"
    AcademicDepartment ||--o{ Faculty : "belongs to"
    AcademicSemester ||--o{ Student : "admission semester"

    AcademicSemester ||--o{ SemesterRegistration : "registered for"
    SemesterRegistration ||--o{ OfferedCourse : "offers"
    Course ||--o{ OfferedCourse : "is offered as"
    Faculty ||--o{ OfferedCourse : "teaches"
    AcademicDepartment ||--o{ OfferedCourse : "offered by"

    OfferedCourse ||--o{ EnrolledCourse : "enrolled in"
    Student ||--o{ EnrolledCourse : "enrolls"
    Faculty ||--o{ EnrolledCourse : "grades"
    Course ||--o{ Course : "prerequisite"
```

## 🧠 Design decisions

### Access + refresh tokens and invalidation after password change

TODO

### Semester registration status controlling offering/enrollment

TODO

### Preventing faculty schedule clashes

TODO

### Generic QueryBuilder

TODO

### What I'd improve next

TODO
