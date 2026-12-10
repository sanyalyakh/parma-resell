
import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type RouteContext = {
  params: Promise<{
    listingId: string;
  }>;
};

export async function POST(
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
      `${API_URL}/my/listings/${encodeURIComponent(listingId)}/publish`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    const responseText = await response.text();

    let data: {
      message?: string;
      error?: string;
      [key: string]: unknown;
    } = {};

    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch {
      return NextResponse.json(
        { message: "Некорректный ответ сервера при публикации" },
        { status: 502 }
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            data.message ||
            data.error ||
            "Не удалось опубликовать предложение",
        },
        { status: response.status }
      );
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: "Ошибка при публикации предложения" },
      { status: 500 }
    );
  }
}
