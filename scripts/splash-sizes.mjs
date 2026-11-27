const iPadSizes = [[744, 1133], [768, 1024], [810, 1080], [820, 1180], [834, 1112], [834, 1194], [834, 1210], [1024, 1366], [1032, 1376]];
export const splashes = iPadSizes.flatMap(([w, h]) => ['portrait', 'landscape'].map((orientation) => ({
  name: `ipad-${w}x${h}-${orientation}`,
  width: 2 * (orientation === 'portrait' ? w : h),
  height: 2 * (orientation === 'portrait' ? h : w),
  media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: 2) and (orientation: ${orientation})`
})));
