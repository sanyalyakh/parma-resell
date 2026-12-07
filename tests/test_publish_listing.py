from app import create_app
from app.extensions import db
from app.models import Listing, SeasonTicket
from test_demo_seed import TestConfig


def test_publish_demo_draft(monkeypatch):
    monkeypatch.setenv("ALLOW_DEMO_SEED", "1")
    monkeypatch.setenv("DEMO_USER_PASSWORD", "test-demo-password")
    app = create_app(TestConfig)
    app.config["APP_ENV"] = "development"
    with app.app_context():
        db.create_all()
        assert app.test_cli_runner().invoke(args=["seed-demo"]).exit_code == 0
        client = app.test_client()
        def auth(phone):
            login = client.post("/api/auth/login", json={"phone": phone, "password": "test-demo-password"})
            return {"Authorization": "Bearer " + login.json["access_token"]}
        headers = auth("+79990000001")
        other = auth("+79990000002")
        ticket = next(t for t in client.get("/api/my/tickets", headers=headers).json["items"] if t["number"] == "12")
        match = client.get("/api/my/tickets/" + ticket["id"] + "/eligible-matches", headers=headers).json["items"][0]
        created = client.post("/api/my/listings", headers=headers, json={"season_ticket_id": ticket["id"], "match_id": match["id"]})
        assert created.status_code == 201
        listing = created.json["listing"]
        url = "/api/my/listings/" + listing["id"]
        base = "/api/matches/" + match["id"]
        assert client.post(url + "/publish").status_code == 401
        assert client.post(url + "/publish", headers=other).status_code == 404
        assert not any(x["id"] == listing["id"] for x in client.get(base + "/listings").json["items"])
        app.config["APP_ENV"] = "production"
        assert client.post(url + "/publish", headers=headers).status_code == 403
        app.config["APP_ENV"] = "development"
        record = db.session.get(SeasonTicket, ticket["id"])
        record.verification_status = "revoked"
        db.session.commit()
        assert client.post(url + "/publish", headers=headers).json["error"] == "ticket_not_verified"
        record.verification_status = "verified"
        db.session.commit()
        response = client.post(url + "/publish", headers=headers)
        assert response.status_code == 200
        assert response.json["listing"]["status"] == "published"
        assert client.post(url + "/publish", headers=headers).status_code == 200
        offer = next(x for x in client.get(base + "/listings").json["items"] if x["id"] == listing["id"])
        seat = next(x for x in client.get(base + "/seats").json["items"] if x["id"] == offer["seat_id"])
        assert seat["status"] == "available"
        assert seat["listing_id"] == listing["id"]
        assert seat["price_kopecks"] == offer["price_kopecks"]
        assert client.delete(url, headers=headers).status_code == 409
        assert client.patch(url, headers=headers, json={"season_ticket_id": ticket["id"]}).status_code == 409
        assert client.post("/api/listings/" + listing["id"] + "/reserve", headers=other).status_code == 503
        db.session.remove()
        db.drop_all()
