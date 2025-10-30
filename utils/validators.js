export function validateAmount(amount) {
  const num = parseFloat(amount);
  return !isNaN(num) && num > 0 && num < 21000000; // Max BTC supply
}

export function validateAddress(address) {
  return typeof address === "string" && 
         address.length >= 26 && 
         address.length <= 90;
}