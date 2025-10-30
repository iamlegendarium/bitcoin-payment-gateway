import axios from "axios";
import Payment from "../models/payment.model.js";
import { bitcoinRPC } from "../utils/bitcoinRPC.js";
import { Op } from "sequelize";
import dotenv from "dotenv";
dotenv.config();

const POLL_INTERVAL = parseInt(process.env.POLL_INTERVAL) || 60000;
const MIN_CONFIRMATIONS = parseInt(process.env.MIN_CONFIRMATIONS) || 1;
const MAX_CONFIRMATIONS = 6;

class PaymentWatcher {
  constructor() {
    this.isRunning = false;
  }

  async start() {
    console.log("Payment Watcher started");
    this.checkPayments();
  }

  async checkPayments() {
    if (this.isRunning) return;
    this.isRunning = true;

    try {
      console.log(`Checking payments at ${new Date().toISOString()}`);

      // Check pending payments
      await this.checkPendingPayments();
      
      // Update confirmations for recently confirmed payments
      await this.updateConfirmations();
      
      // Expire old pending payments
      await this.expireOldPayments();

    } catch (err) {
      console.error("Payment check error:", err.message);
    } finally {
      this.isRunning = false;
      setTimeout(() => this.checkPayments(), POLL_INTERVAL);
    }
  }

  async checkPendingPayments() {
    const pendingPayments = await Payment.findAll({
      where: { 
        status: "pending",
        expiresAt: { [Op.gt]: new Date() }
      }
    });

    console.log(`Found ${pendingPayments.length} pending payment(s)`);

    for (const payment of pendingPayments) {
      try {
        await this.checkPayment(payment);
      } catch (err) {
        console.error(`Error checking payment ${payment.id}:`, err.message);
      }
    }
  }

  async checkPayment(payment) {
    const { address, id, amount } = payment;

    // Get received amount with minimum confirmations
    const received = await bitcoinRPC("getreceivedbyaddress", [
      address, 
      MIN_CONFIRMATIONS
    ]);

    if (received >= parseFloat(amount)) {
      console.log(`Payment ${id} confirmed for ${address}`);

      // Get transaction details
      const txList = await bitcoinRPC("listtransactions", ["*", 10, 0, true]);
      const tx = txList.find(t => t.address === address && t.category === "receive");

      await payment.update({ 
        status: "confirmed",
        txid: tx?.txid || null,
        confirmations: tx?.confirmations || MIN_CONFIRMATIONS,
        confirmedAt: new Date()
      });

      // Notify n8n
      await this.notifyPaymentConfirmed(payment);
    }
  }

  async updateConfirmations() {
    const recentlyConfirmed = await Payment.findAll({
      where: { 
        status: "confirmed",
        confirmations: { [Op.lt]: MAX_CONFIRMATIONS }
      }
    });

    for (const payment of recentlyConfirmed) {
      try {
        if (!payment.txid) continue;

        const tx = await bitcoinRPC("gettransaction", [payment.txid]);
        
        if (tx.confirmations !== payment.confirmations) {
          await payment.update({ 
            confirmations: tx.confirmations 
          });
          
          console.log(`Payment ${payment.id}: ${tx.confirmations} confirmations`);
        }
      } catch (err) {
        console.error(`Error updating confirmations for ${payment.id}:`, 
          err.message);
      }
    }
  }

  async expireOldPayments() {
    const expired = await Payment.update(
      { status: "expired" },
      { 
        where: {
          status: "pending",
          expiresAt: { [Op.lt]: new Date() }
        }
      }
    );

    if (expired[0] > 0) {
      console.log(`⏱Expired ${expired[0]} payment(s)`);
    }
  }

  async notifyPaymentConfirmed(payment) {
    try {
      const webhookUrl = process.env.N8N_WEBHOOK_URL;

      await axios.post(webhookUrl, {
        id: payment.id,
        address: payment.address,
        amount: payment.amount,
        txid: payment.txid,
        confirmations: payment.confirmations,
        event: "payment_confirmed"
      }, { timeout: 5000 });

      console.log(`Notification sent for payment ${payment.id}`);
    } catch (err) {
      console.error("Failed to send confirmation webhook:", err.message);
    }
  }
}

const watcher = new PaymentWatcher();
watcher.start();

export default watcher;