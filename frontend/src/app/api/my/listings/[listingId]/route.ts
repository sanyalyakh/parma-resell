
import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type RouteContext = {
  params: Promise<{
    listingId: string;
  }>;
};

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    if (!API_URL) {
      throw new Error("Не указан NEXT_PUBLIC_API_URL");
    }

    const token = request.cookies.get("access_token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Необходима авторизация" },
        { status: 401 }
      );
    }

    const { listingId } = await params;
    const body = await request.json();
    const seasonTicketId = body.season_ticket_id;

    if (!listingId || !seasonTicketId) {
      return NextResponse.json(
        { message: "Необходимо выбрать абонемент" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${API_URL}/my/listings/${encodeURIComponent(listingId)}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          season_ticket_id: seasonTicketId,
        }),
        cache: "no-store",
      }
    );

    const responseText = await response.text();

    let data: Record<string, unknown> = {};

    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch {
      return NextResponse.json(
        { message: "Некорректный ответ сервера при изменении предложения" },
        { status: 502 }
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            data.message ||
            data.error ||
            "Не удалось изменить предложение",
        },
        { status: response.status }
      );
    }

    return NextResponse.json(
      responseText ? data : { updated: true },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { message: "Ошибка при изменении предложения" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    if (!API_URL) {
      throw new Error("Не указан NEXT_PUBLIC_API_URL");
    }

    const token = request.cookies.get("access_token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Необходима авторизация" },
        { status: 401 }
      );
    }

    const { listingId } = await params;

    if (!listingId) {
      return NextResponse.json(
        { message: "Не указан ID предложения" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${API_URL}/my/listings/${encodeURIComponent(listingId)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    const text = await response.text();
    let data: Record<string, unknown> = {};

    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      return NextResponse.json(
        { message: "Некорректный ответ сервера" },
        { status: 502 }
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            data.message || data.error || "Не удалось удалить предложение",
        },
        { status: response.status }
      );
    }

    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: "Ошибка при удалении предложения" },
      { status: 500 }
    );
  }
}
