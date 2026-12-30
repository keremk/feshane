// Pick a budget before decoding images or allocating shadows. Frame-rate
// feedback only becomes available after all of those allocations succeed.
export function qualityFor(userAgent: string, touchPoints: number) {
  // iPadOS can request desktop pages and identify itself as Macintosh.
  const mobile = /Android|iPhone|iPod|iPad|Mobile/i.test(userAgent)
    || (/Macintosh/i.test(userAgent) && touchPoints > 1);
  return mobile ? {
    mobile, surface: 512, lampTile: 128, key: 1536, roof: 1024, headlights: 768,
    previewPixels: 720_000, startScale: .7,
  } : {
    mobile, surface: 4096, lampTile: 512, key: 4096, roof: 3072, headlights: 2048,
    previewPixels: 2_900_000, startScale: 1,
  };
}

export const quality = qualityFor(navigator.userAgent, navigator.maxTouchPoints);
