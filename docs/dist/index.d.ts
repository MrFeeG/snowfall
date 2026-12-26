export interface SnowOptions {
    enabled?: boolean;
    density?: number;
    speed?: number;
    wind?: number;
    color?: string;
    accumulation?: boolean;
    shakeOnHover?: boolean;
    /** true uses December through February. Custom months use 1–12. */
    seasonal?: boolean | readonly number[];
}
export declare function createSnowfall(options?: SnowOptions): {
    start: () => void;
    stop: () => void;
    update: (next: SnowOptions) => void;
};
