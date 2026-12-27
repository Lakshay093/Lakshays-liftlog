# ⚡ Lakshays Liftlog

**Android and iOS** · [Lakshay’s LiftLog](mobile/README.md) includes private setup, installation, data migration and build instructions. [Verification report](mobile/VERIFICATION.md)

## Original web application

> **Track every rep. Build every week. Progress without guesswork.**

An ultra-premium, full-stack personal gym progressive overload tracker and nutrition diary designed specifically for **one user** (no authentication, registration, or roles required). Built with a state-of-the-art dark glassmorphism design, responsive layouts, automated 1-Rep-Max calculation, streak tracking, smart analytics, and instant data portability.

---

## 🏗️ System Architecture & Tech Stack

```
                     ┌────────────────────────────────┐
                     │          Web Browser           │
                     │  (Next.js 16 Client Components) │
                     └───────────────┬────────────────┘
                                     │ HTTP / REST APIs
                                     ▼
                     ┌────────────────────────────────┐
                     │         Next.js Server         │
                     │     (App Router API Routes)    │
                     └───────────────┬────────────────┘
                                     │ Prisma ORM
                                     ▼
                     ┌────────────────────────────────┐
                     │      Database Persistence      │
                     │    (SQLite / PostgreSQL)       │
                     └────────────────────────────────┘
```

### Stack Components
* **Core Framework**: [Next.js 16.2.6](https://nextjs.org/) (App Router, Turbopack, Server-Side API Handlers)
* **Language**: [TypeScript 5](https://www.typescriptlang.org/) (Strict compilation, type validation)
* **Styling**: [Vanilla CSS](https://developer.mozilla.org/en-US/docs/Web/CSS) (Tailored HSL theme, custom CSS variables, responsive design, dark mode)
* **Database & ORM**: [Prisma ORM 5.22.0](https://www.prisma.io/) (Postgres / SQLite adapters)
* **Data Visualization**: [Recharts 3.8.1](https://recharts.org/) (Responsive Line & Bar Charts, Custom Tooltips)
* **Icons**: [Lucide React 1.16.0](https://lucide.dev/) (Clean SVG vector icons)
* **Animations**: [Framer Motion 12.40.0](https://www.framer.com/motion/) (Smooth layout transitions and micro-interactions)

---

## 🗄️ Database Schema & Models

Below is the Entity Relationship Diagram (ERD) mapping the workout logs, exercises, sets, progress records, goals, and nutrition plans:

```mermaid
erDiagram
    WorkoutDay ||--o{ WorkoutExercise : "has"
    Exercise ||--o{ WorkoutExercise : "participates"
    WorkoutExercise ||--o{ WorkoutSet : "contains"
    Exercise ||--o{ ProgressRecord : "tracks"
    
    WorkoutDay {
        string id PK
        DateTime date UK
        Float totalCalories
        Float protein
        Float carbs
        Float fats
        Float waterIntake
        Float bodyWeight
        Int workoutDuration
        string mood
        Int energyLevel
        Boolean isRestDay
        string notes
        string dietNotes
        DateTime createdAt
        DateTime updatedAt
    }

    Exercise {
        string id PK
        string name
        string muscleGroup
        string equipment
        Int defaultSets
        Int defaultReps
        string instructions
        Boolean isCustom
        DateTime createdAt
        DateTime updatedAt
    }

    WorkoutExercise {
        string id PK
        string workoutDayId FK
        string exerciseId FK
        string notes
        Int order
        DateTime createdAt
        DateTime updatedAt
    }

    WorkoutSet {
        string id PK
        string workoutExerciseId FK
        Int setNumber
        Float weight
        Int reps
        Int restTime
        Boolean completed
        DateTime createdAt
        DateTime updatedAt
    }

    ProgressRecord {
        string id PK
        string exerciseId FK
        DateTime date
        Float maxWeight
        Float totalVolume
        Int bestReps
        Float estimatedOneRepMax
        Boolean isPersonalRecord
        DateTime createdAt
        DateTime updatedAt
    }

    Goal {
        string id PK
        string title
        string description
        Float targetValue
        Float currentValue
        string unit
        string category
        DateTime deadline
        Boolean achieved
        DateTime achievedAt
        DateTime createdAt
        DateTime updatedAt
    }

    DietPlan {
        string id PK
        string mode
        Float targetCalories
        Float targetProtein
        Float targetCarbs
        Float targetFats
        string workoutSplit
        string notes
        Boolean isActive
        DateTime createdAt
        DateTime updatedAt
    }
```

---

## 🔌 API Endpoint Documentation

### 1. Workout Days
* **`GET /api/workout-days`**
  * **Query Params**: `date` (YYYY-MM-DD), `month` (YYYY-MM), `limit` (Int)
  * **Response**: Fetches workouts grouped by month, selected date, or latest records.
* **`POST /api/workout-days`**
  * **Payload**:
    ```json
    {
      "date": "2026-05-24T00:00:00.000Z",
      "totalCalories": 2500,
      "protein": 160,
      "carbs": 300,
      "fats": 70,
      "waterIntake": 3,
      "bodyWeight": 75.5,
      "workoutDuration": 60,
      "mood": "great",
      "energyLevel": 5,
      "isRestDay": false,
      "notes": "Leg day felt great"
    }
    ```
  * **Response**: Creates or updates (`upsert`) a day entry.

### 2. Exercises Library
* **`GET /api/exercises`**
  * **Response**: List of all 44 seeded exercises + custom ones, filtered by muscle groups.
* **`POST /api/exercises`**
  * **Payload**: `{ "name": "Chest Fly", "muscleGroup": "Chest", "equipment": "Cables" }`
  * **Response**: Creates a custom exercise in the library.

### 3. Workout Exercises & Sets
* **`POST /api/workout-exercises`**
  * **Payload**: `{ "workoutDayId": "day-id", "exerciseId": "ex-id" }`
  * **Response**: Links an exercise to a workout day.
* **`PATCH /api/workout-exercises/[id]`**
  * **Payload**:
    ```json
    {
      "notes": "Increase weight next week",
      "sets": [
        { "setNumber": 1, "weight": 80, "reps": 8, "restTime": 90, "completed": true }
      ]
    }
    ```
  * **Response**: Re-syncs the exercise sets and notes. Auto-calculates PR volume.

### 4. Dashboard Stats
* **`GET /api/dashboard`**
  * **Response**: Streak counts, weekly volumes, Consistency score, 7-day calories trend, weight history, and PR achievements.

### 5. Smart Analytics
* **`GET /api/analytics`**
  * **Query Params**: `days` (Int), `exerciseId` (String)
  * **Response**: Dynamic data arrays for volume charts, muscle group balance breakdowns, and historical estimated 1RM calculations.

---

## 🎯 Algorithms & Formulas

### 1-Rep Max (1RM) Calculation
The application implements the **Epley Formula** to estimate the absolute single-rep capability based on set variables:
$$\text{Estimated 1RM} = \text{Weight} \times \left(1 + \frac{\text{Reps}}{30}\right)$$
*Note: Calculated automatically for sets where $\text{Reps} > 1$ and stored in `ProgressRecord` updates.*

### Progressive Overload Track
Each time a set is finished, the system computes total volume:
$$\text{Total Set Volume} = \text{Weight} \times \text{Reps}$$
If the Estimated 1RM or maximum weight exceeds historical progress records for that exercise, the `isPersonalRecord` flag is raised, triggering golden award badges.

---

## 💾 Data Export Structure (CSV Data Dictionary)

Clicking the **Export Workouts as CSV** button on the Settings page generates a set-by-set breakdown of your logs.

| Column | Data Type | Description |
|---|---|---|
| **Date** | Date String | Date of the workout (Local format) |
| **Exercise** | String | Name of the exercise performed |
| **Muscle Group** | String | Targeted muscle group (e.g. Chest, Quads, Back) |
| **Set No.** | Integer | Chronological set index (1, 2, 3...) |
| **Weight (kg)** | Float | Weight lifted in kilograms |
| **Reps** | Integer | Number of repetitions performed |
| **Rest (s)** | Integer | Target rest duration in seconds between sets |
| **Duration (min)**| Integer | Total duration of the workout day |
| **Mood** | String | Logged emotional state ("great", "okay", "tired"...) |
| **Energy Level** | Integer | Rated physical energy level (1-5) |
| **Exercise Notes**| String | Specific technique notes or feedback for this exercise |
| **Calories (kcal)**| Float | Daily caloric intake logged on that day |
| **Protein (g)** | Float | Daily protein intake logged |
| **Carbs (g)** | Float | Daily carbohydrate intake logged |
| **Fats (g)** | Float | Daily fat intake logged |
| **Body Weight (kg)**| Float | Registered body weight on that day |

---

## 🛠️ Local Installation & Development

### 1. Environment Configuration
Create a `.env` file in the root directory:
```bash
DATABASE_URL="file:./prisma/dev.db"
```

### 2. Dependency Resolution & Setup
```bash
# Install NPM packages
npm install

# Push the schema definitions to SQLite
npx prisma db push

# Seed the exercise database (44 items)
npx ts-node -P tsconfig.seed.json prisma/seed.ts
```

### 3. Startup Options
* **Development Server (Turbopack)**:
  ```bash
  npm run dev
  # Server launches at http://localhost:3000
  ```
* **Production Build Compilation**:
  ```bash
  npm run build
  npm run start
  ```
* **Prisma GUI Database Studio**:
  ```bash
  npm run db:studio
  # Database viewer launches at http://localhost:5555
  ```
* **Desktop Batch Launcher**: Double-click the [`run-liftlog.bat`](file:///c:/Users/lakshay/OneDrive%20-%20Chandigarh%20University/Documents/Gym%20Planner/run-liftlog.bat) file in your `Gym Planner` folder to auto-start the local server and launch your web browser.

---

## 🌐 Full-Stack Cloud Deployment Guide

Follow this guide to move your project from local development to a hosted online environment with a live server and cloud database.

### Prerequisites
1. Create a free account at [GitHub](https://github.com/).
2. Create a free account at [Vercel](https://vercel.com/) (Serverless Application Hosting).
3. Create a free account at [Neon.tech](https://neon.tech/) (Serverless PostgreSQL Database).

---

### Step 1: Switch Prisma Database Provider
SQLite is a file-based database and cannot be used in serverless deployments like Vercel because serverless runtimes are read-only and ephemeral. You must change your provider to PostgreSQL.

1. Open [`prisma/schema.prisma`](file:///c:/Users/lakshay/OneDrive%20-%20Chandigarh%20University/Documents/Gym%20Planner/lakshay-liftlog/prisma/schema.prisma).
2. Change the `datasource db` block:
   ```diff
   datasource db {
   -  provider = "sqlite"
   +  provider = "postgresql"
      url      = env("DATABASE_URL")
   }
   ```

---

### Step 2: Create a Cloud PostgreSQL Database on Neon
1. Log into **Neon.tech**.
2. Click **Create Project**.
3. Name your project (e.g., `lakshays-liftlog-db`) and select a region closest to you.
4. Copy the connection string provided in your dashboard. It will look like this:
   ```env
   postgresql://[user]:[password]@[hostname]/neondb?sslmode=require
   ```

---

### Step 3: Push Code to GitHub
Initialize your Git repository, commit your files, and push them to a private GitHub repository:
```bash
# Initialize git repository
git init

# Add remote origin
git remote add origin https://github.com/your-username/lakshays-liftlog.git

# Stage and commit your files
git add .
git commit -m "feat: configure PostgreSQL and ready for deployment"

# Push code to branch
git branch -M main
git push -u origin main
```

---

### Step 4: Provision & Deploy on Vercel
1. Go to your **Vercel Dashboard** and click **Add New** → **Project**.
2. Select your `lakshays-liftlog` repository from GitHub.
3. Expand **Environment Variables** and add:
   * **Key**: `DATABASE_URL`
   * **Value**: *[Paste your Neon PostgreSQL connection string]*
4. Click **Deploy**. Vercel will build the static pages, compile TypeScript, configure route handlers, and launch your live application link!

---

### Step 5: Migrate and Seed your Production Database
After Vercel finishes deploying, run these commands in your local project terminal (with the updated `DATABASE_URL` in your `.env` file pointing to Neon) to create the database tables and seed the 44 exercises:
```bash
# Push database schema to Neon
npx prisma db push

# Seed exercises to your online database
npx ts-node -P tsconfig.seed.json prisma/seed.ts
```

*Your Lakshays Liftlog app is now online, persistent, and accessible from any smartphone, tablet, or web browser!*
