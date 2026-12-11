from app import create_app
from app.extensions import db
from app.models import Seat, Match, Venue
from app.venue_layout import import_layout
from sqlalchemy import select
from test_demo_seed import TestConfig
import pytest


def test_layout_mapping(monkeypatch):
    monkeypatch.setenv("ALLOW_DEMO_SEED", "1")
    monkeypatch.setenv("DEMO_USER_PASSWORD", "test-demo-password")
    app = create_app(TestConfig)
    app.config["APP_ENV"] = "development"
    with app.app_context():
        db.create_all()
        try:
            assert app.test_cli_runner().invoke(args=["seed-demo"]).exit_code == 0
            match = db.session.scalar(select(Match).where(Match.provider_event_id == "DEMO-FUTURE-001"))
            client = app.test_client()
            base = "/api/matches/" + match.id
            offer = client.get(base + "/listings").json["items"][0]
            seat = db.session.get(Seat, offer["seat_id"])
            assert offer["zone_id"] is None
            data = {"sectors": [{"code": "TEST", "name": "Synthetic test sector",
                "zones": [{"code": "TEST-main", "name": "Synthetic test zone", "svg_key": "TEST-main"}]}],
                "seats": [{"seat_id": seat.id, "sector": seat.sector, "row": seat.row,
                           "number": seat.number, "zone_code": "TEST-main"}]}
            assert import_layout(match.venue_id, data) == 1
            db.session.commit()
            zone_id = seat.zone_id
            assert import_layout(match.venue_id, data) == 1
            db.session.commit()
            assert seat.zone_id == zone_id
            layout = client.get("/api/venues/" + match.venue_id + "/layout").json
            assert layout["sectors"][0]["zones"][0]["id"] == zone_id
            offer = next(x for x in client.get(base + "/listings").json["items"] if x["seat_id"] == seat.id)
            item = next(x for x in client.get(base + "/seats").json["items"] if x["id"] == seat.id)
            for key in ("sector_id", "zone_id", "zone_code", "svg_key"):
                assert item[key] == offer[key] and item[key] is not None
            assert item["listing_id"] == offer["id"]
            assert item["price_kopecks"] == offer["price_kopecks"]
            data["seats"][0]["row"] = "invalid"
            with pytest.raises(ValueError):
                import_layout(match.venue_id, data)
            db.session.rollback()
            assert seat.zone_id == zone_id
        finally:
            db.session.remove()
            db.drop_all()
