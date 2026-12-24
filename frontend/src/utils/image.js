const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.82;

// Los celulares/tablets muestran camara + galeria; las computadoras, solo archivo.
export function isMobileDevice() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const iPadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return mobileUa || iPadOs;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => resolve({ image, cleanup: () => URL.revokeObjectURL(url) });
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No pudimos leer esa imagen. Probá con una foto JPG, PNG o WebP."));
    };
    image.src = url;
  });
}

// Reduce y comprime la foto en el navegador antes de subirla para que sea liviana.
export async function prepareCheckPhoto(file) {
  if (!file) throw new Error("No se seleccionó ninguna foto.");
  if (file.type && !file.type.startsWith("image/")) {
    throw new Error("Elegí una imagen (JPG, PNG o WebP).");
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error("La foto es demasiado grande. Elegí una de menos de 25 MB.");
  }

  const { image, cleanup } = await loadImage(file);
  try {
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new Error("No pudimos leer esa imagen.");

    const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No pudimos procesar la imagen.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(image, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error("No pudimos procesar la imagen."));
        },
        "image/jpeg",
        JPEG_QUALITY
      );
    });

    return new File([blob], "check.jpg", { type: "image/jpeg" });
  } finally {
    cleanup();
  }
}
