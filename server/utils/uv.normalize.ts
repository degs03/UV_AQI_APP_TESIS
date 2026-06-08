const GUVA_TABLE: ReadonlyArray<readonly [number, number]> = [
  [50, 0],
  [227, 1],
  [318, 2],
  [408, 3],
  [503, 4],
  [606, 5],
  [696, 6],
  [795, 7],
  [881, 8],
  [976, 9],
  [1079, 10],
  [1170, 11],
];

export function guvaVoltageToUVIndex(voltageMv: number): number {
  if (!Number.isFinite(voltageMv) || voltageMv <= GUVA_TABLE[0][0]) {
    return 0;
  }

  const last = GUVA_TABLE[GUVA_TABLE.length - 1];
  if (voltageMv >= last[0]) {
    return last[1];
  }

  for (let i = 1; i < GUVA_TABLE.length; i++) {
    const [vHigh, uvHigh] = GUVA_TABLE[i];
    if (voltageMv <= vHigh) {
      const [vLow, uvLow] = GUVA_TABLE[i - 1];
      const ratio = (voltageMv - vLow) / (vHigh - vLow);
      const uv = uvLow + ratio * (uvHigh - uvLow);
      return Math.round(uv * 10) / 10;
    }
  }

  return last[1];
}

export function guvaAdcToUVIndex(
  adc: number,
  vrefMv = 3300,
  adcMax = 4095
): number {
  if (!Number.isFinite(adc) || adc <= 0 || adcMax <= 0) {
    return 0;
  }
  const voltageMv = (adc / adcMax) * vrefMv;
  return guvaVoltageToUVIndex(voltageMv);
}
