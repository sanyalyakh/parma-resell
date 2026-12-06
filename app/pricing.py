"""Server-owned pricing; demo tariffs are never used for real clubs."""
import os
from flask import current_app
from sqlalchemy import select
from app.extensions import db
from app.models import Club, MatchSeatPrice

def demo_allowed(match):
    club = db.session.get(Club, match.club_id)
    return (current_app.config.get("APP_ENV") == "development"
            and os.getenv("ALLOW_DEMO_SEED") == "1"
            and club is not None and club.slug == "parma-demo"
            and club.ticket_provider == "mock")

def calculate_price(match, seat_id):
    if not demo_allowed(match):
        return None
    return db.session.scalar(select(MatchSeatPrice.price_kopecks).where(
        MatchSeatPrice.match_id == match.id, MatchSeatPrice.seat_id == seat_id))


DEMO_EVENTS = ("DEMO-FUTURE-001", "DEMO-SELLER-001", "DEMO-SELLER-002", "DEMO-SELLER-003")
DEMO_TICKETS = ("DEMO-TICKET-001", "DEMO-TICKET-002", "DEMO-TICKET-003")

def publication_allowed(match):
    return demo_allowed(match) and match.provider_event_id in DEMO_EVENTS
