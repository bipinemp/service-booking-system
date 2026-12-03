# Service Booking & Order Management System

A full-stack Service Booking and Order Management System built with **FastAPI**, **SQLAlchemy**, **Alembic**, **PostgreSQL**, **Next.js (TypeScript)**, and **Tailwind CSS**.

## Open-Source References Used

To avoid reinventing boilerplate and follow proven conventions while keeping the codebase simple and extensible:
- **Backend boilerplate & patterns**: [`fastapi/full-stack-fastapi-template`](https://github.com/fastapi/full-stack-fastapi-template) (`app/core/{config,db,security}`, `app/api/{deps,main,routes}`, `alembic/` layout, `pytest` fixture structure) and domain-service separation from [`zhanymkanov/fastapi-best-practices`](https://github.com/zhanymkanov/fastapi-best-practices) (implemented using pure SQLAlchemy 2.0 + Pydantic v2).
- **Frontend layout & dashboard patterns**: [`Kiranism/next-shadcn-dashboard-starter`](https://github.com/Kiranism/next-shadcn-dashboard-starter) (Next.js App Router dashboard shell, reusable status badges, table/card views, and form/loading/empty states, stripped down to lightweight React Context + `fetch` without extra dependencies).

---

## Architecture Overview

- **`backend/`**: Modular FastAPI service:
  - `app/core/`: Environment config (`pydantic-settings`), SQLAlchemy engine/session, `bcrypt` + `PyJWT` security helpers, centralized exception handlers, and structured logging.
  - `app/models.py`: `User`, `Service`, and `Booking` SQLAlchemy ORM models with constraints, indexes, and timestamps.
  - `app/schemas/`: Pydantic v2 request/response DTOs and pagination wrapper.
  - `app/services/`: Business rules (booking validation, price snapshot, strict status transitions).
  - `app/api/`: Route modules (`auth`, `services`, `bookings`, `admin`, `users`) and RBAC dependencies (`get_current_user`, `require_admin`).
  - `alembic/`: Schema migrations (`0001_initial_schema.py`).
- **`frontend/`**: Next.js App Router + TypeScript + Tailwind CSS:
  - Role-aware navigation shell (`AppShell`) and route guard (`ProtectedRoute`).
  - Typed `fetch` API client (`src/lib/api.ts`) with JWT persistence and consistent error handling.
  - Customer & Admin pages covering authentication, catalog search/filter/sort/pagination, booking creation/cancellation, and admin service/order management.

---

## Database Schema (ER Diagram)

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : places
    SERVICES ||--o{ BOOKINGS : "booked for"

    USERS {
        int id PK
        string email UK
        string full_name
        string hashed_password
        enum role "customer | admin"
        bool is_active
        datetime created_at
        datetime updated_at
    }

    SERVICES {
        int id PK
        string name
        text description
        string category
        decimal price
        int duration_minutes
        bool is_active
        datetime created_at
        datetime updated_at
    }

    BOOKINGS {
        int id PK
        int customer_id FK
        int service_id FK
        datetime scheduled_at
        enum status "PENDING | CONFIRMED | IN_PROGRESS | COMPLETED | CANCELLED"
        text notes
        decimal total_price
        datetime created_at
        datetime updated_at
    }
```

### Booking Status Transitions
- `PENDING` → `CONFIRMED` | `CANCELLED`
- `CONFIRMED` → `IN_PROGRESS` | `CANCELLED`
- `IN_PROGRESS` → `COMPLETED`
- `COMPLETED` / `CANCELLED` → Terminal states (cannot be reopened via standard workflow)

---

## Quick Start (Docker Compose)

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- Swagger UI: http://localhost:8000/docs

Docker automatically runs `alembic upgrade head` and seeds demo users & sample services.

---

## Local Development Setup

### 1. Backend
```bash
cd backend
cp .env.example .env
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Run migrations and seed sample data (ensure DATABASE_URL points to PostgreSQL or SQLite)
alembic upgrade head
python -m app.seed

# Start server
uvicorn app.main:app --reload --port 8000
```

Run backend tests:
```bash
cd backend
.venv/bin/pytest -v
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

---

## Demo Credentials (Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@example.com` | `Admin@123` |
| **Customer** | `customer@example.com` | `Customer@123` |

---

## Main API Endpoints (`/api/v1`)

| Module | Method & Path | Access | Description |
| :--- | :--- | :--- | :--- |
| Auth | `POST /auth/register` | Public | Register customer account |
| Auth | `POST /auth/login` | Public | Authenticate and receive JWT |
| Auth | `GET /auth/me` | Authenticated | Get current user profile |
| Services | `GET /services` | Public | Search, filter, sort, paginate services |
| Services | `GET /services/{id}` | Public | Get single service details |
| Services | `POST /services` | Admin | Create service |
| Services | `PATCH /services/{id}` | Admin | Update service / toggle active |
| Services | `DELETE /services/{id}` | Admin | Delete or deactivate if booked |
| Bookings | `POST /bookings` | Authenticated | Create a booking |
| Bookings | `GET /bookings` | Authenticated | List personal bookings |
| Bookings | `GET /bookings/{id}` | Owner / Admin | Get booking details |
| Bookings | `POST /bookings/{id}/cancel` | Owner / Admin | Cancel `PENDING` or `CONFIRMED` booking |
| Admin | `GET /admin/bookings` | Admin | Filter & list all bookings |
| Admin | `PATCH /admin/bookings/{id}/status` | Admin | Transition booking status |
| Admin | `GET /admin/stats` | Admin | Dashboard KPI counts & revenue |
| Users | `GET /users` | Admin | Paginated list of users |
