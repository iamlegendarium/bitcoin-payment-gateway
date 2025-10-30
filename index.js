import express from "express";
import dotenv from "dotenv";
import sequelize from "./config/db.js";
import "./workers/paymentWatcher.js";

import paymentRoutes from "./routes/payment.routes.js";

dotenv.config();
const app = express();

app.use(express.json());
app.use("/api/payments", paymentRoutes);

sequelize.sync().then(() => {
  console.log("Database connected");
  app.listen(process.env.PORT, () =>
    console.log(`Server running on port ${process.env.PORT}`)
  );
});
