
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/app/components/Header";

type TicketVerificationStatus =
  | "pending"
  | "verified"
  | "rejected"
  | "revoked";

type SeasonTicket = {
  id: string;
  club_id: string;
  seat_id: string;
  season: string;
  verification_status: TicketVerificationStatus;
  sector: string;
  row: string;
  number: string;
  venue_id: string;
  venue_name: string;
};

const ticketStatusLabels: Record<TicketVerificationStatus, string> = {
  verified: "Подтверждён",
  pending: "Ожидает подтверждения",
  rejected: "Отклонён",
  revoked: "Аннулирован",
};

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<SeasonTicket[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadSubscriptions() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/my/tickets", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? "Необходимо войти в аккаунт, чтобы увидеть абонементы."
              : data.message || "Не удалось загрузить абонементы."
          );
        }

        setSubscriptions(data.items ?? []);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Не удалось загрузить абонементы."
        );
      } finally {
        setLoading(false);
      }
    }

    loadSubscriptions();
  }, []);

  const filteredSubscriptions = showAll
    ? subscriptions
    : subscriptions.filter(
        (ticket) => ticket.verification_status === "verified"
      );

  return (
    <main className="min-h-screen bg-[#F3F6FA]">
      <Header />

      <div className="px-6 py-12 md:px-16">
        <div className="mx-auto max-w-6xl">
          <p className="text-sm font-bold uppercase tracking-widest text-[#F28C28]">
            PARMA RESELL
          </p>

          <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-black text-gray-900">
                Мои абонементы
              </h1>

              <p className="mt-2 text-gray-500">
                Все абонементы, привязанные к твоему номеру телефона
              </p>
            </div>

            <div className="rounded-xl bg-white px-5 py-3 shadow-sm">
              <p className="text-sm text-gray-500">
                Всего абонементов
              </p>
              <p className="mt-1 text-2xl font-black text-[#0057A8]">
                {subscriptions.length}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={() => setShowAll(false)}
              className={`rounded-xl px-5 py-2.5 text-sm font-bold transition ${
                !showAll
                  ? "bg-[#0057A8] text-white"
                  : "bg-white text-gray-600 hover:bg-gray-100"
              }`}
            >
              Подтверждённые
            </button>

            <button
              onClick={() => setShowAll(true)}
              className={`rounded-xl px-5 py-2.5 text-sm font-bold transition ${
                showAll
                  ? "bg-[#0057A8] text-white"
                  : "bg-white text-gray-600 hover:bg-gray-100"
              }`}
            >
              Все абонементы
            </button>
          </div>

          {loading ? (
            <div className="mt-8 rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <p className="font-semibold text-gray-500">
                Загружаем абонементы...
              </p>
            </div>
          ) : error ? (
            <div className="mt-8 rounded-2xl border border-red-200 bg-white px-6 py-12 text-center shadow-sm">
              <h2 className="text-xl font-black text-gray-900">
                Не удалось загрузить абонементы
              </h2>
              <p className="mt-2 text-sm text-red-600">{error}</p>
            </div>
          ) : filteredSubscriptions.length > 0 ? (
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredSubscriptions.map((subscription) => (
                <div
                  key={subscription.id}
                  className="overflow-hidden rounded-2xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="bg-[#0057A8] p-6 text-white">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-bold tracking-wider">
                        БК ПАРМА
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          subscription.verification_status === "verified"
                            ? "bg-green-400/20 text-green-100"
                            : "bg-white/20 text-white"
                        }`}
                      >
                        {ticketStatusLabels[subscription.verification_status]}
                      </span>
                    </div>

                    <p className="mt-8 text-sm text-blue-200">
                      СЕЗОННЫЙ АБОНЕМЕНТ
                    </p>

                    <h2 className="mt-1 text-3xl font-black">
                      ПАРМА
                    </h2>

                    <p className="mt-3 text-sm text-blue-100">
                      Сезон {subscription.season}
                    </p>
                  </div>

                  <div className="p-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                      Место на арене
                    </p>

                    <div className="mt-4 grid grid-cols-3 gap-3">
                      <div className="rounded-xl bg-[#F3F6FA] p-3">
                        <p className="text-xs text-gray-500">Сектор</p>
                        <p className="mt-1 font-black text-gray-900">
                          {subscription.sector}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#F3F6FA] p-3">
                        <p className="text-xs text-gray-500">Ряд</p>
                        <p className="mt-1 font-black text-gray-900">
                          {subscription.row}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#F3F6FA] p-3">
                        <p className="text-xs text-gray-500">Место</p>
                        <p className="mt-1 font-black text-gray-900">
                          {subscription.number}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 text-sm text-gray-500">
                      {subscription.venue_name}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="30"
                  height="30"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#0057A8"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 9V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v3a3 3 0 0 0 0 6v3a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-3a3 3 0 0 0 0-6Z" />
                  <path d="M13 5v2" />
                  <path d="M13 17v2" />
                  <path d="M13 11v2" />
                </svg>
              </div>

              <h2 className="mt-5 text-xl font-black text-gray-900">
                {subscriptions.length === 0
                  ? "Абонементов пока нет"
                  : "Подходящих абонементов нет"}
              </h2>

              <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
                {subscriptions.length === 0
                  ? "Здесь появятся абонементы, привязанные к твоему номеру телефона."
                  : "В этой категории пока нет абонементов."}
              </p>
            </div>
          )}

          <Link
            href="/"
            className="mt-10 inline-block text-sm font-semibold text-[#0057A8] transition hover:text-[#F28C28]"
          >
            ← Вернуться на главную
          </Link>
        </div>
      </div>
    </main>
  );
}
