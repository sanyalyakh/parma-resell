"""Public read-only catalog endpoints."""
from datetime import datetime, timezone
from flask import Blueprint, jsonify, request, current_app
import os
from sqlalchemy import select

from app.extensions import db
from app.pricing import publication_allowed, DEMO_TICKETS
from app.models import Club, Listing, Match, Seat, SeasonTicket, Venue, VenueSector, VenueZone

bp = Blueprint("catalog", __name__, url_prefix="/api")


def serialize_match(m):
    return {
        "id": m.id, "club_id": m.club_id, "venue_id": m.venue_id,
        "opponent": m.opponent, "starts_at": m.starts_at.isoformat(),
        "status": m.status, "venue_name": db.session.get(Venue, m.venue_id).name,
        "match_type": "home",
    }


@bp.get("/clubs")
def clubs():
    records = db.session.scalars(select(Club).order_by(Club.name, Club.id)).all()
    return jsonify(items=[{"id": c.id, "name": c.name, "slug": c.slug} for c in records])


@bp.get("/matches")
def matches():
    venue_id = request.args.get("venue_id")
    if venue_id is not None and (not venue_id or len(venue_id) > 36):
        return jsonify(error="invalid_venue_id"), 400
    club_id = request.args.get("club_id")
    if club_id is not None and (not club_id or len(club_id) > 36):
        return jsonify(error="invalid_club_id"), 400
    try:
        limit = int(request.args.get("limit", "20"))
        offset = int(request.args.get("offset", "0"))
    except ValueError:
        return jsonify(error="invalid_pagination"), 400
    if not 1 <= limit <= 100 or offset < 0:
        return jsonify(error="invalid_pagination"), 400
    query = select(Match).where(Match.status == "scheduled")
    if club_id:
        query = query.where(Match.club_id == club_id)
    if venue_id:
        query = query.where(Match.venue_id == venue_id)
    records = db.session.scalars(query.order_by(Match.starts_at, Match.id).limit(limit).offset(offset)).all()
    return jsonify(items=[serialize_match(m) for m in records], limit=limit, offset=offset)


@bp.get("/matches/<uuid:match_id>")
def match_detail(match_id):
    match = db.session.get(Match, str(match_id))
    if match is None:
        return jsonify(error="match_not_found"), 404
    return jsonify(serialize_match(match))


def zone_fields(seat, zones):
    zone = zones.get(seat.zone_id)
    return {
        "sector_id": zone.sector_id if zone else None,
        "zone_id": zone.id if zone else None,
        "zone_code": zone.code if zone else None,
        "svg_key": zone.svg_key if zone else None,
    }


def venue_zones(venue_id):
    return {z.id: z for z in db.session.scalars(
        select(VenueZone).where(VenueZone.venue_id == venue_id)
    ).all()}


@bp.get("/venues/<uuid:venue_id>/layout")
def venue_layout(venue_id):
    venue_id = str(venue_id)
    if db.session.get(Venue, venue_id) is None:
        return jsonify(error="venue_not_found"), 404
    sectors = db.session.scalars(select(VenueSector).where(
        VenueSector.venue_id == venue_id
    ).order_by(VenueSector.code)).all()
    zones = sorted(venue_zones(venue_id).values(), key=lambda z: z.code)
    return jsonify(venue_id=venue_id, sectors=[{
        "id": s.id, "code": s.code, "name": s.name,
        "zones": [{"id": z.id, "code": z.code, "name": z.name,
                   "svg_key": z.svg_key} for z in zones if z.sector_id == s.id],
    } for s in sectors])


def public_match_listings(match):
    club = db.session.get(Club, match.club_id)
    starts = match.starts_at
    if starts.tzinfo is None:
        starts = starts.replace(tzinfo=timezone.utc)
    if (not publication_allowed(match)
            or match.status != "scheduled" or starts <= datetime.now(timezone.utc)):
        return []
    records = db.session.execute(
        select(Listing, Seat)
        .join(SeasonTicket, Listing.season_ticket_id == SeasonTicket.id)
        .join(Seat, SeasonTicket.seat_id == Seat.id)
        .where(Listing.match_id == match.id,
               SeasonTicket.club_id == match.club_id,
               Seat.venue_id == match.venue_id,
               SeasonTicket.verification_status == "verified",
               SeasonTicket.season == "2026/27",
               SeasonTicket.provider_ticket_id.in_(DEMO_TICKETS),
               Listing.status.in_(("published", "reserved", "sold")))
        .order_by(Listing.id)
    ).all()
    by_seat = {}
    priority = {"published": 1, "reserved": 2, "sold": 3}
    for listing, seat in records:
        previous = by_seat.get(seat.id)
        if previous is None or priority[listing.status] > priority[previous[0].status]:
            by_seat[seat.id] = (listing, seat)
    return list(by_seat.values())


@bp.get("/matches/<uuid:match_id>/listings")
def match_listings(match_id):
    match = db.session.get(Match, str(match_id))
    if match is None:
        return jsonify(error="match_not_found"), 404
    zones = venue_zones(match.venue_id)
    return jsonify(items=[{
        **zone_fields(seat, zones),
        "id": listing.id, "match_id": match.id, "seat_id": seat.id,
        "sector": seat.sector, "row": seat.row, "number": seat.number,
        "price_kopecks": listing.price_kopecks, "status": listing.status,
    } for listing, seat in public_match_listings(match)
        if listing.status == "published" and match.status == "scheduled"])


@bp.get("/matches/<uuid:match_id>/seats")
def match_seats(match_id):
    match = db.session.get(Match, str(match_id))
    if match is None:
        return jsonify(error="match_not_found"), 404
    seats = db.session.scalars(select(Seat).where(
        Seat.venue_id == match.venue_id
    ).order_by(Seat.sector, Seat.row, Seat.number, Seat.id)).all()
    by_seat = {}
    priority = {"published": 1, "reserved": 2, "sold": 3}
    for listing, seat in public_match_listings(match):
        previous = by_seat.get(seat.id)
        if previous is None or priority[listing.status] > priority[previous.status]:
            by_seat[seat.id] = listing
    zones = venue_zones(match.venue_id)
    items = []
    for seat in seats:
        listing = by_seat.get(seat.id)
        status = ("available" if listing.status == "published" else listing.status) if listing else "unavailable"
        if status == "available" and match.status != "scheduled":
            status = "unavailable"
        is_available = listing is not None and status == "available"
        items.append({
            **zone_fields(seat, zones),
            "id": seat.id, "venue_id": seat.venue_id,
            "sector": seat.sector, "row": seat.row, "number": seat.number,
            "status": status,
            "listing_id": listing.id if is_available else None,
            "price_kopecks": listing.price_kopecks if is_available else None,
        })
    return jsonify(items=items)
