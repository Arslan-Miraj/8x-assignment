# Shopfront

Shopfront is a multi-tenant SaaS storefront. `/docs` is the only source of truth for product behavior, architecture, data, and API contracts.

## Read before changing behavior

- `docs/01-PROJECT-OVREVIEW.md` — product. The filename is spelled `OVREVIEW`.
- `docs/02-PRODUCT-REQUIREMENTS.md` — seller and customer requirements
- `docs/03-FUNCTIONAL-SCOPE.md` — P0, P1, and out of scope
- `docs/04-SYSTEM-ARCHITECTURE.md` — applications, tenancy, storage, deployment
- `docs/05-DATABASE-DESIGN.md` — entities and constraints
- `docs/06-API-SPECIFICATION.md` — HTTP contracts
- `docs/07-USER-FLOWS.md` — seller and customer flows
- `docs/08-MONETIZATION.md` — plans and paywall
- `docs/09-TESTING-STRATEGY.md` — required cases
- `docs/10-PROGRESS-TRACKER.md` — phase status

## Where instructions live

- Shared instructions: this file.
- Frontend rules and skills: `frontend/.cursor/`.
- Backend rules and skills: `backend/.cursor/`.
- Do not put frontend instructions under `backend/`, or backend instructions under `frontend/`.
- Generated Nest skills in `backend/.cursor/skills/nestjs*` are framework notes. `/docs` wins when they disagree.

## Shared constraints

- Do not invent requirements, endpoints, fields, or status values that `/docs` does not define. Record the gap in `docs/10-PROGRESS-TRACKER.md` and stop for a decision.
- Do not build P1 or out-of-scope work while P0 is incomplete.
- If a documented decision must change, update the relevant doc in the same change.

### Security

- Hash passwords. Never return password hashes or secrets.
- Seller functionality requires authentication. Customers remain guests.
- Keep credentials in environment variables. Never commit them.
- Prices, plan limits, and paid activation are decided on the server.

### Multi-tenancy

- One shared database. Every seller-owned record belongs to a store.
- Store ownership comes from the authenticated user, never from client input.
- Public storefronts resolve by unique store slug.
- Block cross-store reads and writes.

### Validation

- Validate input at the boundary before business logic.
- Frontend checks do not replace API validation.

### Error handling

- Use standard HTTP status codes and the consistent error responses required by the API spec.
- Do not hide a failed write behind a success response. Order creation is all-or-nothing.

### Testing

- Follow `docs/09-TESTING-STRATEGY.md` for the behavior you change.
- A change that reads or writes store-owned data needs a tenant-isolation case.

### Maintainability

- Keep the application boundaries in `docs/04-SYSTEM-ARCHITECTURE.md`.
- Do not add an abstraction until a second caller needs it.
- Update `docs/10-PROGRESS-TRACKER.md` when a tracked item changes.

### Code quality

- TypeScript on both applications.
- Use the lint and format scripts already declared in that app's `package.json`.
- Keep the API spec and both apps on the same contract. Do not fork a private copy of it.
