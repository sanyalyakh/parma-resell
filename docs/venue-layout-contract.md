# Venue layout API

All existing fields remain unchanged. Both GET /api/matches/{id}/seats and
GET /api/matches/{id}/listings add sector_id, zone_id, zone_code and svg_key
(string or null). Listing identifiers remain listing IDs; seat_id identifies
the physical seat. The four mapping fields are derived from the same Seat.
Unmapped seats return four nulls; do not infer a zone from row or seat number.

GET /api/venues/{venue_id}/layout returns {venue_id, sectors: [{id, code,
name, zones: [{id, code, name, svg_key}]}]}. Unknown venue returns 404.
Empty sectors means no layout has been imported. SVG keys are unique per venue.
Frontend selects by zone_id and highlights the corresponding svg_key.

## Import
Apply migration 0005_venue_layout first. Existing seat IDs and ticket/listing
references are retained. No real arena mapping is seeded.

Prepare JSON from a verified operator registry, explicitly matching existing
seat UUIDs and exact legacy sector/row/number strings. Example structure
(synthetic values only; not a Molot mapping):

```json
{"sectors":[{"code":"TEST","name":"Test sector","zones":[{"code":"TEST-main","name":"Test zone","svg_key":"TEST-main","provider_zone_id":"optional-provider-id"}]}],"seats":[{"seat_id":"existing-seat-uuid","sector":"TEST","row":"1","number":"12","zone_code":"TEST-main","provider_seat_id":"optional-provider-seat-id"}]}
```

```sh
flask --app wsgi:app db upgrade
flask --app wsgi:app import-venue-layout VENUE_UUID verified-layout.json
flask --app wsgi:app import-venue-layout VENUE_UUID verified-layout.json --apply
```

Default dry run rolls back. Apply is transactional. Reimport preserves IDs for
existing codes. Unknown/foreign seats, position mismatch, duplicate mappings
and conflicting unique keys fail. Import maps existing seats only; it does not
create/delete seats or remove omitted mappings. Use a trusted operator export
and review the SVG key correspondence before applying. The operator's complete
Molot seat registry is still required. Layout versioning and event-specific
configurations are future work; current layout is venue-wide. Existing
seat-position uniqueness is retained until authoritative data confirms whether
duplicate labels across zones need support.
