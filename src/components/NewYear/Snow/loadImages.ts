function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** Лише ті картинки, що справді завантажилися: з «битою» canvas падає з помилкою */
export async function loadImages(
  sources: string[],
): Promise<HTMLImageElement[]> {
  const images = await Promise.all(sources.map(loadImage));
  return images.filter((image) => image !== null);
}
