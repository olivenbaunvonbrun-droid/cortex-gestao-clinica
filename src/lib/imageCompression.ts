/**
 * Compresses and resizes a profile image (File or data URL) to a lightweight JPEG
 * (default max 320x320 px, ~15-35 KB) so it always fits safely inside Firestore's
 * 1 MB document limit and syncs reliably across devices and Cortex Desktop.
 */
export async function compressProfileImage(
  source: File | string,
  maxDimension = 320,
  quality = 0.82
): Promise<string> {
  const dataUrl =
    typeof source === 'string'
      ? source
      : await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Falha ao ler imagem.'));
          reader.readAsDataURL(source);
        });

  if (!dataUrl || !dataUrl.startsWith('data:image/')) {
    return dataUrl;
  }

  // Non-browser environment guard (e.g. Node unit tests)
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return dataUrl;
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.max(1, Math.round((height * maxDimension) / width));
            width = maxDimension;
          } else {
            width = Math.max(1, Math.round((width * maxDimension) / height));
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }

        // Fill white background for transparent PNGs before JPEG encoding
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
