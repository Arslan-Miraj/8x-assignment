
# System Architecture

## 1. Architecture Style
Modular monolith with a shared PostgreSQL database.

## 2. Applications

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui

Responsibilities:
- Seller dashboard.
- Public storefront.
- Cart and checkout.
- API communication.

### Backend
- NestJS
- TypeScript
- Prisma ORM
- PostgreSQL

Responsibilities:
- Authentication.
- Store management.
- Product management.
- Order processing.
- Subscription management.
- Authorization.

## 3. Multi-Tenancy

Use shared database architecture.

Every seller-owned resource must belong to a store.

Store ownership must be derived from authenticated
user context, not trusted from frontend input.

Public storefront requests resolve stores using
their unique slug.

## 4. Application Communication

Frontend communicates with backend through REST APIs.

Backend communicates with PostgreSQL through Prisma.

## 5. File Storage

Use Cloudinary for product images, logos, and banners when `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are set.

Until those variables are set, the API stores the uploaded file and returns a URL on this API.

Store the image URL in PostgreSQL. A collection stores one URL. A product stores one row per image, and the first image is featured.

## 6. Deployment

Frontend: Vercel.
Backend: Suitable Node.js hosting.
Database: Managed PostgreSQL.

## 7. Environment Configuration

Keep secrets in environment variables.

Never commit credentials or API keys.

## 8. Architectural Principles

- Separation of concerns.
- Modular backend structure.
- Reusable frontend components.
- Centralized validation.
- Consistent API responses.
- Explicit authorization.
