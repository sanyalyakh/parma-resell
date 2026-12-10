
import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function getResponseData(response: Response) {
  const text = await response.text();

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return {
      message: "Сервер вернул некорректный ответ",
    };
  }
}

// Получение предложений
export async function GET(request: NextRequest) {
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

    const response = await fetch(`${API_URL}/my/listings`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await getResponseData(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            data.message || data.error || "Не удалось получить предложения",
        },
        { status: response.status }
      );
    }

    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: "Не удалось получить предложения продавца" },
      { status: 500 }
    );
  }
}

// Создание предложения
export async function POST(request: NextRequest) {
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

    const payload: unknown = await request.json().catch(() => null);

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json(
        { message: "Некорректные данные предложения" },
        { status: 400 }
      );
    }

    const body = payload as Record<string, unknown>;

    if (
      typeof body.season_ticket_id !== "string" ||
      !body.season_ticket_id.trim() ||
      typeof body.match_id !== "string" ||
      !body.match_id.trim()
    ) {
      return NextResponse.json(
        { message: "Выберите абонемент и матч" },
        { status: 400 }
      );
    }

    const response = await fetch(`${API_URL}/my/listings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        season_ticket_id: body.season_ticket_id,
        match_id: body.match_id,
      }),
      cache: "no-store",
    });

    const data = await getResponseData(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            data.message || data.error || "Не удалось создать предложение",
        },
        { status: response.status }
      );
    }

    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: "Ошибка при создании предложения" },
      { status: 500 }
    );
  }
}
