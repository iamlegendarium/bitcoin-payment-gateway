import axios from "axios";
import { bitcoinRPC } from "../utils/bitcoinRPC.js";
import Payment from "../models/payment.model.js";
import { validateAmount } from "../utils/validators.js";

export async function createPayment(req, res) {
  try {
    const { amount, metadata = {} } = req.body;

    // Validate amount
    if (!validateAmount(amount)) {
      return res.status(400).json({ 
        error: "Invalid amount. Must be a positive number." 
      });
    }

    // Generate a new BTC address my Bitcoin Knots node
    const address = await bitcoinRPC("getnewaddress", ["", "bech32"]);

    const payment = await Payment.create({
      address,
      amount: parseFloat(amount).toFixed(8), // Store as string with 8 decimals
      status: "pending",
      metadata: JSON.stringify(metadata),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h 
    });

    // Notify n8n workflow asynchronously
    notifyN8n({
      id: payment.id,
      address: payment.address,
      amount: payment.amount,
      status: payment.status,
      qrCode: payment.qrCode,
      event: "payment_created"
    }).catch(err => 
      console.error("N8N notification failed:", err.message)
    );

    res.status(201).json({
      success: true,
      message: "Payment created successfully",
      data: {
        id: payment.id,
        address: payment.address,
        amount: payment.amount,
        status: payment.status,
        expiresAt: payment.expiresAt,
        qrCode: `bitcoin:${address}?amount=${amount}`
      }
    });
  } catch (err) {
    console.error("Error creating payment:", err.message);
    
    res.status(500).json({ 
      success: false,
      error: "Failed to create payment",
      message: process.env.NODE_ENV === "development" ? err.message : undefined
    });
  }
}

export async function getPaymentStatus(req, res) {
  try {
    const { id } = req.params;
    
    const payment = await Payment.findByPk(id);
    
    if (!payment) {
      return res.status(404).json({ 
        success: false,
        error: "Payment not found" 
      });
    }

    // Check if payment expired
    if (payment.status === "pending" && new Date() > payment.expiresAt) {
      await payment.update({ status: "expired" });
    }

    res.json({
      success: true,
      data: {
        id: payment.id,
        address: payment.address,
        amount: payment.amount,
        status: payment.status,
        txid: payment.txid,
        confirmations: payment.confirmations,
        expiresAt: payment.expiresAt,
        createdAt: payment.createdAt,
        updatedAt: payment.updatedAt
      }
    });
  } catch (err) {
    console.error("Error fetching payment:", err.message);
    res.status(500).json({ success: false, error: "Server error" });
  }
}

// Webhook notification to n8n with retry logic
async function notifyN8n(payload, retries = 3) {
  const webhookUrl = process.env.N8N_WEBHOOK_URL;

  for (let i = 0; i < retries; i++) {
    try {
      await axios.post(webhookUrl, payload, {
        timeout: 5000,
        headers: { "Content-Type": "application/json" }
      });
      
      console.log(`N8N notification sent: ${payload.event}`);
      return true;
    } catch (err) {
      console.error(`N8N notification failed (attempt ${i + 1}/${retries}):`, 
        err.message);
      
      if (i < retries - 1) {
        // Exponential backoff: 1s, 2s, 4s
        await new Promise(resolve => 
          setTimeout(resolve, Math.pow(2, i) * 1000)
        );
      }
    }
  }
  
  return false;
}
