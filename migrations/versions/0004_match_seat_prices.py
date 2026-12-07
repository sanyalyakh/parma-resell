from alembic import op
import sqlalchemy as sa

revision = "0004_match_seat_prices"
down_revision = "82c8551538f5"
branch_labels = None
depends_on = None

def upgrade():
    op.create_table("match_seat_prices",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("match_id", sa.String(36), sa.ForeignKey("matches.id"), nullable=False),
        sa.Column("seat_id", sa.String(36), sa.ForeignKey("seats.id"), nullable=False),
        sa.Column("price_kopecks", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("match_id", "seat_id", name="uq_match_seat_price"),
        sa.CheckConstraint("price_kopecks > 0 AND price_kopecks <= 100000000", name="ck_match_seat_price"))

def downgrade():
    op.drop_table("match_seat_prices")
