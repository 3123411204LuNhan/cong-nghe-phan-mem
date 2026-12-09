import express from "express";
import dotenv from "dotenv";
dotenv.config();
import connect from "./config/database.js";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import logger from "./config/logger.js";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { initSocket } from "./socket/index.js";
import { adminV1Routes } from "./api/v1/admin/routes/index.route.js";
import { clientV1Routes } from "./api/v1/client/routes/index.route.js";
import { apiLimiter } from "./middlewares/rateLimiter.middleware.js";

const app = express();
const port = process.env.PORT || 3000;
const mobileWebOrigins = [process.env.MOBILE_WEB_URL].filter(Boolean);
if (app.get("env") === "development") {
  const lanAddresses = Object.values(networkInterfaces())
    .flat()
    .filter((entry) => entry?.family === "IPv4" && !entry.internal)
    .map((entry) => entry.address);
  mobileWebOrigins.push(
    ...["localhost", "127.0.0.1", "[::1]", ...lanAddresses].map(
      (host) => `http://${host}:8081`,
    ),
  );
}
app.locals.mobileWebOrigins = mobileWebOrigins;
const clientOrigins = [process.env.CLIENT_URL, ...mobileWebOrigins].filter(
  Boolean,
);

// cần thiết để rate-limit hoạt động chính xác theo từng IP người dùng khi deploy.
app.set("trust proxy", 1);

// Tự động kích hoạt headers bảo mật mặc định (XSS, Clickjacking, HSTS, ẩn X-Powered-By...)
app.use(helmet());

app.use(
  cors({
    origin: clientOrigins,
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());

app.use("/api/v1", apiLimiter);

const server = createServer(app);
initSocket(server, clientOrigins);

adminV1Routes(app);
clientV1Routes(app);

connect().then(() => {
  server.listen(port, () => {
    logger.logInfo(`Example app listening on port ${port}`, {
      port,
      env: process.env.NODE_ENV,
    });
  });
});
