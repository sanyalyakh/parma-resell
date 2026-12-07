from app import create_app
from app.extensions import db
from app.models import MatchSeatPrice, Listing
from test_demo_seed import TestConfig


def test_seller_pricing_lifecycle(monkeypatch):
    monkeypatch.setenv("ALLOW_DEMO_SEED", "1")
    monkeypatch.setenv("DEMO_USER_PASSWORD", "test-demo-password")
    app = create_app(TestConfig)
    app.config["APP_ENV"] = "development"
    with app.app_context():
        db.create_all()
        runner = app.test_cli_runner()
        assert runner.invoke(args=["seed-demo"]).exit_code == 0
        client = app.test_client()
        def auth(phone):
            response = client.post("/api/auth/login", json={"phone": phone, "password": "test-demo-password"})
            assert response.status_code == 200
            return {"Authorization": "Bearer " + response.json["access_token"]}
        headers = auth("+79990000001")
        other = auth("+79990000002")
        tickets = {t["number"]: t for t in client.get("/api/my/tickets", headers=headers).json["items"]}
        first, second = tickets["12"], tickets["24"]
        eligible = "/api/my/tickets/" + first["id"] + "/eligible-matches"
        match = client.get(eligible, headers=headers).json["items"][0]
        payload = {"season_ticket_id": first["id"], "match_id": match["id"]}
        assert client.post("/api/my/listings", headers=headers, json=dict(payload, price_kopecks=1)).status_code == 400
        created = client.post("/api/my/listings", headers=headers, json=payload)
        assert created.status_code == 201
        listing = created.json["listing"]
        assert listing["price_kopecks"] == match["price_kopecks"]
        url = "/api/my/listings/" + listing["id"]
        assert client.patch(url, headers=other, json={"season_ticket_id": second["id"]}).status_code == 404
        assert client.delete(url, headers=other).status_code == 404
        choices = client.get(url + "/eligible-tickets", headers=headers).json["items"]
        expected = next(t["price_kopecks"] for t in choices if t["id"] == second["id"])
        assert expected != listing["price_kopecks"]
        updated = client.patch(url, headers=headers, json={"season_ticket_id": second["id"]})
        assert updated.status_code == 200
        assert updated.json["listing"]["price_kopecks"] == expected
        assert updated.json["listing"]["match_id"] == match["id"]
        assert updated.json["listing"]["number"] == "24"
        assert match["id"] in {m["id"] for m in client.get(eligible, headers=headers).json["items"]}
        app.config["APP_ENV"] = "production"
        assert client.delete(url, headers=headers).status_code == 403
        app.config["APP_ENV"] = "development"
        record = db.session.get(Listing, listing["id"])
        record.status = "published"
        db.session.commit()
        assert client.delete(url, headers=headers).status_code == 409
        assert client.patch(url, headers=headers, json={"season_ticket_id": first["id"]}).status_code == 409
        record.status = "draft"
        db.session.commit()
        assert client.delete(url, headers=headers).json == {"deleted": True, "listing_id": listing["id"]}
        assert client.post("/api/my/listings", headers=headers, json=dict(payload, season_ticket_id=second["id"])).status_code == 201
        count = db.session.query(MatchSeatPrice).count()
        assert runner.invoke(args=["seed-demo"]).exit_code == 0
        assert db.session.query(MatchSeatPrice).count() == count
        db.session.remove()
        db.drop_all()
