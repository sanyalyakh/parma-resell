import type { Match } from "@/app/data/matches";

type MatchCardProps = {
  match: Match;
};

export default function MatchCard({ match }: MatchCardProps) {
  const date = new Date(match.starts_at);

  const formattedDate = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);

  const formattedTime = new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

  const statusLabels: Record<Match["status"], string> = {
    scheduled: "Предстоящий матч",
    live: "Матч идёт",
    finished: "Завершён",
    cancelled: "Отменён",
  };

  return (
    <article className="flex flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">

      {/* Статус матча */}
      <div className="mb-6 flex items-center justify-between gap-2">
        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700">
          {statusLabels[match.status]}
        </span>

        <span className="text-sm font-black tracking-wide text-[#0057A8]">
          PARMA<span className="text-[#F28C28]">.</span>
        </span>
      </div>

      {/* Названия команд */}
      <div className="flex min-h-16 items-center justify-between gap-2">
        <h3 className="text-xl font-black text-gray-900">
          ПАРМА
        </h3>

        <span className="text-lg font-bold text-[#F28C28]">
          VS
        </span>

        <h3 className="max-w-[45%] text-right text-xl font-black text-gray-900">
          {match.opponent}
        </h3>
      </div>

      <div className="my-6 border-t border-gray-100" />

      {/* Дата и время */}
      <div className="space-y-4">

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
            Дата матча
          </p>

          <p className="mt-1 font-semibold text-gray-900">
            {formattedDate}
          </p>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
            Начало матча
          </p>

          <p className="mt-1 font-semibold text-gray-900">
            {formattedTime}
          </p>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
            Арена
          </p>

          <p className="mt-1 font-semibold text-gray-900">
            УДС «Молот» · Пермь
          </p>
        </div>

      </div>

      {/* Кнопка */}
      <a
        href={`/matches/${match.id}`}
        className="mt-7 block w-full rounded-xl bg-[#0057A8] px-5 py-3.5 text-center font-bold text-white transition hover:bg-[#004580]"
      >
        Выбрать места →
      </a>

    </article>
  );
}
