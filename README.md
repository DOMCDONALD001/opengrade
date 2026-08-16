# Opengrade

Opengrade is a K–12 student information system and gradebook for schools: campuses, classes, rosters, assignments, assessments, and family access in one place.

**Denim Technologies LLC · 2016–2026**

Live demo: [https://opengrade.servernodeone1.workers.dev](https://opengrade.servernodeone1.workers.dev)

## Description

Opengrade is built for teachers, school administrators, students, and parents. Admins can create schools and classes, teachers can run a live gradebook and tests, and students can take timed assessments in the browser. Data is stored locally in the browser (`localStorage`) so you can run it without a database.

What you can do:

- Manage schools, marking periods, teachers, students, and classes
- Enter grades in a spreadsheet-style gradebook
- Build tests (multiple choice, short answer, equation, graph, passages, and more)
- Give timed tests with a live countdown
- Share files, discussions, attendance, and reports
- Sign in as admin, teacher, student, or parent

## Requirements

- Node.js 22 or newer
- npm

## Run locally

```bash
git clone https://github.com/DOMCDONALD001/opengrade.git
cd opengrade
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). Log in with one of the demo accounts below.

## Demo accounts

Password is `demo` unless noted.

| Email | Password | Role |
|---|---|---|
| owner@opengrade.pro | owner99 | Platform admin (no schools yet — create your own) |
| admin@opengrade.pro | demo | School admin (Opengrade Middle + Westside) |
| admin.riverside@opengrade.pro | demo | School admin (Riverside) |
| teacher@opengrade.pro | demo | Teacher |
| maya.chen@opengrade.k12 | demo | Student |
| parent@opengrade.pro | demo | Parent |

Student emails use the school name, for example `maya.chen@opengrade.k12`.

Data stays in your browser. On the Account page, use **Reset demo data** to start over.

## Deploy (Cloudflare Workers)

```bash
npm install
npm run deploy
```

That builds the app and publishes it with Wrangler. The worker name is `opengrade` (`wrangler.jsonc`). This project is set up for a `workers.dev` URL.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Local development server |
| `npm run build` | Typecheck and production build |
| `npm run preview` | Preview the production build |
| `npm run deploy` | Build and deploy to Cloudflare Workers |

## Company

Opengrade is a product of **Denim Technologies LLC**.

© 2016–2026 Denim Technologies LLC. All rights reserved.
