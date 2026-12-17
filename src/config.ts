import { config } from 'dotenv-safe';
config();

export const ENV = process.env.ENV;
export const IS_PROD = ENV === "production";
export const PORT: number = +(process.env.PORT ?? 7080);

export const JWT_ACCESS_SECRET: string = process.env.JWT_ACCESS_SECRET || "";
export const JWT_REFRESH_SECRET: string = process.env.JWT_REFRESH_SECRET || "";
export const JWT_ACCESS_EXPIRESIN: number = parseInt(process.env.JWT_ACCESS_EXPIRESIN || "900", 10);
export const JWT_REFRESH_EXPIRESIN: number = parseInt(process.env.JWT_REFRESH_EXPIRESIN || "604800", 10);

if (
    JWT_ACCESS_SECRET.length < 32 ||
    JWT_REFRESH_SECRET.length < 32 ||
    JWT_ACCESS_SECRET === "testing" ||
    JWT_REFRESH_SECRET === "testing"
) {
    throw new Error(
        "FATAL: JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be at least 32 characters and not 'testing'."
    );
}

export const MQTT_URI: string = process.env.MQTT_URI || "";
export const MONGODB_URI: string = process.env.MONGODB_URI || "";
export const BACKEND_LOCATION: string = process.env.BACKEND_LOCATION || (IS_PROD ? "cloud" : "local");
export const SQLITE_PATH: string = process.env.SQLITE_PATH || "database/db.sqlite3";
export const FIRMWARE: string = process.env.FIRMWARE || "";
