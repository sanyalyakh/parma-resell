from alembic import op
import sqlalchemy as sa

revision = "0005_venue_layout"
down_revision = "0004_match_seat_prices"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table("venue_sectors",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("venue_id", sa.String(36), sa.ForeignKey("venues.id"), nullable=False),
        sa.Column("code", sa.String(100), nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.UniqueConstraint("venue_id", "code", name="uq_venue_sector_code"),
        sa.UniqueConstraint("id", "venue_id", name="uq_sector_venue"))
    op.create_table("venue_zones",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("venue_id", sa.String(36), nullable=False),
        sa.Column("sector_id", sa.String(36), nullable=False),
        sa.Column("code", sa.String(100), nullable=False),
        sa.Column("svg_key", sa.String(150), nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("provider_zone_id", sa.String(150)),
        sa.ForeignKeyConstraint(["sector_id", "venue_id"], ["venue_sectors.id", "venue_sectors.venue_id"], name="fk_zone_sector_venue"),
        sa.UniqueConstraint("id", "venue_id", name="uq_zone_venue"),
        sa.UniqueConstraint("venue_id", "code", name="uq_venue_zone_code"),
        sa.UniqueConstraint("venue_id", "svg_key", name="uq_venue_svg_key"))
    with op.batch_alter_table("seats") as batch:
        batch.add_column(sa.Column("zone_id", sa.String(36), nullable=True))
        batch.add_column(sa.Column("provider_seat_id", sa.String(150), nullable=True))
        batch.create_unique_constraint("uq_venue_provider_seat", ["venue_id", "provider_seat_id"])
        batch.create_foreign_key("fk_seat_zone_venue", "venue_zones", ["zone_id", "venue_id"], ["id", "venue_id"])


def downgrade():
    with op.batch_alter_table("seats") as batch:
        batch.drop_constraint("fk_seat_zone_venue", type_="foreignkey")
        batch.drop_constraint("uq_venue_provider_seat", type_="unique")
        batch.drop_column("provider_seat_id")
        batch.drop_column("zone_id")
    op.drop_table("venue_zones")
    op.drop_table("venue_sectors")
