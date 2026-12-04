import crypto from "node:crypto";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const unsignedPreset =
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim();
  const folder =
    process.env.CLOUDINARY_UPLOAD_FOLDER?.trim() || "wbs-dp3ap2kb-bogor";

  if (!cloudName) {
    return NextResponse.json(
      {
        error:
          "Cloudinary belum dikonfigurasi. Isi NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME di .env.local.",
      },
      { status: 500 }
    );
  }

  if (apiSecret && /^\*+$/.test(apiSecret)) {
    return NextResponse.json(
      {
        error:
          "CLOUDINARY_API_SECRET di .env.local masih berisi tanda bintang (**********). Klik ikon mata di Cloudinary Dashboard > API Keys untuk menyalin API Secret asli, lalu restart server dev.",
      },
      { status: 500 }
    );
  }

  // Jika API Key & Secret tersedia, gunakan Signed Upload (lebih aman)
  if (apiKey && apiSecret) {
    let body: { folder?: string } = {};
    try {
      body = (await request.json()) as { folder?: string };
    } catch {
      body = {};
    }

    const targetFolder = body.folder || folder;
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${targetFolder}&timestamp=${timestamp}`;
    const signature = crypto
      .createHash("sha1")
      .update(`${paramsToSign}${apiSecret}`)
      .digest("hex");

    return NextResponse.json({
      mode: "signed",
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder: targetFolder,
    });
  }

  // Fallback jika pengguna hanya mengkonfigurasi Unsigned Upload Preset
  if (unsignedPreset) {
    return NextResponse.json({
      mode: "unsigned",
      cloudName,
      uploadPreset: unsignedPreset,
      folder,
    });
  }

  return NextResponse.json(
    {
      error:
        "Kredensial upload Cloudinary belum lengkap. Isi CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET atau NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET.",
    },
    { status: 500 }
  );
}
