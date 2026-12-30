import "dotenv/config";
import { Pool } from "pg";

export const db = new Pool();