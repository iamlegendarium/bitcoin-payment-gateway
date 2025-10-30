import express from "express";
import { createPayment, getPaymentStatus } from "../controllers/payment.controller.js";
import { rateLimit } from "express-rate-limit";

const router = express.Router();

//10 requests per minute per IP
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: "Too many requests, please try again later." }
});

router.post("/create", limiter, createPayment);
router.get("/:id", getPaymentStatus);

export default router;