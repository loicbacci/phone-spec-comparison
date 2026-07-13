export function computePpi(width: number, height: number, inches: number): number {
  if (width <= 0 || height <= 0 || inches <= 0) {
    throw new Error("Width, height, and inches must be positive");
  }
  const diagonalPixels = Math.sqrt(width * width + height * height);
  return Math.round(diagonalPixels / inches);
}
