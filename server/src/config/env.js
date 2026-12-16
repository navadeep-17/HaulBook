import { readSettings } from "./settings.js";

export const env = readSettings(process.env);
