"""Holder workflows. Provider verification is required before public resale."""
from datetime import datetime, timezone

from flask import Blueprint, g, jsonify, request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.auth import require_auth
from app.extensions import db
from app.models import Listing, Match, SeasonTicket, Seat, Venue, Order
from app.pricing import calculate_price, demo_allowed, publication_allowed, DEMO_TICKETS

bp = Blueprint("holder", __name__, url_prefix="/api")


def error(message, status):
    return jsonify(error=message), status


def ticket_json(t):
    seat = db.session.get(Seat, t.seat_id)
    venue = db.session.get(Venue, seat.venue_id)
    return {"id": t.id, "club_id": t.club_id, "seat_id": t.seat_id,
            "season": t.season, "verification_status": t.verification_status,
            "sector": seat.sector, "row": seat.row, "number": seat.number,
            "venue_id": venue.id, "venue_name": venue.name}


def match_json(match):
    venue = db.session.get(Venue, match.venue_id)
    starts = match.starts_at
    if starts.tzinfo is None:
        starts = starts.replace(tzinfo=timezone.utc)
    return {"id": match.id, "club_id": match.club_id, "opponent": match.opponent,
            "starts_at": starts.isoformat(), "status": match.status,
            "venue_id": venue.id, "venue_name": venue.name, "match_type": "home"}


def listing_json(item):
    ticket = db.session.get(SeasonTicket, item.season_ticket_id)
    match = db.session.get(Match, item.match_id)
    seat = ticket_json(ticket)
    event = match_json(match)
    return {"id": item.id, "match_id": item.match_id,
            "season_ticket_id": item.season_ticket_id,
            "price_kopecks": item.price_kopecks, "status": item.status,
            **{k: seat[k] for k in ("sector", "row", "number", "season")},
            **{k: event[k] for k in ("opponent", "starts_at", "venue_id", "venue_name")}}


@bp.get("/my/tickets/<ticket_id>/eligible-matches")
@require_auth
def eligible_matches(ticket_id):
    ticket = db.session.get(SeasonTicket, ticket_id)
    if ticket is None or ticket.holder_id != g.current_user.id:
        return error("ticket_not_found", 404)
    if ticket.verification_status != "verified":
        return error("ticket_not_verified", 409)
    seat = db.session.get(Seat, ticket.seat_id)
    existing = select(Listing.match_id).where(Listing.season_ticket_id == ticket.id)
    records = db.session.scalars(select(Match).where(
        Match.club_id == ticket.club_id, Match.venue_id == seat.venue_id,
        Match.status == "scheduled", Match.starts_at > datetime.now(timezone.utc),
        ~Match.id.in_(existing)
    ).order_by(Match.starts_at, Match.id)).all()
    return jsonify(items=[dict(match_json(m), price_kopecks=price)
                          for m in records
                          if (price := calculate_price(m, seat.id)) is not None])


@bp.get("/my/tickets")
@require_auth
def my_tickets():
    records = db.session.scalars(
        select(SeasonTicket).where(SeasonTicket.holder_id == g.current_user.id)
        .order_by(SeasonTicket.created_at, SeasonTicket.id)
    ).all()
    return jsonify(items=[ticket_json(t) for t in records])


@bp.post("/my/tickets")
@require_auth
def claim_ticket():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error("invalid_json", 400)
    club_id, seat_id, season, provider_id = (
        payload.get("club_id"), payload.get("seat_id"),
        payload.get("season"), payload.get("provider_ticket_id"),
    )
    if any(not isinstance(x, str) or not x.strip() or len(x) > 150
           for x in (club_id, seat_id, season, provider_id)):
        return error("invalid_ticket_claim", 400)
    if len(club_id) > 36 or len(seat_id) > 36 or len(season) > 20:
        return error("invalid_ticket_claim", 400)
    seat = db.session.get(Seat, seat_id)
    venue = db.session.get(Venue, seat.venue_id) if seat else None
    if venue is None or venue.club_id != club_id:
        return error("seat_not_found_for_club", 404)
    ticket = SeasonTicket(
        holder_id=g.current_user.id, club_id=club_id, seat_id=seat_id,
        season=season.strip(), provider_ticket_id=provider_id.strip(),
        verification_status="pending",
    )
    db.session.add(ticket)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return error("ticket_already_claimed", 409)
    return jsonify(ticket=ticket_json(ticket)), 201


@bp.get("/my/listings")
@require_auth
def my_listings():
    records = db.session.scalars(
        select(Listing).join(SeasonTicket).where(
            SeasonTicket.holder_id == g.current_user.id
        ).order_by(Listing.created_at, Listing.id)
    ).all()
    return jsonify(items=[listing_json(item) for item in records])


def validate_ticket(ticket_id, match, exclude_id=None):
    ticket = db.session.get(SeasonTicket, ticket_id)
    if ticket is None or ticket.holder_id != g.current_user.id:
        return None, ("ticket_not_found", 404)
    if ticket.verification_status != "verified":
        return None, ("ticket_not_verified", 409)
    if match is None or match.club_id != ticket.club_id or match.venue_id != db.session.get(Seat, ticket.seat_id).venue_id:
        return None, ("match_not_found_for_ticket", 404)
    starts = match.starts_at
    if starts.tzinfo is None:
        starts = starts.replace(tzinfo=timezone.utc)
    if match.status != "scheduled" or starts <= datetime.now(timezone.utc):
        return None, ("match_not_available", 409)
    query = select(Listing.id).where(Listing.season_ticket_id == ticket.id, Listing.match_id == match.id)
    if exclude_id is not None:
        query = query.where(Listing.id != exclude_id)
    if db.session.scalar(query) is not None:
        return None, ("listing_already_exists", 409)
    return ticket, None


def owned_listing(listing_id):
    return db.session.scalar(select(Listing).join(SeasonTicket).where(
        Listing.id == listing_id, SeasonTicket.holder_id == g.current_user.id
    ).with_for_update(of=Listing))


def has_orders(listing):
    return db.session.scalar(select(Order.id).where(Order.listing_id == listing.id).limit(1)) is not None


def save_listing(listing, status):
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return error("listing_already_exists", 409)
    return jsonify(listing=listing_json(listing)), status


@bp.post("/my/listings")
@require_auth
def create_listing():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error("invalid_json", 400)
    if "price_kopecks" in payload:
        return error("price_is_read_only", 400)
    if set(payload) != {"season_ticket_id", "match_id"}:
        return error("invalid_listing", 400)
    ticket_id, match_id = payload["season_ticket_id"], payload["match_id"]
    if any(not isinstance(x, str) or not x or len(x) > 36 for x in (ticket_id, match_id)):
        return error("invalid_listing", 400)
    match = db.session.get(Match, match_id)
    ticket, failure = validate_ticket(ticket_id, match)
    if failure:
        return error(*failure)
    price = calculate_price(match, ticket.seat_id)
    if price is None:
        return error("price_not_available", 409)
    listing = Listing(season_ticket_id=ticket.id, match_id=match.id,
                      price_kopecks=price, status="draft")
    db.session.add(listing)
    return save_listing(listing, 201)


@bp.patch("/my/listings/<listing_id>")
@require_auth
def update_listing(listing_id):
    listing = owned_listing(listing_id)
    if listing is None:
        return error("listing_not_found", 404)
    if listing.status != "draft":
        return error("listing_not_editable", 409)
    if has_orders(listing):
        return error("listing_has_orders", 409)
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error("invalid_json", 400)
    if "price_kopecks" in payload:
        return error("price_is_read_only", 400)
    if set(payload) - {"season_ticket_id"}:
        return error("immutable_field", 400)
    ticket_id = payload.get("season_ticket_id")
    if not isinstance(ticket_id, str) or not ticket_id or len(ticket_id) > 36:
        return error("invalid_listing", 400)
    match = db.session.get(Match, listing.match_id)
    ticket, failure = validate_ticket(ticket_id, match, listing.id)
    if failure:
        return error(*failure)
    price = calculate_price(match, ticket.seat_id)
    if price is None:
        return error("price_not_available", 409)
    listing.season_ticket_id = ticket.id
    listing.price_kopecks = price
    return save_listing(listing, 200)


@bp.get("/my/listings/<listing_id>/eligible-tickets")
@require_auth
def eligible_tickets(listing_id):
    listing = owned_listing(listing_id)
    if listing is None:
        return error("listing_not_found", 404)
    if listing.status != "draft":
        return error("listing_not_editable", 409)
    if has_orders(listing):
        return error("listing_has_orders", 409)
    match = db.session.get(Match, listing.match_id)
    records = db.session.scalars(select(SeasonTicket).where(
        SeasonTicket.holder_id == g.current_user.id).order_by(SeasonTicket.id)).all()
    items = []
    for record in records:
        ticket, failure = validate_ticket(record.id, match, listing.id)
        if not failure:
            price = calculate_price(match, ticket.seat_id)
            if price is not None:
                items.append(dict(ticket_json(ticket), price_kopecks=price))
    return jsonify(items=items)


@bp.delete("/my/listings/<listing_id>")
@require_auth
def delete_listing(listing_id):
    listing = owned_listing(listing_id)
    if listing is None:
        return error("listing_not_found", 404)
    match = db.session.get(Match, listing.match_id)
    if not demo_allowed(match):
        return error("demo_delete_disabled", 403)
    if listing.status != "draft":
        return error("listing_not_deletable", 409)
    if has_orders(listing):
        return error("listing_has_orders", 409)
    db.session.delete(listing)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return error("listing_has_orders", 409)
    return jsonify(deleted=True, listing_id=listing_id)


@bp.post("/my/listings/<listing_id>/publish")
@require_auth
def publish_listing(listing_id):
    listing = owned_listing(listing_id)
    if listing is None:
        return error("listing_not_found", 404)
    match = db.session.get(Match, listing.match_id)
    if not publication_allowed(match):
        return error("publication_disabled", 403)
    if listing.status not in ("draft", "published"):
        return error("listing_not_publishable", 409)
    if has_orders(listing):
        return error("listing_has_orders", 409)
    ticket, failure = validate_ticket(listing.season_ticket_id, match, listing.id)
    if failure:
        return error(*failure)
    if ticket.season != "2026/27" or ticket.provider_ticket_id not in DEMO_TICKETS:
        return error("ticket_not_eligible_for_demo", 409)
    # Serialize publication for the physical seat, including different season tickets.
    db.session.execute(select(Seat.id).where(Seat.id == ticket.seat_id).with_for_update()).scalar_one()
    conflict = db.session.scalar(select(Listing.id).join(SeasonTicket).where(
        Listing.match_id == match.id, SeasonTicket.seat_id == ticket.seat_id,
        Listing.id != listing.id, Listing.status.in_(("published", "reserved", "sold"))
    ).limit(1))
    if conflict is not None:
        return error("seat_conflict", 409)
    price = calculate_price(match, ticket.seat_id)
    if price is None:
        return error("price_not_available", 409)
    if listing.status == "published":
        return jsonify(listing=listing_json(listing))
    listing.price_kopecks = price
    listing.status = "published"
    return save_listing(listing, 200)


@bp.post("/my/listings/<listing_id>/withdraw")
@require_auth
def withdraw_listing(listing_id):
    listing = owned_listing(listing_id)
    ticket = db.session.get(SeasonTicket, listing.season_ticket_id) if listing else None
    if ticket is None or ticket.holder_id != g.current_user.id:
        return error("listing_not_found", 404)
    if listing.status not in ("draft", "published"):
        return error("listing_cannot_be_withdrawn", 409)
    # Publishing is not enabled; the future published state needs provider cancellation.
    if listing.status == "published":
        return error("provider_cancellation_required", 409)
    listing.status = "withdrawn"
    db.session.commit()
    return jsonify(listing=listing_json(listing))
