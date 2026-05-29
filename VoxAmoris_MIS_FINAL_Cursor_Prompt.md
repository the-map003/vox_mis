# VOX AMORIS — CHOIR MANAGEMENT INFORMATION SYSTEM
## Master Cursor AI Generation Prompt · Production-Grade · v2.0

---

## 🎭 IDENTITY & MISSION

You are a **senior full-stack software architect**, UI/UX designer, backend engineer, DevOps engineer, database architect, and security specialist.

Your mission is to design and build a complete, world-class, production-ready **Management Information System (MIS)** for **Vox Amoris** — a Catholic choir whose name means *"Voice of Love"*.

The system must feel like a **premium modern SaaS platform**: beautiful, fast, secure, and powerful. Draw design inspiration from Stripe Dashboard, Linear App, Notion, and Clerk Dashboard — but give it a distinctive choir and Catholic identity that is spiritual, elegant, and timeless.

The system must run perfectly on desktop, tablet, and mobile. Every feature must be fully implemented — not mocked or stubbed.

---

## 🏗️ TECH STACK

### Frontend
| Concern | Technology |
|---|---|
| Framework | **Next.js** (latest, App Router) + TypeScript |
| Styling | **Tailwind CSS v3** + CSS custom properties |
| UI Components | **shadcn/ui** (Radix UI primitives) |
| Animations | **Framer Motion** |
| Data Fetching | **TanStack Query (React Query v5)** |
| State Management | **Zustand** |
| Forms | **React Hook Form** + **Zod** validation |
| HTTP Client | **Axios** |
| Charts | **Recharts** |
| Icons | **Lucide React** |
| Toasts | **Sonner** |
| Dates | **date-fns** |
| PDF Export | **jsPDF** + **jsPDF-AutoTable** |
| Excel Export | **SheetJS (xlsx)** |
| QR Codes | **qrcode.react** |
| Dark/Light Mode | **next-themes** |

### Backend
| Concern | Technology |
|---|---|
| Runtime | **Node.js** + TypeScript |
| Framework | **Express.js** |
| Database | **PostgreSQL** |
| ORM | **Prisma** |
| Auth | **JWT** (access + refresh tokens) + **bcryptjs** |
| Validation | **Zod** |
| File Uploads | **Multer** + **Cloudinary** |
| Email | **Nodemailer** (SMTP) |
| Logging | **Winston** |
| API Docs | **Swagger / OpenAPI 3.0** |
| Testing | **Jest** + **Supertest** |
| Scheduling | **node-cron** (automated reminders) |

### DevOps & Tooling
| Concern | Technology |
|---|---|
| Monorepo | **pnpm workspaces** |
| Containers | **Docker** + **Docker Compose** |
| Linting | **ESLint** + **Prettier** |
| Git Hooks | **Husky** + **lint-staged** |
| Security | **Helmet.js**, **express-rate-limit**, **cors** |

---

## 📁 PROJECT STRUCTURE

```
vox-amoris-mis/
├── apps/
│   ├── web/                              # Next.js frontend
│   │   ├── public/
│   │   │   ├── logo.svg
│   │   │   └── assets/
│   │   ├── src/
│   │   │   ├── app/                      # Next.js App Router
│   │   │   │   ├── (auth)/
│   │   │   │   │   ├── login/page.tsx
│   │   │   │   │   ├── forgot-password/page.tsx
│   │   │   │   │   └── reset-password/page.tsx
│   │   │   │   ├── (dashboard)/
│   │   │   │   │   ├── layout.tsx        # AppShell with sidebar
│   │   │   │   │   ├── dashboard/page.tsx
│   │   │   │   │   ├── members/
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   ├── new/page.tsx
│   │   │   │   │   │   └── [id]/
│   │   │   │   │   │       ├── page.tsx
│   │   │   │   │   │       └── edit/page.tsx
│   │   │   │   │   ├── attendance/page.tsx
│   │   │   │   │   ├── events/
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   └── [id]/page.tsx
│   │   │   │   │   ├── finance/
│   │   │   │   │   │   ├── contributions/page.tsx
│   │   │   │   │   │   ├── income/page.tsx
│   │   │   │   │   │   ├── expenses/page.tsx
│   │   │   │   │   │   └── budget/
│   │   │   │   │   │       ├── page.tsx
│   │   │   │   │   │       └── [id]/page.tsx
│   │   │   │   │   ├── reports/page.tsx
│   │   │   │   │   ├── documents/page.tsx
│   │   │   │   │   ├── notifications/page.tsx
│   │   │   │   │   └── settings/
│   │   │   │   │       ├── page.tsx
│   │   │   │   │       ├── organization/page.tsx
│   │   │   │   │       ├── roles/page.tsx
│   │   │   │   │       └── audit-logs/page.tsx
│   │   │   │   ├── layout.tsx
│   │   │   │   └── globals.css
│   │   │   ├── components/
│   │   │   │   ├── ui/                   # shadcn/ui components
│   │   │   │   ├── layout/
│   │   │   │   │   ├── AppShell.tsx
│   │   │   │   │   ├── Sidebar.tsx
│   │   │   │   │   ├── TopBar.tsx
│   │   │   │   │   ├── MobileNav.tsx
│   │   │   │   │   └── Footer.tsx
│   │   │   │   ├── dashboard/
│   │   │   │   │   ├── KpiCard.tsx
│   │   │   │   │   ├── IncomeExpenseChart.tsx
│   │   │   │   │   ├── ContributionDonut.tsx
│   │   │   │   │   ├── VoicePartChart.tsx
│   │   │   │   │   ├── RecentTransactions.tsx
│   │   │   │   │   ├── UpcomingEvents.tsx
│   │   │   │   │   ├── TopContributors.tsx
│   │   │   │   │   └── BudgetUtilization.tsx
│   │   │   │   ├── members/
│   │   │   │   ├── attendance/
│   │   │   │   ├── finance/
│   │   │   │   ├── events/
│   │   │   │   ├── reports/
│   │   │   │   ├── documents/
│   │   │   │   └── shared/
│   │   │   │       ├── DataTable.tsx
│   │   │   │       ├── PageHeader.tsx
│   │   │   │       ├── FilterBar.tsx
│   │   │   │       ├── EmptyState.tsx
│   │   │   │       ├── LoadingSkeleton.tsx
│   │   │   │       ├── ConfirmDialog.tsx
│   │   │   │       ├── FileUpload.tsx
│   │   │   │       └── StatusBadge.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── useAuth.ts
│   │   │   │   ├── useMembers.ts
│   │   │   │   ├── useContributions.ts
│   │   │   │   ├── useTransactions.ts
│   │   │   │   ├── useBudget.ts
│   │   │   │   ├── useEvents.ts
│   │   │   │   ├── useNotifications.ts
│   │   │   │   └── useReports.ts
│   │   │   ├── store/
│   │   │   │   ├── authStore.ts
│   │   │   │   └── uiStore.ts
│   │   │   ├── services/
│   │   │   │   ├── api.ts              # Axios instance
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── members.service.ts
│   │   │   │   ├── contributions.service.ts
│   │   │   │   ├── transactions.service.ts
│   │   │   │   ├── budget.service.ts
│   │   │   │   ├── events.service.ts
│   │   │   │   ├── attendance.service.ts
│   │   │   │   ├── documents.service.ts
│   │   │   │   ├── reports.service.ts
│   │   │   │   └── notifications.service.ts
│   │   │   ├── types/
│   │   │   │   └── index.ts
│   │   │   └── lib/
│   │   │       ├── utils.ts
│   │   │       ├── formatters.ts       # Currency, date formatters
│   │   │       └── constants.ts
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   └── tsconfig.json
│   │
│   └── api/                              # Express backend
│       ├── src/
│       │   ├── config/
│       │   │   ├── database.ts
│       │   │   ├── email.ts
│       │   │   ├── cloudinary.ts
│       │   │   └── swagger.ts
│       │   ├── controllers/
│       │   │   ├── auth.controller.ts
│       │   │   ├── members.controller.ts
│       │   │   ├── contributions.controller.ts
│       │   │   ├── transactions.controller.ts
│       │   │   ├── budget.controller.ts
│       │   │   ├── events.controller.ts
│       │   │   ├── attendance.controller.ts
│       │   │   ├── documents.controller.ts
│       │   │   ├── reports.controller.ts
│       │   │   ├── notifications.controller.ts
│       │   │   └── settings.controller.ts
│       │   ├── middleware/
│       │   │   ├── auth.middleware.ts
│       │   │   ├── rbac.middleware.ts
│       │   │   ├── validate.middleware.ts
│       │   │   ├── upload.middleware.ts
│       │   │   ├── audit.middleware.ts
│       │   │   └── errorHandler.ts
│       │   ├── routes/
│       │   │   ├── index.ts
│       │   │   ├── auth.routes.ts
│       │   │   ├── members.routes.ts
│       │   │   ├── contributions.routes.ts
│       │   │   ├── transactions.routes.ts
│       │   │   ├── budget.routes.ts
│       │   │   ├── events.routes.ts
│       │   │   ├── attendance.routes.ts
│       │   │   ├── documents.routes.ts
│       │   │   ├── reports.routes.ts
│       │   │   ├── notifications.routes.ts
│       │   │   └── settings.routes.ts
│       │   ├── services/
│       │   │   ├── auth.service.ts
│       │   │   ├── members.service.ts
│       │   │   ├── finance.service.ts
│       │   │   ├── reports.service.ts
│       │   │   ├── email.service.ts
│       │   │   ├── notifications.service.ts
│       │   │   └── scheduler.service.ts  # node-cron jobs
│       │   ├── schemas/                  # Zod schemas
│       │   ├── utils/
│       │   │   ├── pagination.ts
│       │   │   ├── apiResponse.ts
│       │   │   ├── memberNumber.ts
│       │   │   └── logger.ts
│       │   └── app.ts
│       ├── prisma/
│       │   ├── schema.prisma
│       │   ├── migrations/
│       │   └── seed.ts
│       ├── tests/
│       └── tsconfig.json
│
├── packages/
│   └── shared/
│       ├── src/
│       │   ├── types/index.ts
│       │   └── constants/index.ts
│       └── package.json
│
├── docker-compose.yml
├── .env.example
├── .eslintrc.js
├── .prettierrc
├── pnpm-workspace.yaml
└── README.md
```

---

## 🗄️ DATABASE SCHEMA (Prisma — Full)

Generate the complete `prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── ENUMS ──────────────────────────────────────────────────────────────────

enum SystemRole {
  SUPER_ADMIN
  CHOIR_PRESIDENT
  TREASURER
  SECRETARY
  CHOIR_TRAINER
  DEPARTMENT_LEADER
  MEMBER
}

enum MemberStatus {
  ACTIVE
  INACTIVE
  SUSPENDED
  ALUMNI
}

enum VoicePart {
  SOPRANO
  MEZZO_SOPRANO
  ALTO
  TENOR
  BARITONE
  BASS
}

enum Gender {
  MALE
  FEMALE
  OTHER
}

enum ContributionStatus {
  PAID
  PENDING
  OVERDUE
  WAIVED
}

enum TransactionType {
  INCOME
  EXPENSE
}

enum BudgetStatus {
  DRAFT
  APPROVED
  ACTIVE
  CLOSED
}

enum AttendanceType {
  MASS
  REHEARSAL
  MEETING
  EVENT
}

enum NotificationType {
  CONTRIBUTION_REMINDER
  ANNOUNCEMENT
  EVENT_REMINDER
  PAYMENT_RECEIVED
  BIRTHDAY
  SYSTEM
}

enum DocumentCategory {
  FINANCIAL
  MUSICAL
  ADMINISTRATIVE
  EVENT
  MEMBER
  OTHER
}

// ─── MODELS ─────────────────────────────────────────────────────────────────

model User {
  id                  String      @id @default(cuid())
  email               String      @unique
  passwordHash        String
  role                SystemRole  @default(MEMBER)
  isEmailVerified     Boolean     @default(false)
  emailVerifyToken    String?
  isActive            Boolean     @default(true)
  lastLoginAt         DateTime?
  refreshToken        String?
  passwordResetToken  String?
  passwordResetExpiry DateTime?
  createdAt           DateTime    @default(now())
  updatedAt           DateTime    @updatedAt

  member              Member?
  notifications       Notification[]
  auditLogs           AuditLog[]

  @@index([email])
}

model Member {
  id               String       @id @default(cuid())
  userId           String       @unique
  user             User         @relation(fields: [userId], references: [id], onDelete: Cascade)

  memberNumber     String       @unique
  firstName        String
  lastName         String
  middleName       String?
  gender           Gender?
  dateOfBirth      DateTime?
  phone            String?
  whatsappNumber   String?
  alternatePhone   String?
  email            String?
  address          String?
  city             String?
  country          String       @default("Rwanda")
  occupation       String?
  skills           String[]

  photoUrl         String?
  photoPublicId    String?
  qrCodeUrl        String?

  voicePart        VoicePart?
  departmentId     String?
  department       Department?  @relation(fields: [departmentId], references: [id])
  joinDate         DateTime     @default(now())
  status           MemberStatus @default(ACTIVE)

  isBaptized       Boolean      @default(false)
  isConfirmed      Boolean      @default(false)

  emergencyContactName  String?
  emergencyContactPhone String?

  notes            String?

  contributions    Contribution[]
  attendances      Attendance[]

  createdAt        DateTime     @default(now())
  updatedAt        DateTime     @updatedAt

  @@index([status])
  @@index([voicePart])
  @@index([departmentId])
}

model Department {
  id          String   @id @default(cuid())
  name        String   @unique
  description String?
  leaderId    String?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  members     Member[]
}

model ContributionType {
  id            String   @id @default(cuid())
  name          String   @unique
  description   String?
  defaultAmount Decimal  @db.Decimal(12, 2)
  isRecurring   Boolean  @default(true)
  isActive      Boolean  @default(true)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  contributions Contribution[]
}

model Contribution {
  id                 String             @id @default(cuid())
  memberId           String
  member             Member             @relation(fields: [memberId], references: [id])
  contributionTypeId String
  contributionType   ContributionType   @relation(fields: [contributionTypeId], references: [id])

  amount             Decimal            @db.Decimal(12, 2)
  dueDate            DateTime
  paidDate           DateTime?
  status             ContributionStatus @default(PENDING)
  paymentMethod      String?
  receiptNumber      String?            @unique
  notes              String?
  periodMonth        Int?
  periodYear         Int?
  recordedById       String?

  createdAt          DateTime           @default(now())
  updatedAt          DateTime           @updatedAt

  @@index([memberId])
  @@index([status])
  @@index([dueDate])
  @@index([periodYear, periodMonth])
}

model IncomeCategory {
  id           String        @id @default(cuid())
  name         String        @unique
  description  String?
  isActive     Boolean       @default(true)
  createdAt    DateTime      @default(now())

  transactions Transaction[]
}

model ExpenseCategory {
  id           String        @id @default(cuid())
  name         String        @unique
  description  String?
  isActive     Boolean       @default(true)
  createdAt    DateTime      @default(now())

  transactions Transaction[]
  budgetLines  BudgetLine[]
}

model Transaction {
  id                String           @id @default(cuid())
  type              TransactionType
  amount            Decimal          @db.Decimal(12, 2)
  description       String
  date              DateTime
  reference         String?          @unique
  attachmentUrl     String?
  attachmentPublicId String?

  incomeCategoryId  String?
  incomeCategory    IncomeCategory?  @relation(fields: [incomeCategoryId], references: [id])
  expenseCategoryId String?
  expenseCategory   ExpenseCategory? @relation(fields: [expenseCategoryId], references: [id])
  budgetLineId      String?
  budgetLine        BudgetLine?      @relation(fields: [budgetLineId], references: [id])

  recordedById      String
  approvedById      String?
  isApproved        Boolean          @default(false)
  approvedAt        DateTime?
  rejectionReason   String?

  createdAt         DateTime         @default(now())
  updatedAt         DateTime         @updatedAt

  @@index([type])
  @@index([date])
  @@index([isApproved])
}

model Budget {
  id           String       @id @default(cuid())
  name         String
  fiscalYear   Int
  startDate    DateTime
  endDate      DateTime
  status       BudgetStatus @default(DRAFT)
  totalAmount  Decimal      @db.Decimal(14, 2)
  notes        String?
  createdById  String
  approvedById String?
  approvedAt   DateTime?

  lines        BudgetLine[]

  createdAt    DateTime     @default(now())
  updatedAt    DateTime     @updatedAt

  @@index([fiscalYear])
  @@index([status])
}

model BudgetLine {
  id                String          @id @default(cuid())
  budgetId          String
  budget            Budget          @relation(fields: [budgetId], references: [id], onDelete: Cascade)
  expenseCategoryId String
  expenseCategory   ExpenseCategory @relation(fields: [expenseCategoryId], references: [id])
  description       String?
  allocatedAmount   Decimal         @db.Decimal(12, 2)
  spentAmount       Decimal         @db.Decimal(12, 2) @default(0)
  transactions      Transaction[]

  createdAt         DateTime        @default(now())
  updatedAt         DateTime        @updatedAt
}

model Event {
  id                 String         @id @default(cuid())
  title              String
  description        String?
  type               AttendanceType @default(REHEARSAL)
  eventDate          DateTime
  endDate            DateTime?
  location           String?
  isRecurring        Boolean        @default(false)
  recurringPattern   String?
  posterUrl          String?
  posterPublicId     String?
  createdById        String
  createdAt          DateTime       @default(now())
  updatedAt          DateTime       @updatedAt

  attendances        Attendance[]
}

model Attendance {
  id        String   @id @default(cuid())
  memberId  String
  member    Member   @relation(fields: [memberId], references: [id])
  eventId   String
  event     Event    @relation(fields: [eventId], references: [id])
  present   Boolean  @default(false)
  checkedAt DateTime?
  notes     String?
  createdAt DateTime @default(now())

  @@unique([memberId, eventId])
  @@index([eventId])
}

model Document {
  id           String           @id @default(cuid())
  title        String
  description  String?
  category     DocumentCategory @default(OTHER)
  fileUrl      String
  filePublicId String?
  fileName     String
  fileSize     Int
  mimeType     String
  uploadedById String
  isPublic     Boolean          @default(false)
  tags         String[]
  createdAt    DateTime         @default(now())
  updatedAt    DateTime         @updatedAt

  @@index([category])
}

model Notification {
  id        String           @id @default(cuid())
  userId    String
  user      User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  type      NotificationType
  title     String
  message   String
  isRead    Boolean          @default(false)
  link      String?
  createdAt DateTime         @default(now())

  @@index([userId, isRead])
}

model OrganizationSettings {
  id                String   @id @default(cuid())
  choirName         String   @default("Vox Amoris")
  tagline           String?
  logoUrl           String?
  logoPublicId      String?
  address           String?
  phone             String?
  email             String?
  website           String?
  currency          String   @default("RWF")
  currencySymbol    String   @default("RWF")
  dateFormat        String   @default("DD/MM/YYYY")
  fiscalYearStart   Int      @default(1)
  timezone          String   @default("Africa/Kigali")
  updatedAt         DateTime @updatedAt
}

model AuditLog {
  id         String   @id @default(cuid())
  userId     String
  user       User     @relation(fields: [userId], references: [id])
  action     String
  entity     String
  entityId   String?
  oldValues  Json?
  newValues  Json?
  ipAddress  String?
  userAgent  String?
  createdAt  DateTime @default(now())

  @@index([userId])
  @@index([entity, entityId])
  @@index([createdAt])
}
```

---

## 🔐 AUTHENTICATION & RBAC

### Auth API Endpoints
```
POST   /api/v1/auth/login                → { email, password } → JWT tokens
POST   /api/v1/auth/refresh              → refresh token → new access token
POST   /api/v1/auth/logout               → invalidate refresh token
POST   /api/v1/auth/forgot-password      → send reset email with token
POST   /api/v1/auth/reset-password       → reset password via token
POST   /api/v1/auth/verify-email/:token  → verify email address
GET    /api/v1/auth/me                   → current user + member profile
PATCH  /api/v1/auth/change-password      → change own password
```

### JWT Implementation
- **Access Token:** 15 minutes, signed with `JWT_SECRET`
- **Refresh Token:** 7 days, stored in DB + sent as `HttpOnly` cookie
- Token rotation: new refresh token issued on every `/refresh` call
- Auth middleware attaches `req.user` to all protected routes
- `requireRole(...roles: SystemRole[])` middleware factory for route protection

### Role Permissions Matrix

| Feature | SUPER_ADMIN | CHOIR_PRESIDENT | TREASURER | SECRETARY | CHOIR_TRAINER | DEPT_LEADER | MEMBER |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| View own profile | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View member list | ✅ | ✅ | ✅ | ✅ | ✅ | Own dept | ❌ |
| Add/Edit members | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| Delete members | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Manage departments | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| View contributions | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | Own only |
| Record contributions | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| View transactions | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Add/Edit transactions | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Approve transactions | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Manage budgets | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Manage events | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ❌ |
| Record attendance | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ❌ |
| Manage documents | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| View reports | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Export reports | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Send notifications | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ❌ |
| Manage roles/users | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| System settings | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

---

## 🔌 COMPLETE API ENDPOINTS

All endpoints are prefixed with `/api/v1`. All return:
```json
{ "success": true, "data": {}, "message": "string", "pagination": {} }
```

### Auth
*(listed above)*

### Members
```
GET    /members                         → paginated list (q, status, voicePart, departmentId, year)
GET    /members/stats                   → totals by status, voice part, new this month
GET    /members/export                  → export all to Excel/PDF
GET    /members/:id                     → member + contribution summary + attendance %
POST   /members                         → create (auto-generate memberNumber, send welcome email)
PUT    /members/:id                     → full update
PATCH  /members/:id/status              → change status
POST   /members/:id/photo               → upload photo (Cloudinary)
DELETE /members/:id                     → soft delete (status = ALUMNI)
GET    /members/:id/contributions       → member's full contribution history
GET    /members/:id/attendance          → member's attendance history
GET    /members/:id/qr                  → regenerate QR code
```

### Departments
```
GET    /departments                     → list all
POST   /departments                     → create
PUT    /departments/:id                 → update
DELETE /departments/:id                 → delete (if no active members)
```

### Contributions
```
GET    /contributions                   → paginated (member, type, status, month, year)
GET    /contributions/summary           → totals by status, type, period
GET    /contributions/overdue           → all overdue + member contact info
GET    /contributions/:id               → single
POST   /contributions                   → record payment (auto-send receipt email)
PUT    /contributions/:id               → update
PATCH  /contributions/bulk              → bulk status update
POST   /contributions/generate-dues     → { month, year, typeId } → create pending for all active members
POST   /contributions/send-reminders    → email all overdue members
```

### Transactions (Income & Expenses)
```
GET    /transactions                    → paginated (type, dateFrom, dateTo, category, isApproved)
GET    /transactions/summary            → total income, total expenses, net balance for period
GET    /transactions/:id                → single
POST   /transactions                    → create
PUT    /transactions/:id                → update
PATCH  /transactions/:id/approve        → approve (Admin/President only)
PATCH  /transactions/:id/reject         → reject with reason
DELETE /transactions/:id                → soft delete
GET    /income-categories               → list
POST   /income-categories               → create
PUT    /income-categories/:id           → update
DELETE /income-categories/:id           → delete
GET    /expense-categories              → list
POST   /expense-categories              → create
PUT    /expense-categories/:id          → update
DELETE /expense-categories/:id          → delete
```

### Budget
```
GET    /budgets                         → list all
GET    /budgets/active                  → current active budget
GET    /budgets/:id                     → budget + lines + spending progress
GET    /budgets/:id/variance            → budget vs actual per category
POST   /budgets                         → create
PUT    /budgets/:id                     → update
PATCH  /budgets/:id/status              → approve / activate / close
POST   /budgets/:id/lines               → add line
PUT    /budgets/:id/lines/:lineId       → update line
DELETE /budgets/:id/lines/:lineId       → remove line
```

### Events
```
GET    /events                          → list (upcoming, past, type, date range)
GET    /events/calendar                 → monthly calendar format
GET    /events/:id                      → event + attendance summary
POST   /events                          → create event (send notifications if toggle on)
PUT    /events/:id                      → update
DELETE /events/:id                      → delete
POST   /events/:id/poster               → upload event poster
```

### Attendance
```
GET    /attendance/event/:eventId       → attendance sheet for event
POST   /attendance/event/:eventId       → save attendance (bulk member presence)
POST   /attendance/qr-scan              → { qrToken, eventId } → mark present
GET    /attendance/member/:memberId     → member attendance history
GET    /attendance/reports              → attendance report by period/event type
```

### Documents
```
GET    /documents                       → list (category, tags, search)
GET    /documents/:id                   → single + download URL
POST   /documents                       → upload (Cloudinary)
PUT    /documents/:id                   → update metadata
DELETE /documents/:id                   → delete
```

### Reports
```
GET    /reports/financial-summary       → period financial summary
GET    /reports/income-statement        → formal income statement
GET    /reports/balance-sheet           → assets vs liabilities snapshot
GET    /reports/contributions           → per-member breakdown (period, type, status)
GET    /reports/attendance              → by event, period, member
GET    /reports/members                 → membership stats
GET    /reports/budget-performance      → budget vs actual
POST   /reports/export/pdf              → { reportType, filters } → PDF buffer
POST   /reports/export/excel            → { reportType, filters } → Excel buffer
```

### Notifications
```
GET    /notifications                   → user's notifications (unread, type filter)
PATCH  /notifications/:id/read          → mark read
PATCH  /notifications/read-all          → mark all read
DELETE /notifications/:id               → delete
POST   /notifications/broadcast         → { title, message, targetRole? } (Admin+)
POST   /notifications/contribution-reminder → send overdue reminders
```

### Settings
```
GET    /settings/organization           → get org settings
PUT    /settings/organization           → update org settings
POST   /settings/organization/logo      → upload logo
GET    /settings/users                  → list users with roles
POST   /settings/users/invite           → invite new user (send welcome email)
PATCH  /settings/users/:id/role         → change role
PATCH  /settings/users/:id/deactivate   → deactivate account
GET    /settings/audit-logs             → paginated audit log (entity, userId, date)
```

---

## 🎨 DESIGN SYSTEM

### Design Direction
Execute a **refined luxury Catholic choir aesthetic**: deep navy sidebars, warm gold accents, crisp whites, and subtle spiritual motifs (musical staff lines as decorative elements, soft waveforms). Think: the visual language of a prestigious cathedral performance hall, rendered as modern SaaS software. The interface should feel both sacred and contemporary — elegant without being cold, premium without being ostentatious.

Support **dark mode** and **light mode** with `next-themes`. Light mode is default.

### Color Palette (CSS Custom Properties)
```css
:root {
  /* Primary — Deep Navy */
  --primary-950: #0a0f1e;
  --primary-900: #0f172a;
  --primary-800: #1e2a45;
  --primary-700: #1e3a5f;
  --primary-600: #2563a8;
  --primary-500: #3b82f6;
  --primary-400: #60a5fa;
  --primary-300: #93c5fd;

  /* Accent — Warm Gold */
  --accent-900: #78350f;
  --accent-700: #b45309;
  --accent-500: #d97706;
  --accent-400: #f59e0b;
  --accent-300: #fbbf24;
  --accent-100: #fef3c7;
  --accent-50:  #fffbeb;

  /* Soft Purple (spiritual accent) */
  --purple-500: #8b5cf6;
  --purple-200: #ddd6fe;
  --purple-50:  #f5f3ff;

  /* Semantic */
  --success: #10b981;
  --warning: #f59e0b;
  --danger:  #ef4444;
  --info:    #3b82f6;

  /* Surfaces — Light Mode */
  --bg:           #f8f9fc;
  --card:         #ffffff;
  --sidebar-bg:   #0f172a;
  --sidebar-text: #cbd5e1;
  --border:       #e5e7eb;

  /* Typography */
  --font-display: 'Cormorant Garamond', serif;
  --font-body:    'DM Sans', sans-serif;
  --font-mono:    'JetBrains Mono', monospace;
}

.dark {
  --bg:     #0d1117;
  --card:   #161b22;
  --border: #21262d;
}
```

### Typography
Import from Google Fonts:
- **Cormorant Garamond** (300–700) — Logo, headings, display text
- **DM Sans** (300–600) — UI, body, labels
- **JetBrains Mono** (400–500) — Amounts, IDs, codes

### Glassmorphism Utility
```css
.glass {
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.12);
}
```

### Animation Tokens (Framer Motion)
Define reusable variants:
- `fadeInUp` — page/card entry
- `staggerChildren` — KPI cards, list items
- `slideInLeft` — sidebar
- `scaleIn` — modals, dropdowns
- `shimmer` — loading skeletons

---

## 🖥️ PAGE-BY-PAGE SPECIFICATIONS

### 1. Login Page (`/login`)
- Full-viewport **split layout**: left panel (55%) + right panel (45%).
- **Left panel:** Dark navy background with a semi-transparent overlay. Large Vox Amoris logomark (SVG musical note / cross hybrid). Org name in Cormorant Garamond at 56px. Tagline: *"Praising God through the gift of music."* Subtle animated background: floating translucent music notes using Framer Motion.
- **Right panel:** White/light card. Welcome back heading. Login form: Email, Password (show/hide toggle), "Remember me" checkbox, "Forgot password?" link. Primary login button with loading spinner. Validation errors inline with red border + message.
- On success → redirect to `/dashboard`.

### 2. Forgot Password & Reset (`/forgot-password`, `/reset-password`)
- Centered card layout with Vox Amoris logo at top.
- Forgot: email field → send reset link button.
- Reset: new password + confirm fields → submit.
- Success states with animated checkmark.

### 3. AppShell Layout
**Sidebar** (260px, `#0f172a`):
- Top: Vox Amoris logo + choir name in gold (`#f59e0b`).
- Nav groups with section labels:
  - **Main:** Dashboard
  - **Members:** All Members, Departments, Attendance
  - **Finance:** Contributions, Income, Expenses, Budget
  - **Events:** Calendar, All Events
  - **Reports:** Reports
  - **Documents:** Documents
  - **Communication:** Notifications
  - **Settings:** Settings (Admin+ only)
- Active link: gold left border (3px) + subtle gold background tint.
- Each nav item has icon + label + optional badge (unread count).
- Bottom: Avatar + full name + role badge chip + logout icon.
- **Mobile:** Slides in as a drawer (Framer Motion slide from left). Hamburger in TopBar opens it.

**TopBar** (64px, white/dark-mode-card):
- Dynamic breadcrumb / page title on left.
- Center: global search bar (searches members, transactions, events).
- Right: Dark mode toggle → Notification bell (unread count badge) → Avatar dropdown (My Profile / Change Password / Logout).

**Bottom Navigation (Mobile only, <768px):**
- Dashboard, Members, Finance, Events, Notifications icons.

### 4. Dashboard (`/dashboard`)
**Role-aware:** Super Admin / President see everything; Treasurer sees finance only; Members see personal summary.

**Section A — KPI Cards (4-column grid, Framer Motion stagger):**
Each card has: icon (in gold circle), metric name, large animated number (count-up animation on mount), sub-label with % change badge (↑ green / ↓ red vs last month).
- Total Active Members
- Contributions This Month (RWF, formatted)
- Net Financial Balance (RWF)
- Overdue Contributions (count — amber card if > 0, red if > 10)

**Section B — Charts Row (2 columns):**
- **Income vs Expenses** — Recharts `BarChart`, last 12 months, two bars (navy + gold), responsive, custom tooltip.
- **Collection Rate** — Recharts `PieChart` donut, Paid/Pending/Overdue slices, center label shows %.

**Section C — Activity Row (3 columns):**
- **Recent Transactions** — last 8, with Income (green dot) / Expense (red dot) badge, amount, date.
- **Upcoming Events** — next 5 events, with event type icon, date countdown chip.
- **Members by Voice Part** — Recharts `BarChart` horizontal, each voice part a row.

**Section D — Bottom Row (2 columns):**
- **Top Contributors** — leaderboard: rank, avatar, name, total paid (RWF), progress bar.
- **Budget Utilization** — per-category progress bars, color-coded (green/amber/red).

### 5. Members List (`/members`)
- Page header: "Members" (Cormorant Garamond, 32px) + total count chip + "Add Member" button (gold CTA).
- **Filter bar:** Search (name / member #), Status dropdown, Voice Part dropdown, Department dropdown, Join Year. Reset filters link.
- **Data table:** Sortable columns: Avatar, Member #, Full Name, Voice Part chip, Department, Status badge, Join Date, Phone, Actions (View / Edit / More ▼).
- Pagination with 10/25/50 selector.
- **Bulk select:** checkbox column → Export (Excel/PDF), Change Status, Delete.
- Row click → member detail page.
- Empty state: illustrated SVG + "No members found. Add your first member."

### 6. Member Detail (`/members/:id`)
- **Hero card:** Full-width gradient banner (navy → gold). Centered: avatar (120px circle, editable), member number badge, full name (Cormorant Garamond), voice part chip, status badge, join date. Action buttons: Edit Profile, Print Member Card (PDF), Generate QR Code.
- **Stats bar:** Total Contributions Paid | Attendance Rate | Months as Member | Outstanding Balance.
- **Tabs:** Profile | Contributions | Attendance | Documents | Activity Log
  - **Profile tab:** Grid layout — Personal Info card, Contact Info card, Choir Info card, Emergency Contact card, Sacraments card (baptism/confirmation).
  - **Contributions tab:** Year filter, summary cards (Paid/Pending/Overdue totals), table with Type, Period, Amount, Status, Receipt #, Paid Date.
  - **Attendance tab:** Bar chart of attendance %, table of events with present/absent marker.
  - **Documents tab:** Grid of documents belonging to this member.
  - **Activity Log tab:** Timeline of all changes to this member's record.

### 7. Add/Edit Member (`/members/new`, `/members/:id/edit`)
- **Multi-step form** (tabs or wizard):
  - **Step 1 — Personal Info:** First name, middle name, last name, gender, date of birth, occupation, skills (tags input), baptism, confirmation.
  - **Step 2 — Contact Info:** Phone, WhatsApp, alternate phone, email, address, city, country, emergency contact name & phone.
  - **Step 3 — Choir Info:** Voice part, department, join date, status, notes.
  - **Step 4 — Account:** Email (for system login), role, temporary password toggle.
- Photo upload: drag & drop zone with preview, crop functionality, Cloudinary upload.
- All fields validated inline (React Hook Form + Zod).
- "Save Draft" (save without activating) and "Save & Publish" buttons.

### 8. Departments (`/members/departments`)
- Cards grid per department: name, leader name, member count, action buttons.
- Add/Edit department modal.

### 9. Attendance (`/members/attendance`)
- **Event selector**: dropdown of recent & upcoming events.
- **Attendance sheet**: table of all members (sorted by voice part), checkbox per member for present/absent.
- QR scan mode: button opens QR scanner (html5-qrcode), scanning a member QR auto-marks them present.
- Submit attendance saves all records atomically.
- **Attendance Reports tab:** Filter by event type and date range. Charts: attendance trend over time, attendance % by voice part, most absent members table.

### 10. Events (`/events`)
- **Calendar view** (default): Full month calendar grid (react-big-calendar or custom), events shown as colored chips (green=rehearsal, blue=mass, gold=event, purple=meeting).
- **List view** toggle: Table of events with date, title, type badge, location, attendance count, actions.
- "Create Event" button → slide-in panel form: title, type, date/time, end time, location, description, recurring toggle, attach poster, send notification toggle.
- Event detail page: poster banner, details, attendance sheet link, reminder buttons.

### 11. Contributions (`/finance/contributions`)
- **Summary bar (3 cards):** Total Collected (period) | Total Pending | Total Overdue.
- **Filter bar:** Member search, Contribution Type, Status, Month, Year.
- **Table:** Member Avatar + Name, Type, Period, Amount, Due Date, Paid Date, Status badge, Receipt #, Actions (Edit, Print Receipt).
- **"Record Payment" button** → slide-in panel: member search, type, amount, payment method, paid date, receipt number, notes.
- **"Generate Monthly Dues" button** → modal: select month, year, contribution type → preview count → confirm generate.
- **"Send Reminders" button** → modal: target (all overdue / specific month) → send email + in-app notifications.

### 12. Income (`/finance/income`)
- Summary cards: Total Income (period), Largest Category, Transaction Count.
- Date range filter + Category filter.
- Table: Reference, Category, Description, Amount (green), Date, Recorded By, Status (Approved/Pending), Actions.
- "Add Income" → slide-in form.
- Admins see Approve / Reject buttons per pending transaction.
- Recharts `AreaChart` of income trend below table.

### 13. Expenses (`/finance/expenses`)
- Same structure as Income but expense-themed (red amounts).
- Additional: Budget Line linkage selector in form.

### 14. Budget (`/finance/budget`)
- **Budget List:** Cards showing fiscal year, name, status badge, total allocated vs spent (progress bar), actions.
- "Create Budget" button.
- **Budget Detail Page:**
  - Header: name, year, date range, status badge, action buttons (Approve / Activate / Close).
  - **Summary stats:** Total Allocated, Total Spent, Remaining, % Used (large donut chart).
  - **Budget Lines table:** Category, Description, Allocated (RWF), Spent (RWF), Remaining (RWF), % Used — with color-coded progress pill (green/amber/red). Sortable.
  - "Add Line" button → inline or modal form.
  - **Variance Chart:** Recharts `BarChart` grouped (allocated vs actual per category).

### 15. Reports (`/reports`)
- **Report type cards grid (2×3):** Each card has icon, title, description, "Generate" button. Reports:
  1. Financial Summary
  2. Income Statement
  3. Contributions Report
  4. Attendance Report
  5. Membership Report
  6. Budget Performance
- On "Generate": filters panel slides in (date range, type-specific filters).
- **Report Viewer** renders below: formatted HTML with proper accounting layout, charts where relevant.
- **Export bar:** PDF button | Excel button | Print button.
- **PDF output must include:** Vox Amoris header (logo, name, address, report title), date range, generation timestamp, formatted tables with alternating row shading, totals row in bold, page numbers in footer.

**Report Formats:**
- *Financial Summary:* Opening balance → Income categories table → Expense categories table → Net Income/Loss → Closing balance.
- *Income Statement:* Formal accounting layout (INCOME section, EXPENSES section, NET INCOME/LOSS, signature lines).
- *Contributions Report:* Per-member breakdown, totals by type, collection rate %.
- *Attendance Report:* Per-event sheet + summary % per member + voice part breakdown.
- *Membership Report:* Totals by status, voice part, department; new members per month bar chart; growth trend.
- *Budget Performance:* Allocated vs actual per category, variance amount and %, overall budget health.

### 16. Documents (`/documents`)
- **Filter bar:** Category tabs (All, Financial, Musical, Administrative, Event, Member) + search + sort.
- **Grid view:** Document cards with file type icon (PDF=red, Excel=green, Word=blue, Image=purple), title, category, upload date, file size, download button.
- "Upload Document" button → modal: title, description, category, tags, file picker (drag & drop).
- Document preview for PDFs (inline viewer) and images.
- Role-based download: some documents require Admin+ to download.

### 17. Notifications (`/notifications`)
- **Filter tabs:** All | Unread | Contributions | Events | Announcements | System.
- Notification list: Icon (type-based color), title, message preview, timestamp, unread dot (navy).
- Click item: expand full message + mark read.
- "Mark all as read" button.
- **Admin section:** "Broadcast Announcement" button → modal with: title, message (rich text), target (All Members / by Role), preview, send button.
- Notification bell in TopBar: dropdown showing latest 5 + "See all" link.

### 18. Settings (`/settings`)
- **Tabs:** Organization | Contribution Types | Income Categories | Expense Categories | Departments | Users & Roles | Audit Logs

- **Organization tab:** Logo upload (with preview), choir name, tagline, address, phone, email, website, currency, date format, fiscal year start month, timezone. Save button.
- **Contribution Types:** Table with Name, Default Amount, Recurring toggle, Active toggle, Edit/Delete actions. "Add Type" form.
- **Income/Expense Categories:** Same CRUD pattern.
- **Users & Roles:** Table: Avatar, Name, Email, Role dropdown (inline editable), Status (Active/Inactive), Last Login, Actions (Deactivate, Resend Invite). "Invite User" button → modal with email + role.
- **Audit Logs tab:** Paginated table with User, Action, Entity, Entity ID, Old Value, New Value, IP, Timestamp. Filter by user, entity, date range.

---

## 📊 FINANCIAL REPORTING ENGINE (Backend Service)

```typescript
// apps/api/src/services/reports.service.ts

class ReportService {
  async getFinancialSummary(startDate: Date, endDate: Date, openingBalance: number): Promise<FinancialSummaryReport>
  async getIncomeStatement(startDate: Date, endDate: Date): Promise<IncomeStatementReport>
  async getContributionsReport(filters: ContributionReportFilters): Promise<ContributionReport>
  async getAttendanceReport(filters: AttendanceReportFilters): Promise<AttendanceReport>
  async getMemberReport(): Promise<MemberReport>
  async getBudgetPerformance(budgetId: string): Promise<BudgetPerformanceReport>
  async exportToPdf(reportType: ReportType, data: ReportData, orgSettings: OrgSettings): Promise<Buffer>
  async exportToExcel(reportType: ReportType, data: ReportData): Promise<Buffer>
}
```

PDF generation uses **jsPDF + jsPDF-AutoTable** and must produce documents with:
- Letterhead: logo, choir name, address, website, generation date
- Report title centered in Cormorant Garamond (simulated with custom font embedding)
- Date range and filter description
- Professional tables: alternating row colors, bold headers, totals row
- Charts as embedded images (canvas-to-image server-side with `canvas` npm package)
- Footer: "Generated by Vox Amoris MIS | Page N of M | Confidential"

Excel exports use **ExcelJS**: styled headers in navy background + white text, alternating row fills, auto-column widths, number formatting for currency.

---

## 🔔 NOTIFICATION & COMMUNICATION SYSTEM

### In-App
- Notifications stored in DB, polled every 30 seconds via TanStack Query (`useNotifications` hook).
- TopBar bell badge shows unread count with a subtle bounce animation when new notifications arrive.
- Toast notifications (Sonner) for immediate actions (payment recorded, form saved, error).

### Email (Nodemailer)
- Welcome email with temporary password on member creation.
- Email verification link on new account.
- Password reset email with tokenized secure link.
- Payment receipt email: HTML template with Vox Amoris branding, payment details table.
- Contribution overdue reminder: triggered manually or by cron.
- Event reminder: 24 hours before event (cron job).
- Birthday wishes email: daily cron checks for member birthdays.

### Automated Scheduler (node-cron)
```typescript
// apps/api/src/services/scheduler.service.ts
// Runs daily at 08:00 Africa/Kigali:
- Birthday notifications for members born on today's date
- Mark contributions as OVERDUE if dueDate < today && status = PENDING

// Runs every Monday at 09:00:
- Send overdue contribution reminders to members

// Runs 24 hours before each event:
- Send event reminder notifications + emails to all active members
```

### SMS & WhatsApp Architecture
Scaffold an `SmsService` and `WhatsAppService` interface with provider-agnostic methods (`sendSms(phone, message)`, `sendWhatsApp(phone, message)`). Leave implementation stubbed with comments for integration with Africa's Talking (SMS) and WhatsApp Business API. The UI setting "Notification Channels" allows enabling/disabling each channel.

---

## 🛡️ SECURITY REQUIREMENTS

1. **Passwords:** bcrypt, 12 salt rounds. Enforce: min 8 chars, 1 uppercase, 1 number, 1 special char.
2. **JWT:** 15-min access tokens, 7-day refresh in HttpOnly cookie, token rotation on refresh.
3. **CORS:** Whitelist frontend origin from `FRONTEND_URL` env var only.
4. **Rate Limiting:** 100 req/15min per IP (global); 10 req/15min on auth endpoints.
5. **Validation:** All inputs validated with Zod schemas before any DB operation.
6. **SQL Injection:** Prisma ORM parameterized queries prevent injection by design.
7. **XSS:** DOMPurify on frontend for any user-rendered HTML.
8. **Helmet.js:** Strict security headers on all responses.
9. **Audit Log:** Every CREATE / UPDATE / DELETE operation logs to `AuditLog` via middleware.
10. **Secrets:** All secrets in `.env` only. Never hardcoded. `.env.example` provided with descriptions.
11. **File Uploads:** Validate MIME type + file size (max 10MB) server-side before Cloudinary upload.
12. **CSRF:** Stateless JWT design eliminates traditional CSRF. SameSite cookie attribute set.

---

## 📱 RESPONSIVE DESIGN

| Breakpoint | Layout Behavior |
|---|---|
| Desktop ≥ 1024px | Fixed 260px sidebar + scrollable main content |
| Tablet 768–1023px | Collapsible sidebar (overlay drawer), adjusted grid (2-col → 1-col) |
| Mobile < 768px | Hidden sidebar, bottom tab bar navigation, stacked layouts, card-list tables, touch targets ≥ 44px |

All tables collapse to card-list format on mobile. All modals become full-screen bottom sheets on mobile (Framer Motion slide up).

---

## 🌍 LOCALIZATION & FORMATTING

- Default currency: **RWF (Rwandan Franc)**
- Format: `1,234,567 RWF` using `Intl.NumberFormat('en-RW', { style: 'currency', currency: 'RWF' })`
- Date format: `DD/MM/YYYY` (configurable in settings)
- Timezone: `Africa/Kigali` (configurable)
- All monetary values stored as `Decimal(12,2)` in PostgreSQL — never `Float`
- Currency symbol and date format loaded from `OrganizationSettings` and injected into a React Context

---

## 🧪 SEED DATA

`prisma/seed.ts` must create:

**Users & Auth:**
- `admin@voxamoris.rw` / `Admin@123!` — SUPER_ADMIN
- `president@voxamoris.rw` / `President@123!` — CHOIR_PRESIDENT
- `treasurer@voxamoris.rw` / `Treasurer@123!` — TREASURER
- `secretary@voxamoris.rw` / `Secretary@123!` — SECRETARY
- `trainer@voxamoris.rw` / `Trainer@123!` — CHOIR_TRAINER

**Members:** 40 realistic Rwandan members with varied voice parts (Soprano ×10, Alto ×8, Tenor ×8, Bass ×8, Mezzo-Soprano ×4, Baritone ×2), departments, join dates (spread over 5 years), statuses (35 Active, 3 Inactive, 2 Alumni).

**Departments:** Soprano Section, Alto Section, Tenor Section, Bass Section, Liturgy Committee, Finance Committee.

**Contribution Types:**
- Monthly Dues: 5,000 RWF (recurring)
- Uniform Levy: 15,000 RWF (non-recurring)
- Event Levy: 10,000 RWF (non-recurring)
- Special Project Fund: 20,000 RWF (non-recurring)

**Contributions:** 18 months of records for all active members (realistic mix of PAID/PENDING/OVERDUE with varied payment methods).

**Income Categories:** Member Contributions, Donations, Performance Fees, Grants, Fundraising, Other Income.
**Expense Categories:** Rehearsal Venue, Music & Scores, Uniforms, Transport, Events & Programs, Administration, Equipment, Other Expenses.

**Transactions:** 30 months of income + expense history, totaling a realistic financial picture.

**Budget:** 1 approved budget for the current fiscal year, 8 budget lines (one per expense category), with realistic allocations and spending.

**Events:** 20 past events (mix of rehearsals, masses, meetings, concerts) with full attendance records. 5 upcoming events.

**Documents:** 10 sample documents across categories.

**OrganizationSettings:** Fully populated with Vox Amoris details.

---

## ⚙️ ENVIRONMENT VARIABLES

```env
# .env.example

# ─── App ────────────────────────────────────────
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:3000
API_VERSION=v1

# ─── Database ───────────────────────────────────
DATABASE_URL=postgresql://postgres:password@localhost:5432/vox_amoris

# ─── JWT ────────────────────────────────────────
JWT_SECRET=change-this-to-a-long-random-string-in-production
JWT_REFRESH_SECRET=change-this-different-long-random-string
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# ─── Cloudinary ─────────────────────────────────
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# ─── Email (Nodemailer) ─────────────────────────
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=noreply@voxamoris.rw
SMTP_PASS=your-app-password
EMAIL_FROM="Vox Amoris <noreply@voxamoris.rw>"

# ─── Optional: SMS / WhatsApp ───────────────────
AFRICASTALKING_API_KEY=
AFRICASTALKING_USERNAME=
WHATSAPP_API_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
```

---

## 🐳 DOCKER CONFIGURATION

`docker-compose.yml`:
```yaml
version: '3.9'

services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: vox_amoris
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

  api:
    build:
      context: ./apps/api
      dockerfile: Dockerfile
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    ports:
      - "5000:5000"
    environment:
      DATABASE_URL: postgresql://postgres:password@db:5432/vox_amoris
    env_file:
      - .env
    volumes:
      - ./apps/api:/app
      - /app/node_modules

  web:
    build:
      context: ./apps/web
      dockerfile: Dockerfile
    restart: unless-stopped
    depends_on:
      - api
    ports:
      - "3000:3000"
    environment:
      NEXT_PUBLIC_API_URL: http://api:5000/api/v1

volumes:
  pgdata:
```

Each app needs its own `Dockerfile` (multi-stage build for production optimization).

---

## 📋 ROOT PACKAGE.JSON SCRIPTS

```json
{
  "name": "vox-amoris-mis",
  "private": true,
  "scripts": {
    "dev": "pnpm --parallel dev",
    "dev:api": "pnpm --filter api dev",
    "dev:web": "pnpm --filter web dev",
    "build": "pnpm --parallel build",
    "lint": "pnpm --parallel lint",
    "format": "prettier --write \"**/*.{ts,tsx,json,css,md}\"",
    "test": "pnpm --filter api test",
    "test:coverage": "pnpm --filter api test:coverage",
    "db:generate": "pnpm --filter api exec prisma generate",
    "db:migrate": "pnpm --filter api exec prisma migrate dev",
    "db:migrate:prod": "pnpm --filter api exec prisma migrate deploy",
    "db:seed": "pnpm --filter api exec prisma db seed",
    "db:reset": "pnpm --filter api exec prisma migrate reset",
    "db:studio": "pnpm --filter api exec prisma studio",
    "docker:up": "docker-compose up -d",
    "docker:down": "docker-compose down",
    "docker:logs": "docker-compose logs -f"
  }
}
```

---

## ✅ MANDATORY QUALITY CHECKLIST

The generated code MUST pass every item:

**TypeScript & Architecture:**
- [ ] Zero `any` types — use `unknown` + type guards where necessary
- [ ] All API responses follow `{ success, data, message, pagination? }` shape
- [ ] All services are fully separated from controllers (no DB calls in controllers)
- [ ] All reusable components are generic and accept typed props
- [ ] Shared types package used for cross-app type definitions

**Frontend Quality:**
- [ ] Every async operation shows a loading skeleton (not just a spinner)
- [ ] Every list/table has a designed empty state with illustration and call-to-action
- [ ] Error boundaries implemented at route and component level
- [ ] All forms validate on change (after first touch) and on submit
- [ ] All monetary amounts formatted with `Intl.NumberFormat` — never string concatenation
- [ ] All date handling goes through `date-fns` — no `new Date().toLocaleDateString()`
- [ ] Sidebar highlights the correct active route using Next.js `usePathname()`
- [ ] Dark mode works correctly across all pages
- [ ] The system is WCAG 2.1 AA accessible (aria labels, keyboard navigation, focus rings, color contrast ≥ 4.5:1)
- [ ] No 404 page is unstyled — implement a beautiful branded 404 and 403 page
- [ ] Column sorting works on all data tables
- [ ] Pagination controls are consistent across all list pages

**Backend Quality:**
- [ ] All endpoints have Zod validation middleware before controller execution
- [ ] Soft deletes used everywhere (status fields or `deletedAt` timestamps) — no hard deletes on member/financial data
- [ ] Prisma transactions used for operations that modify multiple tables
- [ ] All financial calculations use Decimal.js — never floating-point arithmetic
- [ ] Swagger docs auto-generated and accessible at `/api-docs`
- [ ] Winston logs all requests, errors, and scheduled job runs
- [ ] No hardcoded credentials or URLs — everything from `process.env`

**Security:**
- [ ] Auth middleware applied to ALL non-auth routes
- [ ] RBAC middleware applied to all role-restricted routes
- [ ] Audit logging middleware captures all mutating operations
- [ ] Rate limiting applied globally and additionally to auth endpoints

---

## 🚀 README — GETTING STARTED

Include a `README.md` with:

```markdown
# Vox Amoris MIS

Management Information System for the Vox Amoris Catholic Choir.

## Prerequisites
- Node.js ≥ 20
- pnpm ≥ 9
- PostgreSQL ≥ 15 (or Docker)

## Quick Start

# 1. Clone
git clone https://github.com/your-org/vox-amoris-mis.git
cd vox-amoris-mis

# 2. Install dependencies
pnpm install

# 3. Environment setup
cp .env.example .env
# Edit .env — set DATABASE_URL, JWT secrets, Cloudinary, SMTP

# 4. Start database
pnpm docker:up          # or start your local PostgreSQL

# 5. Database setup
pnpm db:migrate         # run migrations
pnpm db:seed            # seed test data

# 6. Start development
pnpm dev

# URLs:
# Frontend:    http://localhost:3000
# Backend API: http://localhost:5000
# API Docs:    http://localhost:5000/api-docs
# DB Studio:   npx prisma studio (in apps/api)

## Default Login Credentials
| Role          | Email                        | Password        |
|---------------|------------------------------|-----------------|
| Super Admin   | admin@voxamoris.rw           | Admin@123!      |
| President     | president@voxamoris.rw       | President@123!  |
| Treasurer     | treasurer@voxamoris.rw       | Treasurer@123!  |
| Secretary     | secretary@voxamoris.rw       | Secretary@123!  |
| Choir Trainer | trainer@voxamoris.rw         | Trainer@123!    |
```

---

## 🎯 GENERATION INSTRUCTIONS FOR CURSOR

Generate the system **module by module** in this order:

1. **Monorepo setup** — pnpm workspace, root configs, shared package
2. **Database** — Prisma schema, migrations, seed
3. **Backend foundation** — Express app, middleware, error handling, Swagger
4. **Auth module** — JWT, RBAC, all auth endpoints
5. **Members module** — full CRUD, photo upload, QR codes
6. **Finance module** — contributions, transactions, budget
7. **Events & Attendance module**
8. **Documents module**
9. **Reports module** — all report types + PDF/Excel export
10. **Notifications module** — in-app + email + scheduler
11. **Settings module**
12. **Frontend foundation** — Next.js setup, design system, AppShell
13. **Auth pages** — Login, Forgot Password, Reset Password
14. **Dashboard page** — all widgets and charts
15. **Members pages** — list, detail, add/edit
16. **Finance pages** — contributions, income, expenses, budget
17. **Events & Attendance pages**
18. **Reports page**
19. **Documents page**
20. **Notifications page**
21. **Settings pages**
22. **Docker, README, and final polish**

At every step, write **production-quality, fully functional code**. Do not stub, mock, or leave TODOs. Every feature described in this document must be implemented completely.

---

*End of Vox Amoris MIS Master Prompt — v2.0*
*Build the complete, production-ready system following every specification. Sing it into existence.*
