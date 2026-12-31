import { readPixels } from "./pixels";
import type { Picture, Size } from "./review";

const MAX_BYTES = 20_000_000;

function draw(image: CanvasImageSource, { width, height }: Size): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser can't read the picture.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, width, height);
  return ctx;
}

/** Everything here happens in the browser. The picture isn't uploaded. */
export async function openPicture(file: Blob) {
  if (!/^image\/(png|jpeg|webp|avif|gif)$/.test(file.type)) throw new Error("Choose a picture: PNG, JPG or WebP.");
  if (file.size > MAX_BYTES) throw new Error("That picture is over 20 MB. Save a smaller one.");
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error("That picture can't be opened. It may be damaged."); });
  const { width, height } = bitmap;
  if (width < 200 || height < 150) throw new Error("That picture is too small to check. Use a full screenshot.");
  if (width * height > 60_000_000) throw new Error("That picture has too many pixels. Crop it or save it smaller.");

  const scale = Math.max(1, width / 480);
  const small = { width: Math.round(width / scale), height: Math.max(1, Math.round(height / scale)) };
  const pixels = draw(bitmap, small).getImageData(0, 0, small.width, small.height);
  const picture: Picture = {
    width, height,
    jpeg: async (size) => draw(bitmap, size).canvas.toDataURL("image/jpeg", 0.85).split(",")[1],
  };
  return { picture, src: URL.createObjectURL(file), ...readPixels(pixels, scale) };
}

export async function fromDataUrl(src: string, size: Size): Promise<Picture> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return { ...size, jpeg: async (to) => draw(image, to).canvas.toDataURL("image/jpeg", 0.85).split(",")[1] };
}
