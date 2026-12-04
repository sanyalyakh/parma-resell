
"use client";

import type { ArenaLayout } from "@/app/data/arenaLayouts";
import { useRef, useState } from "react";
import type {
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";

type ArenaMapSvgProps = {
  layout: ArenaLayout;
  seats: {
    id: string;
    sector: string;
    row: number;
    number: number;
    status: "available" | "active" | "reserved" | "sold" | "unavailable";
  }[];
  offers: {
    id: string;
    sector: string;
    row: number;
    seat: number;
    price: number;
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
  isUnavailable: boolean;
  fill: string;
  stroke: string;
};

type PointerPoint = {
  x: number;
  y: number;
};

type Gesture = {
  mode: "pan" | "pinch";
  startX: number;
  startY: number;
  startOffsetX: number;
  startOffsetY: number;
  startScale: number;
  startDistance: number;
  startCenterX: number;
  startCenterY: number;
};

const normalizeSector = (sector: string) =>
  sector.replace(/^сектор\s+/i, "").trim().toUpperCase();

export default function ArenaMapSvg({
  layout,
  seats,
  offers,
  selectedRegionId,
  onRegionChange,
}: ArenaMapSvgProps) {
  const sections = layout.mapSections ?? [];

  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const viewportRef = useRef<HTMLDivElement>(null);
  const pointersRef = useRef(new Map<number, PointerPoint>());
  const gestureRef = useRef<Gesture | null>(null);

  const clampOffset = (
    value: number,
    size: number,
    currentScale: number
  ) => {
    return Math.min(0, Math.max(-size * (currentScale - 1), value));
  };

  const getDistance = (a: PointerPoint, b: PointerPoint) => {
    return Math.hypot(b.x - a.x, b.y - a.y);
  };

  const getCenter = (a: PointerPoint, b: PointerPoint) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });

  // Масштабирование кнопками
  const zoomTo = (nextScale: number) => {
    const newScale = Math.max(1, Math.min(2, nextScale));
    const rect = viewportRef.current?.getBoundingClientRect();

    if (!rect) return;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    setOffset((current) => ({
      x:
        newScale === 1
          ? 0
          : clampOffset(
              centerX - (centerX - current.x) * (newScale / scale),
              rect.width,
              newScale
            ),
      y:
        newScale === 1
          ? 0
          : clampOffset(
              centerY - (centerY - current.y) * (newScale / scale),
              rect.height,
              newScale
            ),
    }));

    setScale(newScale);
  };

  const zoomIn = () => zoomTo(scale + 0.25);
  const zoomOut = () => zoomTo(scale - 0.25);

  const resetZoom = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  // Начало жеста
  const handlePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();

    const point = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };

    pointersRef.current.set(event.pointerId, point);

    const points = [...pointersRef.current.values()];

    if (points.length === 1) {
      gestureRef.current = {
        mode: "pan",
        startX: point.x,
        startY: point.y,
        startOffsetX: offset.x,
        startOffsetY: offset.y,
        startScale: scale,
        startDistance: 0,
        startCenterX: 0,
        startCenterY: 0,
      };
    }

    if (points.length === 2) {
      const center = getCenter(points[0], points[1]);

      gestureRef.current = {
        mode: "pinch",
        startX: 0,
        startY: 0,
        startOffsetX: offset.x,
        startOffsetY: offset.y,
        startScale: scale,
        startDistance: getDistance(points[0], points[1]),
        startCenterX: center.x,
        startCenterY: center.y,
      };
    }
  };

  // Перемещение и увеличение двумя пальцами
  const handlePointerMove = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    if (!pointersRef.current.has(event.pointerId)) return;

    const rect = event.currentTarget.getBoundingClientRect();

    const point = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };

    pointersRef.current.set(event.pointerId, point);

    const points = [...pointersRef.current.values()];
    const gesture = gestureRef.current;

    if (!gesture) return;

    if (points.length === 2 && gesture.mode === "pinch") {
      event.preventDefault();

      if (gesture.startDistance === 0) return;

      const distance = getDistance(points[0], points[1]);
      const center = getCenter(points[0], points[1]);

      const nextScale = Math.max(
        1,
        Math.min(
          2,
          gesture.startScale * (distance / gesture.startDistance)
        )
      );

      const ratio = nextScale / gesture.startScale;

      setOffset({
        x:
          nextScale === 1
            ? 0
            : clampOffset(
                center.x -
                  (gesture.startCenterX - gesture.startOffsetX) * ratio,
                rect.width,
                nextScale
              ),
        y:
          nextScale === 1
            ? 0
            : clampOffset(
                center.y -
                  (gesture.startCenterY - gesture.startOffsetY) * ratio,
                rect.height,
                nextScale
              ),
      });

      setScale(nextScale);
      return;
    }

    if (points.length === 1 && gesture.mode === "pan") {
      if (gesture.startScale <= 1) return;

      event.preventDefault();

      setOffset({
        x: clampOffset(
          gesture.startOffsetX + point.x - gesture.startX,
          rect.width,
          gesture.startScale
        ),
        y: clampOffset(
          gesture.startOffsetY + point.y - gesture.startY,
          rect.height,
          gesture.startScale
        ),
      });
    }
  };

  // Завершение жеста
  const handlePointerUp = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    pointersRef.current.delete(event.pointerId);

    const remaining = [...pointersRef.current.values()];

    if (remaining.length === 1) {
      const point = remaining[0];

      gestureRef.current = {
        mode: "pan",
        startX: point.x,
        startY: point.y,
        startOffsetX: offset.x,
        startOffsetY: offset.y,
        startScale: scale,
        startDistance: 0,
        startCenterX: 0,
        startCenterY: 0,
      };
    } else {
      gestureRef.current = null;
    }
  };

  const getSectorSeats = (sectorCode: string) =>
    seats.filter(
      (seat) =>
        normalizeSector(seat.sector) === normalizeSector(sectorCode)
    );

  const getSectorOffers = (sectorCode: string) =>
    offers.filter(
      (offer) =>
        normalizeSector(offer.sector) === normalizeSector(sectorCode)
    );

  const getPlaceWord = (count: number) => {
    const lastTwoDigits = count % 100;
    const lastDigit = count % 10;

    if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return "мест";
    if (lastDigit === 1) return "место";
    if (lastDigit >= 2 && lastDigit <= 4) return "места";

    return "мест";
  };

  // Подготовка секторов для отображения
  const renderedBlocks: RenderedBlock[] = sections.flatMap(
    (section) =>
      section.blocks.map((block) => {
        const blockSeats = getSectorSeats(block.sectorCode);
        const blockOffers = getSectorOffers(block.sectorCode);

        const availableSeats = blockSeats.filter(
          (seat) =>
            seat.status === "available" || seat.status === "active"
        ).length;

        const isSoldOut =
          blockSeats.length > 0 &&
          blockSeats.every((seat) => seat.status === "sold");

        // Сектор доступен для выбора, если в нём есть предложения
        // и он не отмечен как полностью проданный.
        const hasOffers = blockOffers.length > 0;
        const isUnavailable = !hasOffers || isSoldOut;

        const isSelected =
          selectedRegionId === block.id && !isUnavailable;

        const fill = isSelected
          ? "#FCE8D5"
          : isSoldOut
            ? `url(#sold-hatch-${layout.id})`
            : hasOffers
              ? "#EAF2FC"
              : "#EEF2F7";

        const stroke = isSelected
          ? "#F28C28"
          : isSoldOut
            ? "#A8C6ED"
            : hasOffers
              ? "#0057A8"
              : "#D1D5DB";

        const tooltipText = isSoldOut
          ? "Все места проданы"
          : hasOffers
            ? `Доступно предложений: ${blockOffers.length}`
            : "Нет доступных предложений";

        return {
          block,
          fontSize: section.compact ? 2.8 : 4.8,
          tooltip: `${block.label || block.sectorCode} · ${tooltipText}`,
          isSelected,
          isSoldOut,
          isUnavailable,
          fill,
          stroke,
        };
      })
  );

  // Выбор только сектора с доступными предложениями
  const handleBlockClick = (
    blockId: string,
    sectorCode: string
  ) => {
    const hasOffers = getSectorOffers(sectorCode).length > 0;

    const blockSeats = getSectorSeats(sectorCode);

    const isSoldOut =
      blockSeats.length > 0 &&
      blockSeats.every((seat) => seat.status === "sold");

    if (!hasOffers || isSoldOut) return;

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
    <div className="mx-auto w-full max-w-5xl px-0">
      <div className="rounded-xl border-0 bg-white p-0 sm:rounded-2xl sm:border sm:border-[#DCE7F5] sm:p-4">
        <div className="relative">
          {/* Кнопки масштабирования */}
          <div
            className="absolute right-2 top-2 z-10 flex flex-col gap-1.5 sm:hidden"
            onPointerDown={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={zoomIn}
              disabled={scale >= 2}
              aria-label="Увеличить карту"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/85 text-xl font-semibold text-[#0057A8] shadow-md backdrop-blur-md transition active:scale-90 disabled:opacity-40"
            >
              +
            </button>

            <button
              type="button"
              onClick={zoomOut}
              disabled={scale <= 1}
              aria-label="Уменьшить карту"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/85 text-xl font-semibold text-[#0057A8] shadow-md backdrop-blur-md transition active:scale-90 disabled:opacity-40"
            >
              −
            </button>

            <button
              type="button"
              onClick={resetZoom}
              aria-label="Сбросить масштаб"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/85 text-[10px] font-bold text-[#0057A8] shadow-md backdrop-blur-md transition active:scale-90"
            >
              1:1
            </button>
          </div>

          {/* Индикатор масштаба */}
          {scale > 1 && (
            <span className="absolute bottom-3 left-3 z-10 rounded-full bg-white/85 px-3 py-1 text-xs font-bold text-[#0057A8] shadow backdrop-blur-md sm:hidden">
              {Math.round(scale * 100)}%
            </span>
          )}

          {/* Область просмотра карты */}
          <div
            ref={viewportRef}
            className="relative aspect-[285/197] w-full overflow-hidden rounded-none bg-white sm:rounded-xl"
            style={{
              touchAction: scale > 1 ? "none" : "pan-y",
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            <div
              className="absolute inset-0 h-full w-full"
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
                transformOrigin: "top left",
                willChange: scale > 1 ? "transform" : "auto",
              }}
            >
              <svg
                viewBox="0 0 285 197"
                className="block h-full w-full"
                preserveAspectRatio="xMidYMid meet"
                role="group"
                aria-label={`Схема трибун ${layout.name}`}
              >
                {/* Сектора и дополнительные зоны */}
                <g>
                  {renderedBlocks.map(
                    ({
                      block,
                      fill,
                      stroke,
                      isSelected,
                      isUnavailable,
                      tooltip,
                    }) => (
                      <path
                        key={block.id}
                        d={block.shape}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isSelected ? "1.1" : "0.65"}
                        strokeLinejoin="round"
                        role="button"
                        tabIndex={isUnavailable ? -1 : 0}
                        aria-label={tooltip}
                        aria-pressed={isSelected}
                        aria-disabled={isUnavailable}
                        title={tooltip}
                        className="focus:outline-none"
                        style={{
                          cursor: isUnavailable
                            ? "not-allowed"
                            : "pointer",
                          outline: "none",
                        }}
                        onClick={() =>
                          handleBlockClick(block.id, block.sectorCode)
                        }
                        onKeyDown={(event) =>
                          handleKeyDown(
                            event,
                            block.id,
                            block.sectorCode
                          )
                        }
                      />
                    )
                  )}
                </g>

                {/* Баскетбольная площадка */}
                <g
                  transform="translate(95 76.3) scale(0.95)"
                  fill="none"
                  stroke="#0057A8"
                  strokeWidth="0.65"
                  strokeLinejoin="round"
                  pointerEvents="none"
                >
                  <rect
                    x="0"
                    y="0"
                    width="84"
                    height="48"
                    fill="#FCE8D5"
                    stroke="#F28C28"
                    strokeWidth="0.8"
                  />

                  <rect x="2" y="2" width="80" height="44" />

                  <path d="M42 2V46" />
                  <circle cx="42" cy="24" r="7" />

                  <rect x="2" y="11" width="13" height="26" />
                  <path d="M15 14a10 10 0 0 1 0 20" />
                  <circle cx="7" cy="24" r="1" />

                  <rect x="69" y="11" width="13" height="26" />
                  <path d="M69 14a10 10 0 0 0 0 20" />
                  <circle cx="77" cy="24" r="1" />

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

                {/* Подписи секторов */}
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

                {/* Контур выбранного сектора */}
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
                      <path
                        key={`selected-${block.id}`}
                        d={block.shape}
                      />
                    ))}
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Легенда */}
      <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-3">
        <div className="flex items-center gap-2 text-xs text-gray-600">
          <span className="h-4 w-4 rounded border border-[#0057A8] bg-[#EAF2FC]" />
          Есть доступные места
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-600">
          <span className="h-4 w-4 rounded border-2 border-[#F28C28] bg-[#FCE8D5]" />
          Выбранный сектор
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

      {/* Название арены */}
      <p className="mt-3 text-center text-xs font-bold tracking-wider text-gray-400">
        {layout.name.toUpperCase()} · {layout.city.toUpperCase()}
      </p>
    </div>
  );
}
