# Seller listings API (automatic pricing)

All endpoints require Authorization: Bearer <access_token>.
GET /api/my/tickets and GET /api/my/listings retain their response fields.
GET /api/my/tickets/{ticket_id}/eligible-matches returns items with existing match fields plus price_kopecks; unpriced matches are excluded.
POST /api/my/listings accepts only {"season_ticket_id":"UUID","match_id":"UUID"}; returns 201 {"listing": {...}} with existing expanded listing fields and server-calculated price, status draft.
PATCH /api/my/listings/{listing_id} accepts only {"season_ticket_id":"UUID"}; returns 200 with same listing envelope. Match and listing ID stay unchanged.
GET /api/my/listings/{listing_id}/eligible-tickets returns {"items":[...]} with existing ticket fields plus price_kopecks. Includes current ticket if eligible.
DELETE /api/my/listings/{listing_id} has no body; returns 200 {"deleted":true,"listing_id":"UUID"}. Only owned draft with no orders in development, ALLOW_DEMO_SEED=1, parma-demo/mock club.
Existing withdraw endpoint unchanged. Demo publication enabled; reservations and payment remain disabled.
Price is the stored match/seat base tariff (integer kopecks), currently only demo. No real tariff source. Missing price returns 409 price_not_available; preview excludes unpriced options. Client price rejected with 400 price_is_read_only. PATCH extra fields: 400 immutable_field. POST extra fields: 400 invalid_listing. Ownership errors 404; duplicate, invalid state, unverified ticket, unavailable match or linked orders 409; demo deletion disabled 403. Existing authentication errors unchanged.
Run flask --app wsgi:app db upgrade before seed-demo. Set APP_ENV=development and ALLOW_DEMO_SEED=1. Seed adds a second verified ticket for the first demo holder and inserts missing tariffs without overwriting existing ones. Existing listing prices are not repriced until an explicit edit. Season-specific entitlement still awaits provider integration.

POST /api/my/listings/{listing_id}/publish: no request body; 200 {"listing": {...}} with status published. Owned draft only, or repeat published request if still eligible. Demo environment and designated fixture events/tickets only, verified season 2026/27, future scheduled match, no orders, no competing published/reserved/sold seat, existing server tariff. Reprices on first publication. Errors: 403 publication_disabled; 404 listing_not_found, ticket_not_found, match_not_found_for_ticket; 409 listing_not_publishable, listing_has_orders, ticket_not_verified, match_not_available, listing_already_exists, ticket_not_eligible_for_demo, seat_conflict, price_not_available. Published listings remain noneditable/nondeletable; withdraw still requires provider cancellation. No real admission rights transferred.
