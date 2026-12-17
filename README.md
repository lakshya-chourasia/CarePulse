# CarePulse

[Open the live demo](https://carepulse-kappa-sandy.vercel.app/) · [API health check](https://carepulse-kappa-sandy.vercel.app/api/health) · [Django backend](django_backend/README.md)

CarePulse lets clinicians manage patient records, maintain a shared doctor directory and assign doctors to patients. The React workspace and Django REST API run on Vercel. Supabase hosts the PostgreSQL database.

**Use fictional data only.** This is a demonstration project. It has not been reviewed for real clinical use.

## Try the workflow

1. Create an account with an email address and password.
2. Add a fictional patient and a doctor with a unique email and license number.
3. Open **Patient-Doctor Mappings** and assign the doctor to the patient.
4. Sign out and back in to check that the assignment persists.

Patient records belong to the account that created them. Signed-in users can browse the shared doctor directory. Only the creator can edit or delete a doctor.

## Run locally

Install Node.js 22.15 or newer and Bun 1.4. Use a separate Supabase project for development.

```sh
git clone https://github.com/lakshya-chourasia/CarePulse.git
cd CarePulse
bun install --frozen-lockfile
cp .env.example .env
```

### Connect PostgreSQL

1. In a **new, empty Supabase database**, run [database/bootstrap.sql](database/bootstrap.sql) once in the SQL Editor. It creates four tables, indexes, row-level policies and a restricted server role. Do not rerun it against an existing installation.
2. Store the returned `jwt_secret` as `JWT_SECRET`. Use the returned `db_password` for the application role in the transaction pooler URL below. Find the project reference and pooler host under **Connect → Transaction pooler**.
3. Put the two values in the local `.env` file. Keep both out of Git and client-side variables.

```dotenv
DATABASE_URL=postgresql://carepulse_app.PROJECT_REF:DB_PASSWORD@POOLER_HOST:6543/postgres?sslmode=verify-full
JWT_SECRET=YOUR_GENERATED_SIGNING_SECRET
```

The server verifies the Supabase pooler certificate using the bundled public CA. The API enforces record ownership. Clients should never connect directly with the server role.

### Start and verify

```sh
bun run dev
```

Open [localhost:3000](http://localhost:3000). The development server serves both the frontend and API. The health endpoint checks the running process and configuration flags. Register and sign in to verify database connectivity.

| Command | Purpose |
| --- | --- |
| `bun run lint` | Check TypeScript |
| `bun run test` | Test validation, password hashing and JWT handling |
| `bun run build` | Generate the serverless handler and build the frontend |
| `NODE_ENV=production bun run start` | Serve the production build locally |

## API reference

Send JSON request bodies. For protected routes, include `Authorization: Bearer <access-token>`. Registration and login return the user, access token and refresh token.

| Path | Methods | Purpose |
| --- | --- | --- |
| `/api/health` | GET | Check API availability |
| `/api/auth/register`, `/api/auth/login` | POST | Create an account or sign in |
| `/api/auth/me` | GET, PUT | Read or update your profile |
| `/api/patients`, `/api/doctors` | GET, POST | List or create records |
| `/api/patients/:id`, `/api/doctors/:id` | GET, PUT, DELETE | Read, update or remove a record |
| `/api/mappings` | GET, POST | List or create assignments |
| `/api/mappings/:patientId` | GET | List a patient's doctors |
| `/api/mappings/:id` | DELETE | Remove an assignment by mapping ID |

## Deployment

Import the repository into Vercel with the Vite preset. Set `DATABASE_URL` and `JWT_SECRET` as production secrets and redeploy. [vercel.json](vercel.json) routes API requests to [Django WSGI](api/django.py). Production uses the existing Supabase tables through Django ORM. Do not run standalone migrations against those tables.

**Optional Google sign-in** uses Firebase Authentication. Enable Google as a provider and add the exact production hostname to Firebase Authentication’s authorized domains. Preview hostnames are separate. For a fork, use your own Firebase web app settings from [.env.example](.env.example) and match `FIREBASE_PROJECT_ID` to `VITE_FIREBASE_PROJECT_ID`. Email and password sign-in uses Django and SimpleJWT.

The [Django REST Framework implementation](django_backend/README.md) also runs locally with its own migrations on an empty PostgreSQL database. The Bun development server uses Express for local compatibility.
