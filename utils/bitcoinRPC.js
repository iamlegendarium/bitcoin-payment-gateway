import axios from "axios";
import fs from "fs";
import dotenv from "dotenv";
dotenv.config();

function readCookieAuth() {
  const cookie = fs.readFileSync(process.env.COOKIE_PATH, "utf8").trim();
  const [username, password] = cookie.split(":");
  return { username, password };
}

export async function bitcoinRPC(method, params = []) {
  try {
    const { username, password } = readCookieAuth();
    const wallet = process.env.RPC_WALLET_NAME
      ? `/wallet/${process.env.RPC_WALLET_NAME}`
      : "";
    const url = `http://${process.env.RPC_HOST}:${process.env.RPC_PORT}${wallet}`;

    const response = await axios.post(
      url,
      { jsonrpc: "1.0", id: "nodejs-client", method, params },
      { auth: { username, password } }
    );

    return response.data.result;
  } catch (err) {
    console.error(`RPC Error [${method}]:`, err.response?.data || err.message);
    throw err;
  }
}
