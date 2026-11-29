/** SVGs are not run through the Next.js optimizer (it blocks them by default). */
export const skipOptimization = (src: string) => src.toLowerCase().endsWith(".svg");
