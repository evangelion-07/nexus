import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const port = Number(process.env.PORT || 5000);
const missing = ["MONGO_URI", "JWT_SECRET"].filter((name) => !process.env[name]);

if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(", ")}`);
  process.exit(1);
}

try {
  await connectDB(process.env.MONGO_URI);
  app.listen(port, () => console.log(`Nexus API listening on port ${port}`));
} catch (error) {
  console.error(`Database connection failed: ${error.message}`);
  process.exit(1);
}
