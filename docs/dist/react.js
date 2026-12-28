"use client";
import { useEffect, useRef, useState } from "react";
import { createSnowfall } from "./index.js";
export function Snowfall(options) {
    const [snow] = useState(() => createSnowfall(options));
    const previous = useRef(options);
    useEffect(() => {
        snow.start();
        return snow.stop;
    }, [snow]);
    useEffect(() => {
        // A removed prop restores its default, unlike an omitted partial update.
        const next = { ...options };
        for (const key of Object.keys(previous.current))
            if (!(key in next))
                next[key] = undefined;
        previous.current = options;
        snow.update(next);
    }, [snow, options]);
    return null;
}
