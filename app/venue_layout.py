"""Import verified mappings; never infer zones from seat labels."""
import json
import click
from sqlalchemy import select
from app.extensions import db
from app.models import Venue, VenueSector, VenueZone, Seat


def import_layout(venue_id, data):
    if db.session.get(Venue, venue_id) is None:
        raise ValueError("Unknown venue")
    sectors = {}
    zones = {}
    for item in data["sectors"]:
        code = item["code"]
        if not code or code in sectors:
            raise ValueError("Empty or duplicate sector code")
        sector = db.session.scalar(select(VenueSector).where(
            VenueSector.venue_id == venue_id, VenueSector.code == code))
        if sector is None:
            sector = VenueSector(venue_id=venue_id, code=code)
            db.session.add(sector)
        sector.name = item["name"]
        db.session.flush()
        sectors[code] = sector
        for entry in item["zones"]:
            key = entry["code"]
            if not key or key in zones or not entry["svg_key"]:
                raise ValueError("Invalid or duplicate zone")
            zone = db.session.scalar(select(VenueZone).where(
                VenueZone.venue_id == venue_id, VenueZone.code == key))
            if zone is None:
                zone = VenueZone(venue_id=venue_id, code=key, sector_id=sector.id)
                db.session.add(zone)
            elif zone.sector_id != sector.id:
                raise ValueError("Cannot move existing zone to another sector")
            zone.name = entry["name"]
            zone.svg_key = entry["svg_key"]
            zone.provider_zone_id = entry.get("provider_zone_id")
            db.session.flush()
            zones[key] = zone
    seen = set()
    for item in data["seats"]:
        seat_id = item["seat_id"]
        if seat_id in seen:
            raise ValueError("Duplicate seat mapping")
        seen.add(seat_id)
        seat = db.session.get(Seat, seat_id)
        if seat is None or seat.venue_id != venue_id:
            raise ValueError("Unknown or foreign seat")
        if (seat.sector, seat.row, seat.number) != (item["sector"], item["row"], item["number"]):
            raise ValueError("Seat position mismatch")
        zone = zones[item["zone_code"]]
        seat.zone_id = zone.id
        if "provider_seat_id" in item:
            seat.provider_seat_id = item["provider_seat_id"]
    db.session.flush()
    return len(seen)


def init_app(app):
    @app.cli.command("import-venue-layout")
    @click.argument("venue_id")
    @click.argument("filename", type=click.File("r", encoding="utf-8"))
    @click.option("--apply", is_flag=True, help="Commit changes; default is dry run.")
    def command(venue_id, filename, apply):
        try:
            count = import_layout(venue_id, json.load(filename))
            if apply:
                db.session.commit()
            else:
                db.session.rollback()
            click.echo(f"{'Imported' if apply else 'Validated (dry run)'} {count} seat mappings")
        except Exception as exc:
            db.session.rollback()
            raise click.ClickException(str(exc)) from exc
