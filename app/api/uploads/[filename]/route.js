import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const UPLOAD_NAME = /^[a-z0-9_-]+-[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:jpg|png|webp|avif)$/i;
const CONTENT_TYPES = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

export async function GET(_request, { params }) {
  const { filename } = await params;
  if (!UPLOAD_NAME.test(filename)) {
    return new NextResponse("Image not found.", { status: 404 });
  }

  try {
    const image = await readFile(join(process.cwd(), "public", "assets", "uploads", filename));
    const extension = filename.split(".").at(-1).toLowerCase();
    return new NextResponse(image, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "Content-Length": String(image.byteLength),
        "Content-Type": CONTENT_TYPES[extension],
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error.code === "ENOENT") {
      return new NextResponse("Image not found.", { status: 404 });
    }
    console.error("Could not serve uploaded image:", error);
    return new NextResponse("Image could not be loaded.", { status: 500 });
  }
}
