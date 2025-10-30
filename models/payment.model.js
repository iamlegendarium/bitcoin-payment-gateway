import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const Payment = sequelize.define(
  "Payment",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    address: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      index: true,
    },
    amount: {
      type: DataTypes.DECIMAL(16, 8),
      allowNull: false,
      validate: {
        min: 0.00000001, // 1 satoshi minimum
      },
    },
    status: {
      type: DataTypes.ENUM("pending", "confirmed", "expired", "failed"),
      defaultValue: "pending",
      index: true,
    },
    txid: {
      type: DataTypes.STRING(64),
      allowNull: true,
      index: true,
    },
    confirmations: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    metadata: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const raw = this.getDataValue("metadata");
        return raw ? JSON.parse(raw) : {};
      },
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    confirmedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    timestamps: true,
    indexes: [
      { fields: ["status", "createdAt"] },
      { fields: ["address"] },
      { fields: ["expiresAt"] },
    ],
  }
);

export default Payment;
