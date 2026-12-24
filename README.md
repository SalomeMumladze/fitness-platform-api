# FitTrack Pro — Backend API

A modular REST API for FitTrack Pro, built with NestJS, TypeScript, PostgreSQL and Prisma. It provides authentication, fitness data, workout tracking, scheduling, training analytics and nutrition services for the web client and future mobile applications.

Frontend: [fitness-platform](https://github.com/SalomeMumladze/fitness-platform).

## Core modules

| Domain                | Responsibilities                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------ |
| Authentication        | Account authentication, JWT, password hashing, CAPTCHA and OAuth infrastructure            |
| Profile & onboarding  | Personal data, fitness goals, preferences and onboarding validation                        |
| Exercises             | Exercise catalog, muscle taxonomy, equipment, translations, favorites and custom exercises |
| Foods                 | Food catalog, nutrients, servings, favorites and custom food data                          |
| Nutrition             | Personalized calorie and nutrient target calculations                                      |
| Workout routines      | Routine management, exercise configuration and routine analytics                           |
| Workout sessions      | Session lifecycle, set tracking, history and exercise performance                          |
| Planner               | Scheduled tasks, recurrence, rest days, bulk operations and workout-session integration    |
| Training programs     | Program phases, workout templates, enrollment lifecycle and progress                       |
| Analytics & recovery  | Training statistics, heatmaps, weighted muscle load, estimated recovery and readiness      |
| Planner utilities     | Notes, insights, reminder processing, preferences and ICS export                           |
| Storage & translation | S3-compatible storage integration and translation infrastructure                           |

Advanced planner implementation is under integration testing. The API surface and deployment configuration should be checked against the current branch before production use.

## Technology stack

- **NestJS 11 / TypeScript** — modular API architecture
- **PostgreSQL / Prisma 7 client and PostgreSQL adapter** — relational persistence
- **Passport, JWT, Argon2** — authentication and password hashing
- **class-validator, class-transformer, Zod** — validation
- **NestJS Schedule, Luxon** — planner scheduling and timezone-aware calculations
- **Swagger / OpenAPI** — API documentation infrastructure
- **AWS SDK for S3** — object storage integration
- **Jest** — unit and end-to-end testing infrastructure

## Getting started

### Prerequisites

- Node.js 24 LTS recommended
- npm
- PostgreSQL instance and a dedicated development database
- Provider credentials for optional OAuth, email, storage, translation and CAPTCHA integrations

```bash
git clone https://github.com/SalomeMumladze/fitness-platform-api.git
cd fitness-platform-api
npm ci
```

Create a local `.env` file. A minimal database configuration example is:

```dotenv
DATABASE_URL=postgresql://postgres:password@localhost:5432/fitness_platform
```

Complete the remaining environment variables using the repository's actual configuration schema. Configure authentication secrets, frontend origin/CORS, email, CAPTCHA, OAuth and storage credentials as required by your environment. Do not commit `.env` or real credentials. The example database URL is illustrative, not a complete runnable environment configuration.

### Database setup

The project uses a multi-file Prisma schema and the `prisma7.config.ts` configuration. Use the repository scripts to avoid CLI/client version mismatches.

```bash
npm run db:validate
npm run db:generate
npx prisma migrate dev --config prisma7.config.ts
npm run db:seed
```

If the installed Prisma CLI does not support this configuration, align it with the project's Prisma 7 client and adapter before running migrations. Review seed requirements before running against an existing database.

### Start the API

```bash
npm run start:dev
```

Use the port and global prefix configured in the application bootstrap. If Swagger is enabled, consult the configured documentation route for the exact endpoint contracts.

## Available scripts

| Command               | Description                        |
| --------------------- | ---------------------------------- |
| `npm run start:dev`   | Development server with watch mode |
| `npm run build`       | Compile the NestJS application     |
| `npm run start:prod`  | Run the compiled application       |
| `npm run lint`        | Run ESLint with automatic fixes    |
| `npm run format`      | Format TypeScript files            |
| `npm test`            | Run Jest tests                     |
| `npm run test:e2e`    | Run end-to-end tests               |
| `npm run test:cov`    | Generate coverage reports          |
| `npm run db:validate` | Validate Prisma schema             |
| `npm run db:generate` | Generate Prisma client             |
| `npm run db:studio`   | Inspect development database       |
| `npm run db:seed`     | Seed reference data                |

## Data import utilities

The repository includes dedicated import and preparation scripts for exercise and food datasets.

```bash
npm run foods:import:usda
npm run foods:import:georgian
npm run foods:prepare:local
npm run foods:import:local
npm run foods:translate
npm run exercises:prepare
npm run exercises:import
```

These are optional data operations, not mandatory startup steps. Prepare the required source datasets and provider credentials first. USDA imports can be large and resource-intensive; review the importer configuration and dataset licensing before execution or redistribution.

## Architecture

```text
prisma/
└── schema/                 # Domain-specific Prisma schemas
scripts/                    # Dataset import and preparation utilities
src/
└── modules/
    ├── exercises/
    ├── foods/
    ├── nutrition/
    ├── onboarding/
    ├── planner/
    ├── profile/
    ├── storage/
    ├── translation/
    └── workouts/
        ├── routines/
        └── sessions/
```

Controllers expose HTTP endpoints, DTOs validate requests, services implement domain logic, and mappers shape API responses. Prisma handles persistence. User-owned resources are scoped to the authenticated user, and multi-step workout lifecycle operations use database transactions.

## Planner API overview

Paths below are relative to the configured API prefix.

| Endpoint family                | Purpose                                   |
| ------------------------------ | ----------------------------------------- |
| `/planner/tasks`               | Scheduled workout and rest-day management |
| `/planner/recurrences`         | Recurring workout schedules               |
| `/planner/bulk`                | Bulk task actions                         |
| `/planner/statistics`          | Training analytics                        |
| `/planner/muscle-load`         | Planned and completed muscle load         |
| `/planner/recovery`            | Time-based recovery estimates             |
| `/planner/readiness`           | Daily readiness records                   |
| `/planner/programs`            | Training program management               |
| `/planner/program-enrollments` | Enrollment lifecycle                      |
| `/planner/notes`               | Daily and weekly notes                    |
| `/planner/insights`            | Rule-based training recommendations       |
| `/planner/reminders`           | In-app reminder feed and read state       |
| `/planner/settings`            | Planner preferences                       |
| `/planner/export/calendar`     | ICS calendar export                       |

### Reminder lifecycle

Scheduling a timed workout with reminder offsets creates reminder records. A scheduled NestJS job checks due records every minute and marks eligible reminders as available in the in-app feed. The frontend retrieves the feed and updates read state. Time changes, skipped workouts and program enrollment status affect reminder eligibility.

The API process must be running for scheduled processing. `SENT` currently means available in the application feed, not delivery to a browser, phone or email inbox. Web Push, mobile push and real-time delivery are future extensions.

### Recovery model

Muscle load uses completed and planned sets with primary and secondary muscle weighting. Recovery uses a simplified time-based model. These values are estimates, not physiological measurements or medical recommendations.

## Production considerations

- Validate environment configuration and use strong secrets.
- Restrict CORS and configure HTTPS and secure authentication cookies as appropriate.
- Apply reviewed migrations using `prisma migrate deploy` with the project's compatible CLI/configuration, rather than development migrations.
- Configure database backups, logging and monitoring.
- Keep the reminder worker available and verify multi-instance behavior before horizontal scaling.
- Run integration tests for authorization, session transitions, recurrence, timezones and notification processing.

## Roadmap

- Unified notification service with web and mobile push delivery
- Expanded nutrition logging and progress tracking
- External calendar synchronization
- Stronger integration and end-to-end test coverage
- Production deployment and CI/CD automation

## Author

Developed by [Salome Mumladze](https://github.com/SalomeMumladze).
