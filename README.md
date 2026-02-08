# URL Shortener API

A NestJS-based service for creating shortened URLs.

## Setup Instructions

### Prerequisites

- Node.js (v20+)
- pnpm
- Docker & Docker Compose

### Installation

1. Install dependencies:
   ```bash
   pnpm install
   ```

2. Start the PostgreSQL database:
   ```bash
   docker-compose -f docker-compose-local.yaml -p url-shortener up -d
   ```

3. Start the application (development mode):
   ```bash
   pnpm start:dev
   ```

The application will start on port `3000` (by default).

## Running Tests

To run unit tests:

```bash
pnpm test
```

To run tests with coverage:

```bash
pnpm test:cov
```

## API Documentation

The API documentation is generated using Swagger.

Once the application is running, visit:
**http://localhost:3000/api**

## Assumptions & Trade-offs

### Random Short Code Generation

**How it works now:**
I am using a random string generator to create short codes (e.g., `a1b2c3`). To ensure uniqueness, the system checks the
database to see if the code already exists. If it does, it tries again up to 10 times.

**The Problem:**
This is "guessing" rather than "generating."

1. **No Guarantee:** If the system gets unlucky and picks existing codes 10 times in a row, the request will fail and
   throw an error.
2. **Performance:** As the database gets full, collisions happen more often, making the API slower because it has to
   keep querying the database to find a free spot.

**A Better Approach (Not implemented):**
A robust solution would use **Base62 encoding** based on the database ID. This converts a unique number (like `1005`)
directly into a string (like `g7z`). This approach guarantees a unique code instantly without needing to check the
database or retry.
