
"use client";

import { useState } from "react";
import SeatMap from "./SeatMap";
import type { ArenaLayout } from "@/app/data/arenaLayouts";

type MatchContentProps = {
  arena: ArenaLayout;
  matchInfo: {
    opponent: string;
    formattedDate: string;
    formattedTime: string;
    venueName: string;
  };
  offers: {
    id: string;
    sector: string;
    row: number;
    seat: number;
    price: number;
  }[];
  seats: {
    id: string;
    sector: string;
    row: number;
    number: number;
    status: "available" | "active" | "reserved" | "sold" | "unavailable";
  }[];
};

const normalizeSector = (sector: string) =>
  sector.replace(/^сектор\s+/i, "").trim().toUpperCase();

export default function MatchContent({
  arena,
  offers,
  seats,
  matchInfo,
}: MatchContentProps) {
  const [selectedSector, setSelectedSector] = useState(
    arena.sectors[0]?.id ?? ""
  );

  const [selectedRow, setSelectedRow] = useState<number | null>(null);
  const [selectedSeat, setSelectedSeat] = useState<number | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);

  // Меняем ключ только при выборе предложения.
  // Это обновляет внутреннее состояние подсветки карты.
  const [mapSelectionKey, setMapSelectionKey] = useState(0);

  const filteredOffers = offers.filter(
    (offer) =>
      normalizeSector(offer.sector) === normalizeSector(selectedSector)
  );

  const sortedOffers = [...filteredOffers].sort((a, b) =>
    sortOrder === "asc"
      ? a.price - b.price
      : b.price - a.price
  );

  const selectedOffer = offers.find(
    (offer) =>
      normalizeSector(offer.sector) === normalizeSector(selectedSector) &&
      offer.row === selectedRow &&
      offer.seat === selectedSeat
  );

  const handleOfferSelect = (offer: (typeof offers)[number]) => {
    setSelectedSector(normalizeSector(offer.sector));
    setSelectedRow(offer.row);
    setSelectedSeat(offer.seat);

    // Пересоздаём SeatMap, чтобы он выбрал фигуру нового сектора.
    setMapSelectionKey((current) => current + 1);
  };

  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(300px,3fr)]">
      {/* Левая колонка — карта и выбор места */}
      <div className="min-w-0">
        <SeatMap
          key={mapSelectionKey}
          layout={arena}
          matchInfo={matchInfo}
          offers={offers}
          seats={seats}
          selectedSector={selectedSector}
          selectedRow={selectedRow}
          selectedSeat={selectedSeat}
          onSectorChange={setSelectedSector}
          onRowChange={setSelectedRow}
          onSeatChange={setSelectedSeat}
          isPurchaseModalOpen={isPurchaseModalOpen}
          onPurchaseModalOpen={() => setIsPurchaseModalOpen(true)}
          onPurchaseModalClose={() => setIsPurchaseModalOpen(false)}
        />
      </div>

      {/* Правая колонка — доступные предложения */}
      <aside className="min-w-0 lg:sticky lg:top-24">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-black">
                Доступные предложения
              </h2>

              <span className="shrink-0 rounded-full bg-orange-100 px-3 py-1 text-sm font-bold text-orange-700">
                {filteredOffers.length} шт.
              </span>
            </div>

            <p className="mt-2 text-sm text-gray-500">
              Сектор {selectedSector || "не выбран"}
            </p>
          </div>

          <label className="mb-4 block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-gray-500">
              Сортировка
            </span>

            <select
              value={sortOrder}
              onChange={(event) =>
                setSortOrder(event.target.value as "asc" | "desc")
              }
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm font-medium outline-none transition focus:border-[#0057A8]"
            >
              <option value="asc">Сначала дешевле</option>
              <option value="desc">Сначала дороже</option>
            </select>
          </label>

          <div className="flex flex-col gap-3">
            {sortedOffers.map((offer) => {
              const isSelected =
                normalizeSector(selectedSector) ===
                  normalizeSector(offer.sector) &&
                selectedRow === offer.row &&
                selectedSeat === offer.seat;

              return (
                <div
                  key={offer.id}
                  className={`rounded-xl border-2 p-4 transition ${
                    isSelected
                      ? "border-[#F28C28] bg-orange-50 shadow-sm"
                      : "border-gray-200 bg-white hover:border-blue-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-gray-900">
                        {offer.sector}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        Ряд {offer.row} · Место {offer.seat}
                      </p>
                    </div>

                    {isSelected && (
                      <span className="shrink-0 rounded-full bg-orange-100 px-2 py-1 text-xs font-bold text-orange-700">
                        Выбрано
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="text-xl font-black text-[#0057A8]">
                      {offer.price.toLocaleString("ru-RU")} ₽
                    </span>

                    <button
                      type="button"
                      onClick={() => handleOfferSelect(offer)}
                      className="shrink-0 rounded-lg bg-[#0057A8] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#004580]"
                    >
                      На схеме
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredOffers.length === 0 && (
            <p className="rounded-xl bg-[#F3F6FA] p-5 text-center text-sm text-gray-500">
              В выбранном секторе пока нет предложений.
            </p>
          )}
          {selectedOffer && (
            <button
              type="button"
              onClick={() => setIsPurchaseModalOpen(true)}
              className="mt-5 hidden w-full rounded-xl bg-[#F28C28] px-6 py-3 font-bold text-white transition hover:bg-[#e47b19] lg:block"
            >
              Перейти к покупке
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
