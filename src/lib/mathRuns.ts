// Keep Latin variables and their exponents in the same directional run as operators.
const MATH_RUN = /((?:\[\[[^\]]*\]\]|[A-Za-z0-9٠-٩۰-۹\u2070-\u209F\u00B2\u00B3\u00B9+\-−±×÷=<>().,%\s])*(?:\[\[[^\]]*\]\]|[A-Za-z0-9٠-٩۰-۹])(?:\[\[[^\]]*\]\]|[A-Za-z0-9٠-٩۰-۹\u2070-\u209F\u00B2\u00B3\u00B9+\-−±×÷=<>().,%\s])*)/g;

export const splitMathRuns = (text: string): string[] => text.split(MATH_RUN);