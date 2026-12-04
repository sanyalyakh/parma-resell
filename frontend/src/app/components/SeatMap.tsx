
"use client";

import { useState } from "react";
import type { ArenaLayout } from "@/app/data/arenaLayouts";
import ArenaMapSvg from "./ArenaMapSvg";

type Offer = {
  id: string;
  sector: string;
  row: number;
  seat: number;
  price: number;
};

type Seat = {
  id: string;
  sector: string;
  row: number;
  number: number;
  status: "available" | "active" | "reserved" | "sold" | "unavailable";
};

type SeatMapProps = {
  layout: ArenaLayout;
  matchInfo: {
    opponent: string;
    formattedDate: string;
    formattedTime: string;
    venueName: string;
  };
  offers: Offer[];
  seats: Seat[];
  selectedSector: string;
  selectedRow: number | null;
  selectedSeat: number | null;
  onSectorChange: (sector: string) => void;
  onRowChange: (row: number | null) => void;
  onSeatChange: (seat: number | null) => void;
};

// Приводим названия к единому формату:
// "Сектор B" и "B" будут считаться одним сектором.
const normalizeSector = (sector: string) =>
  sector.replace(/^сектор\s+/i, "").trim().toUpperCase();

export default function SeatMap({
  layout,
  matchInfo,
  offers,
  seats,
  selectedSector,
  selectedRow,
  selectedSeat,
  onSectorChange,
  onRowChange,
  onSeatChange,
}: SeatMapProps) {
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);

    const [selectedRegionId, setSelectedRegionId] = useState<string | null>(
      () => {
        const blocks =
          layout.mapSections?.flatMap((section) => section.blocks) ?? [];

        return (
          blocks.find(
            (block) =>
              normalizeSector(block.sectorCode) ===
              normalizeSector(selectedSector)
          )?.id ?? null
        );
      }
    );

  const sectorSeats = seats.filter(
    (seat) =>
      normalizeSector(seat.sector) === normalizeSector(selectedSector)
  );

  const availableOffers = offers.filter(
    (offer) =>
      normalizeSector(offer.sector) === normalizeSector(selectedSector)
  );

  const selectedOffer = offers.find(
    (offer) =>
      normalizeSector(offer.sector) === normalizeSector(selectedSector) &&
      offer.row === selectedRow &&
      offer.seat === selectedSeat
  );

  const rows = [
    ...new Set(sectorSeats.map((seat) => seat.row)),
  ].sort((a, b) => a - b);

  const seatsInRow =
    selectedRow === null
      ? []
      : sectorSeats
          .filter((seat) => seat.row === selectedRow)
          .sort((a, b) => a.number - b.number);

  const getSeatClass = (status: string, isSelected: boolean) => {
    if (isSelected) {
      return "border-[#F28C28] bg-[#F28C28] text-white";
    }

    switch (status) {
      case "available":
      case "active":
        return "border-gray-200 bg-white text-[#0057A8] hover:border-[#0057A8] cursor-pointer";
      case "reserved":
        return "border-[#F28C28] bg-[#F28C28] text-white cursor-not-allowed";
      case "sold":
        return "border-[#6B7280] bg-[#6B7280] text-white cursor-not-allowed";
      default:
        return "border-gray-200 bg-[#D1D5DB] text-gray-600 cursor-not-allowed";
    }
  };

    const handleSectorChange = (sector: string) => {
      const blocks =
        layout.mapSections?.flatMap((section) => section.blocks) ?? [];

      const matchingBlock = blocks.find(
        (block) =>
          normalizeSector(block.sectorCode) === normalizeSector(sector)
      );

      setSelectedRegionId(matchingBlock?.id ?? null);
      onSectorChange(sector);
      onRowChange(null);
      onSeatChange(null);
    };

  const handleRegionChange = (regionId: string, sectorCode: string) => {
    setSelectedRegionId(regionId);
    onSectorChange(sectorCode);
    onRowChange(null);
    onSeatChange(null);
  };

  const selectedRegion = layout.mapSections
    ?.flatMap((section) => section.blocks)
    .find((block) => block.id === selectedRegionId);

  const hasSectorOffers = (sectorId: string) =>
    offers.some(
      (offer) =>
        normalizeSector(offer.sector) === normalizeSector(sectorId)
    );

  const sectorButtonClass = (sectorId: string) => {
    const hasOffers = hasSectorOffers(sectorId);

    return `flex min-w-0 items-center justify-center rounded-xl border-2 font-black transition ${
      !hasOffers
        ? "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed"
        : normalizeSector(selectedSector) === normalizeSector(sectorId)
          ? "border-[#0057A8] bg-[#0057A8] text-white"
          : "border-blue-100 bg-white text-[#0057A8] hover:border-[#0057A8]"
    }`;
  };

  return (
    <div className="-mx-3 w-auto rounded-none border-0 bg-white p-0 sm:mx-0 sm:rounded-2xl sm:border sm:border-gray-200 sm:p-6">
      <div className="mb-3 px-3 sm:mb-6 sm:px-0">
        <h2 className="text-lg font-black sm:text-2xl">
          Выберите сектор
        </h2>
        <p className="mt-1 text-xs text-gray-500 sm:mt-2 sm:text-sm">
          Схема арены · демонстрационный вариант
        </p>
      </div>

      {layout.mapSections?.length ? (
        <ArenaMapSvg
          layout={layout}
          seats={seats}
          offers={offers}
          selectedRegionId={selectedRegionId}
          onRegionChange={handleRegionChange}
        />
      ) : (
        <div className="mx-auto max-w-2xl rounded-xl bg-[#F3F6FA] p-2 sm:rounded-2xl sm:p-6">
          <div className="grid grid-cols-[minmax(0,0.75fr)_minmax(0,2fr)_minmax(0,0.75fr)] gap-2 sm:gap-3">
            <div className="col-span-3 flex flex-wrap justify-center gap-2 sm:gap-3">
              {layout.sectors
                .filter((sector) => sector.position === "top")
                .map((sector) => (
                  <button
                    key={sector.id}
                    disabled={!hasSectorOffers(sector.id)}
                    onClick={() => handleSectorChange(sector.id)}
                    aria-pressed={selectedSector === sector.id}
                    className={`${sectorButtonClass(sector.id)} min-w-16 px-3 py-3 text-sm sm:min-w-24 sm:px-5 sm:py-6 sm:text-base`}
                  >
                    {sector.id}
                  </button>
                ))}
            </div>

            <div className="flex flex-col justify-center gap-2 sm:gap-3">
              {layout.sectors
                .filter((sector) => sector.position === "left")
                .map((sector) => (
                  <button
                    key={sector.id}
                    disabled={!hasSectorOffers(sector.id)}
                    onClick={() => handleSectorChange(sector.id)}
                    aria-pressed={selectedSector === sector.id}
                    className={`${sectorButtonClass(sector.id)} min-h-16 px-1 py-4 text-sm sm:min-h-24 sm:px-3 sm:py-8 sm:text-base`}
                  >
                    {sector.id}
                  </button>
                ))}
            </div>

            <div className="flex aspect-[4/3] w-full min-w-0 items-center justify-center rounded-lg border-2 border-[#F28C28] bg-[#F28C28]/10 p-1 sm:rounded-xl sm:p-2">
              <div className="flex h-full w-full min-w-0 flex-col items-center justify-center gap-1 rounded-md border-2 border-[#F28C28]">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#F28C28] sm:h-12 sm:w-12">
                  <span className="text-[8px] font-black text-[#0057A8] sm:text-[9px]">
                    PARMA
                  </span>
                </div>
                <div className="text-center text-[7px] font-bold leading-tight text-gray-600 sm:text-[9px]">
                  <p>БАСКЕТБОЛЬНАЯ</p>
                  <p>ПЛОЩАДКА</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center gap-2 sm:gap-3">
              {layout.sectors
                .filter((sector) => sector.position === "right")
                .map((sector) => (
                  <button
                    key={sector.id}
                    disabled={!hasSectorOffers(sector.id)}
                    onClick={() => handleSectorChange(sector.id)}
                    aria-pressed={selectedSector === sector.id}
                    className={`${sectorButtonClass(sector.id)} min-h-16 px-1 py-4 text-sm sm:min-h-24 sm:px-3 sm:py-8 sm:text-base`}
                  >
                    {sector.id}
                  </button>
                ))}
            </div>

            <div className="col-span-3 flex flex-wrap justify-center gap-2 sm:gap-3">
              {layout.sectors
                .filter((sector) => sector.position === "bottom")
                .map((sector) => (
                  <button
                    key={sector.id}
                    disabled={!hasSectorOffers(sector.id)}
                    onClick={() => handleSectorChange(sector.id)}
                    aria-pressed={selectedSector === sector.id}
                    className={`${sectorButtonClass(sector.id)} min-w-16 px-3 py-3 text-sm sm:min-w-24 sm:px-5 sm:py-6 sm:text-base`}
                  >
                    {sector.id}
                  </button>
                ))}
            </div>
          </div>

          <div className="mt-3 rounded-lg bg-white px-2 py-3 text-center text-[10px] font-bold tracking-wider text-gray-400 sm:mt-4 sm:text-xs sm:tracking-widest">
            {layout.name.toUpperCase()} · {layout.city.toUpperCase()}
          </div>
        </div>
      )}

      <p className="mt-4 px-3 text-center text-sm text-gray-600 sm:mt-6 sm:px-0 sm:text-base">
        Выбран сектор:{" "}
        <span className="font-black text-[#0057A8]">
          {selectedRegion?.label ||
            selectedRegion?.zoneName ||
            selectedSector ||
            "не выбран"}
        </span>
      </p>

      {selectedSector && selectedRow !== null && selectedSeat !== null && (
        <div className="mx-3 mt-6 rounded-xl border border-orange-200 bg-orange-50 p-4 sm:mx-0 sm:p-5">
          <h3 className="text-lg font-black text-gray-900">
            Выбранное место
          </h3>
          <p className="mt-2 text-sm text-gray-600 sm:text-base">
            Сектор {selectedSector} · Ряд {selectedRow} · Место {selectedSeat}
          </p>

          {selectedOffer && (
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="text-2xl font-black text-[#0057A8]">
                  {selectedOffer.price.toLocaleString("ru-RU")} ₽
                </span>
                <p className="mt-1 text-sm text-gray-500">
                  Предложение №{selectedOffer.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPurchaseModalOpen(true)}
                className="w-full rounded-xl bg-[#F28C28] px-6 py-3 font-bold text-white transition hover:bg-[#e47b19] sm:w-auto"
              >
                Перейти к покупке
              </button>
            </div>
          )}
        </div>
      )}

      {selectedSector && (
        <div className="mt-8 px-3 sm:px-0">
          <h3 className="mb-4 text-lg font-black sm:text-xl">
            Выберите ряд
          </h3>
          <div className="flex flex-wrap gap-2 sm:gap-3">
            {rows.map((row) => (
              <button
                key={row}
                onClick={() => {
                  onRowChange(row);
                  onSeatChange(null);
                }}
                className={`rounded-lg border-2 px-4 py-3 text-sm font-bold transition sm:px-5 sm:text-base ${
                  selectedRow === row
                    ? "border-[#0057A8] bg-[#0057A8] text-white"
                    : "border-gray-200 bg-white text-[#0057A8] hover:border-[#0057A8]"
                }`}
              >
                {row}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2 px-3 sm:px-0">
        {seatsInRow.map((seat) => {
          const isSelected = selectedSeat === seat.number;
          const isAvailable =
            (seat.status === "available" || seat.status === "active") &&
            offers.some(
              (offer) =>
                normalizeSector(offer.sector) === normalizeSector(seat.sector) &&
                offer.row === seat.row &&
                offer.seat === seat.number
            );

          return (
            <button
              key={seat.id}
              type="button"
              disabled={!isAvailable}
              onClick={() => onSeatChange(seat.number)}
              className={`h-11 w-11 rounded-lg border-2 text-sm font-bold transition disabled:opacity-100 sm:h-12 sm:w-12 sm:text-base ${getSeatClass(
                isAvailable ? seat.status : "unavailable",
                isSelected
              )}`}
              title={
                !isAvailable
                  ? "Нет доступного предложения"
                  : seat.status === "active"
                    ? "Можно купить"
                    : "Доступно"
              }
            >
              {seat.number}
            </button>
          );
        })}
      </div>

      {isPurchaseModalOpen && selectedOffer && (
        <div
          className="fixed inset-0 z-[100] flex h-dvh items-start justify-center overflow-y-auto overscroll-contain bg-black/50 px-4 py-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))] backdrop-blur-[2px]"
          style={{ animation: "purchaseOverlayIn 180ms ease-out" }}
          onClick={() => setIsPurchaseModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="purchase-modal-title"
            className="relative my-auto max-h-[calc(100dvh-32px)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
            style={{
              animation: "purchaseModalIn 220ms cubic-bezier(0.16, 1, 0.3, 1)",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsPurchaseModalOpen(false)}
              aria-label="Закрыть окно"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-2xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
            >
              ×
            </button>

            <p className="text-sm font-bold uppercase tracking-widest text-[#F28C28]">
              PARMA RESELL
            </p>
            <h2
              id="purchase-modal-title"
              className="mt-2 text-2xl font-black text-gray-900"
            >
              Информация о предложении
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Проверьте информацию о матче и выбранном месте.
            </p>

            <div className="mt-6 rounded-xl bg-[#F3F6FA] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Матч
              </p>
              <h3 className="mt-2 text-xl font-black text-gray-900">
                ПАРМА — {matchInfo.opponent}
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                {matchInfo.formattedDate} · {matchInfo.formattedTime}
              </p>
              <p className="mt-1 text-sm text-gray-600">
                {matchInfo.venueName}
              </p>

              <div className="my-5 border-t border-gray-200" />
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Выбранное место
              </p>
              <div className="mt-4 space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500">Сектор</span>
                  <span className="font-bold text-gray-900">
                    {selectedOffer.sector}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Ряд</span>
                  <span className="font-bold text-gray-900">
                    {selectedOffer.row}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Место</span>
                  <span className="font-bold text-gray-900">
                    {selectedOffer.seat}
                  </span>
                </div>
              </div>

              <div className="mt-5 border-t border-gray-200 pt-4">
                <p className="text-sm font-medium text-gray-500">
                  Стоимость предложения
                </p>
                <p className="mt-1 text-3xl font-black text-[#0057A8]">
                  {selectedOffer.price.toLocaleString("ru-RU")} ₽
                </p>
              </div>
            </div>

            <div
              role="status"
              className="mt-5 rounded-xl border border-orange-200 bg-orange-50 p-4"
            >
              <p className="font-bold text-gray-900">
                Покупка временно недоступна
              </p>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                Интеграция с билетным оператором ещё не завершена.
                Оформление заказа и оплата пока недоступны.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsPurchaseModalOpen(false)}
              className="mt-6 w-full rounded-xl bg-[#0057A8] px-6 py-3 font-bold text-white transition hover:bg-[#004580]"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
