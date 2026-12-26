"use client";
import { useEffect } from "react";
import { createSnowfall, type SnowOptions } from "./index.js";
export function Snowfall({
  enabled,
  density,
  speed,
  wind,
  color,
  accumulation,
  shakeOnHover,
  seasonal,
}: SnowOptions) {
  const key = JSON.stringify({
    enabled,
    density,
    speed,
    wind,
    color,
    accumulation,
    shakeOnHover,
    seasonal,
  });
  useEffect(() => {
    const snow = createSnowfall(JSON.parse(key));
    snow.start();
    return snow.stop;
  }, [key]);
  return null;
}
