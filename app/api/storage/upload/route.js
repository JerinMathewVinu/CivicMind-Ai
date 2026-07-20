import { NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicUploadsDir = path.resolve(__dirname, "../../../../public/uploads");

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    
    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const originalName = file.name || "upload.bin";
    const fileExt = originalName.split(".").pop() || "bin";
    const cleanBaseName = originalName
      .substring(0, originalName.lastIndexOf("."))
      .replace(/[^a-zA-Z0-9]/g, "_");
    
    const uniqueFileName = `${cleanBaseName}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${fileExt}`;

    // Ensure uploads directory exists
    if (!fs.existsSync(publicUploadsDir)) {
      fs.mkdirSync(publicUploadsDir, { recursive: true });
    }

    const filePath = path.join(publicUploadsDir, uniqueFileName);
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    await fs.promises.writeFile(filePath, buffer);

    return NextResponse.json({
      path: uniqueFileName,
      success: true
    });
  } catch (error) {
    console.error("Storage upload error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
