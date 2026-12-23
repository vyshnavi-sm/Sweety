# Sweety – Blood Glucose Tracker

## About the Project

Sweety is a full-stack Blood Glucose Tracker application developed to help users record, manage, and monitor their daily blood glucose levels.

Users can add their glucose readings, view reading history, and generate daily, month-to-date, and monthly reports with important glucose statistics.

## Features

- User registration and login.
- Google authentication.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Add, view, edit, and delete blood glucose readings.
- Record up to four readings per day.
- Four daily reading slots:
  - Morning Fasting
  - After Breakfast
  - After Lunch
  - After Dinner
- Glucose value validation (40–600 mg/dL).
- Prevent duplicate readings for the same time slot.
- Prevent future-dated readings.
- Daily glucose reports.
- Month-to-date reports.
- Previous-month reports.
- Highest, lowest, average, and total reading statistics.
- User-specific data access.

## Technologies Used

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- Axios
- React Router DOM
- Lucide React
- SweetAlert2

### Backend
- Node.js
- Express.js
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT Authentication
- bcrypt
- Zod
- Google OAuth

### Development and Testing
- ESLint
- Jest
- Supertest
- Git
- GitHub

## Project Structure

```text
Sweety/
├── .github/
├── backend/
│   ├── prisma/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   └── validators/
│   └── tests/
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       └── services/
│
└── README.md
```

## Prerequisites

Make sure you have installed:

- Node.js
- npm
- PostgreSQL
- Git

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Sweety
```

### 2. Backend Setup

Navigate to the backend folder:

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```env
PORT=5001
DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5432/sweety_db"
JWT_SECRET="your_jwt_secret"
GOOGLE_CLIENT_ID="your_google_client_id"
```

Replace the placeholder values with your actual local configuration.

Run Prisma migrations and generate the Prisma Client using the project's Prisma configuration:

```bash
npx prisma migrate dev
npx prisma generate
```

Start the backend server:

```bash
npm run dev
```

Backend runs at:

`http://localhost:5001`

### 3. Frontend Setup

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder:

```env
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

Start the frontend:

```bash
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## API Documentation

**Base URL:** `http://localhost:5001/api`

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/signup` | Register a new user |
| POST | `/auth/login` | Login using email and password |
| POST | `/auth/google` | Google authentication |

### Blood Glucose Reading APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/readings` | Get all user readings |
| POST | `/readings` | Add a glucose reading |
| PUT | `/readings/:id` | Update a reading |
| DELETE | `/readings/:id` | Delete a reading |

**Example request to add a reading:**

```json
{
  "date": "2026-12-23",
  "slot": "MORNING_FASTING",
  "value": 110
}
```

**Available reading slots:**

- MORNING_FASTING
- AFTER_BREAKFAST
- AFTER_LUNCH
- AFTER_DINNER

### Reports APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/reports/daily?date=2026-12-23` | Get daily report |
| GET | `/reports/month-to-date?date=2026-12-23` | Get month-to-date report |
| GET | `/reports/monthly` | Get previous month's report |

Reports provide:

- Highest glucose reading
- Lowest glucose reading
- Average glucose reading
- Total number of readings

## Authentication

Protected API endpoints require a JWT token.

Include the token in the request header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

## Validation Rules

- Glucose values must be integers between 40 and 600 mg/dL.
- Future dates are not allowed.
- Only one reading is allowed per time slot per day.
- A maximum of four readings is allowed per day.
- Users can access only their own readings.

## Testing

### Backend Tests

```bash
cd backend
npm test
```

### Backend Production Build

```bash
npm run build
```

### Frontend ESLint

```bash
cd frontend
npm run lint
```

### Frontend Production Build

```bash
npm run build
```

## Environment Variables

Do not commit `.env` files or expose database passwords, JWT secrets, or Google OAuth credentials.

Keep environment files in `.gitignore`.

## Author

Developed as part of the Kenpath Junior Full Stack Developer Assignment.