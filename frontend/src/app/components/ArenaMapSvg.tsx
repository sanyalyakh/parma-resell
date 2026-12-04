
"use client";

import type { ArenaLayout } from "@/app/data/arenaLayouts";
import { useState } from "react";
import type { KeyboardEvent } from "react";

type ArenaMapSvgProps = {
  layout: ArenaLayout;
  seats: {
    id: string;
    sector: string;
    row: number;
    number: number;
    status: "available" | "active" | "reserved" | "sold" | "unavailable";
  }[];
  selectedRegionId: string | null;
  onRegionChange: (regionId: string, sectorCode: string) => void;
  previewMode?: boolean;
};

type RenderedBlock = {
  block: NonNullable<ArenaLayout["mapSections"]>[number]["blocks"][number];
  fontSize: number;
  tooltip: string;
  isSelected: boolean;
  isSoldOut: boolean;
  fill: string;
};

export default function ArenaMapSvg({
  layout,
  seats,
  selectedRegionId,
  onRegionChange,
}: ArenaMapSvgProps) {
  const sections = layout.mapSections ?? [];
  const [scale, setScale] = useState(1);

  const zoomIn = () => {
    setScale((current) => Math.min(2, current + 0.25));
  };

  const zoomOut = () => {
    setScale((current) => Math.max(1, current - 0.25));
  };

  const resetZoom = () => {
    setScale(1);
  };

  const getSectorSeats = (sectorCode: string) =>
    seats.filter((seat) => seat.sector.trim() === sectorCode.trim());

  const getPlaceWord = (count: number) => {
    const lastTwoDigits = count % 100;
    const lastDigit = count % 10;

    if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return "мест";
    if (lastDigit === 1) return "место";
    if (lastDigit >= 2 && lastDigit <= 4) return "места";
    return "мест";
  };

  const renderedBlocks: RenderedBlock[] = sections.flatMap((section) =>
    section.blocks.map((block) => {
      const blockSeats = getSectorSeats(block.sectorCode);

      const availableCount = blockSeats.filter(
        (seat) => seat.status === "available" || seat.status === "active"
      ).length;

      const isSelected = selectedRegionId === block.id;

      const isSoldOut =
        blockSeats.length > 0 &&
        blockSeats.every((seat) => seat.status === "sold");

      const fill = isSelected
        ? "#FCE8D5"
        : isSoldOut
          ? `url(#sold-hatch-${layout.id})`
          : availableCount > 0
            ? "#EAF2FC"
            : "#EEF2F7";

      const tooltipText =
        blockSeats.length === 0
          ? "Нет данных о местах"
          : availableCount > 0
            ? `Доступно: ${availableCount} ${getPlaceWord(availableCount)}`
            : "Нет доступных мест";

      return {
        block,
        fontSize: section.compact ? 2.8 : 4.8,
        tooltip: `${block.label || block.sectorCode} · ${tooltipText}`,
        isSelected,
        isSoldOut,
        fill,
      };
    })
  );

  const handleBlockClick = (blockId: string, sectorCode: string) => {
    onRegionChange(blockId, sectorCode);
  };

  const handleKeyDown = (
    event: KeyboardEvent<SVGPathElement>,
    blockId: string,
    sectorCode: string
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleBlockClick(blockId, sectorCode);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="rounded-2xl border border-[#DCE7F5] bg-white p-2 sm:p-4">

        {/* Управление масштабом — только на мобильных */}
        <div className="mb-2 flex items-center justify-end gap-2 sm:hidden">
          <button
            type="button"
            onClick={zoomOut}
            disabled={scale <= 1}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE7F5] text-lg font-bold text-[#0057A8] disabled:opacity-30"
            aria-label="Уменьшить карту"
          >
            −
          </button>

          <span className="min-w-12 text-center text-xs font-semibold text-gray-600">
            {Math.round(scale * 100)}%
          </span>

          <button
            type="button"
            onClick={zoomIn}
            disabled={scale >= 2}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE7F5] text-lg font-bold text-[#0057A8] disabled:opacity-30"
            aria-label="Увеличить карту"
          >
            +
          </button>

          <button
            type="button"
            onClick={resetZoom}
            className="ml-1 rounded-lg border border-[#DCE7F5] px-3 py-2 text-xs font-semibold text-[#0057A8]"
          >
            Сбросить
          </button>
        </div>

        {/* Область прокрутки карты */}
        <div className="overflow-auto">
          <div style={{ width: `${scale * 100}%` }}>
            <svg
          viewBox="0 0 285 197"
          className="block h-auto w-full"
          preserveAspectRatio="xMidYMid meet"
          role="group"
          aria-label={`Схема трибун ${layout.name}`}
        >
          <defs>
            <pattern
              id={`sold-hatch-${layout.id}`}
              patternUnits="userSpaceOnUse"
              width="2"
              height="2"
              patternTransform="rotate(45)"
            >
              <rect width="2" height="2" fill="#F3F6FA" />
              <path d="M0 0V2" stroke="#A8C6ED" strokeWidth="0.35" />
            </pattern>
          </defs>

          <rect width="285" height="197" fill="#FFFFFF" />

          {/* Сектора и дополнительные зоны — исходная геометрия Scene24 */}
          <g>
            {renderedBlocks.map(
              ({ block, fill, isSelected, tooltip, isSoldOut }) => (
                <path
                  key={block.id}
                  d={block.shape}
                  fill={fill}
                  stroke="#0057A8"
                  strokeWidth="0.65"
                  strokeLinejoin="round"
                  role="button"
                  tabIndex={0}
                  aria-label={tooltip}
                  aria-pressed={isSelected}
                  aria-disabled={isSoldOut}
                  title={tooltip}
                  className="focus:outline-none"
                  style={{ cursor: "pointer", outline: "none" }}
                  onClick={() =>
                    handleBlockClick(block.id, block.sectorCode)
                  }
                  onKeyDown={(event) =>
                    handleKeyDown(event, block.id, block.sectorCode)
                  }
                />
              )
            )}
          </g>
          
          {/* Баскетбольная площадка — пропорции 28:16 */}
          <g
            transform="translate(95 76.3) scale(0.95)"
            fill="none"
            stroke="#0057A8"
            strokeWidth="0.65"
            strokeLinejoin="round"
            pointerEvents="none"
          >
            {/* Пол: 84 × 48 */}
            <rect
              x="0"
              y="0"
              width="84"
              height="48"
              fill="#FCE8D5"
              stroke="#F28C28"
              strokeWidth="0.8"
            />

            {/* Внутренние границы */}
            <rect x="2" y="2" width="80" height="44" />

            {/* Центральная линия и круг */}
            <path d="M42 2V46" />
            <circle cx="42" cy="24" r="7" />

            {/* Левая штрафная зона */}
            <rect x="2" y="11" width="13" height="26" />
            <path d="M15 14a10 10 0 0 1 0 20" />
            <circle cx="7" cy="24" r="1" />

            {/* Правая штрафная зона */}
            <rect x="69" y="11" width="13" height="26" />
            <path d="M69 14a10 10 0 0 0 0 20" />
            <circle cx="77" cy="24" r="1" />

            {/* Трёхочковые дуги */}
            <path d="M2 7a25 25 0 0 1 0 34" />
            <path d="M82 7a25 25 0 0 0 0 34" />
          </g>

          {/* Название клуба */}
          <text
            x="135.5"
            y="99.5"
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="4.2"
            fontWeight="900"
            letterSpacing="0.6"
            fill="#0057A8"
            pointerEvents="none"
          >
            PARMA
          </text>

          {/* Подписи из исходных координат Scene24 */}
          <g pointerEvents="none">
            {renderedBlocks.map(
              ({ block, fontSize, isSelected }) =>
                block.label ? (
                  <text
                    key={`label-${block.id}`}
                    x={block.x}
                    y={block.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={fontSize}
                    fontWeight="700"
                    fill={isSelected ? "#C96A16" : "#263449"}
                  >
                    {block.label}
                  </text>
                ) : null
            )}
          </g>

          {/* Поверхность выбранного сектора */}
          <g
            fill="none"
            stroke="#F28C28"
            strokeWidth="1.1"
            strokeLinejoin="round"
            pointerEvents="none"
          >
            {renderedBlocks
              .filter(({ isSelected }) => isSelected)
              .map(({ block }) => (
                <path key={`selected-${block.id}`} d={block.shape} />
              ))}
          </g>
        </svg>
      </div>
      </div>
    </div>

    <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-3">
        <div className="flex items-center gap-2 text-xs text-gray-600">
          <span className="h-4 w-4 rounded border border-[#0057A8] bg-[#EAF2FC]" />
          Есть доступные места
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-600">
          <span className="h-4 w-4 rounded border-2 border-[#F28C28] bg-[#FCE8D5]" />
          Выбранная фигура
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-600">
          <span
            className="h-4 w-4 rounded border border-[#A8C6ED]"
            style={{
              background:
                "repeating-linear-gradient(135deg, #F3F6FA 0px, #F3F6FA 5px, #A8C6ED 5px, #A8C6ED 8px)",
            }}
          />
          Все места проданы
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-600">
          <span className="h-4 w-4 rounded border border-gray-300 bg-[#EEF2F7]" />
          Нет доступных предложений
        </div>
      </div>

      <p className="mt-3 text-center text-xs font-bold tracking-wider text-gray-400">
        {layout.name.toUpperCase()} · {layout.city.toUpperCase()}
      </p>
    </div>
  );
}
