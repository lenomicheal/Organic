const STORAGE_KEY = "organic-store-order-history";

export function getCustomerOrderNumbers() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return [];

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) {
    throw new Error("Saved order history has an invalid format");
  }

  return Array.from(
    new Set(
      parsed.filter(
        (value): value is string =>
          typeof value === "string" && value.trim().length > 0
      )
    )
  );
}

export function saveCustomerOrderNumber(orderNumber: string) {
  try {
    const orders = getCustomerOrderNumbers();
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([orderNumber, ...orders.filter((item) => item !== orderNumber)])
    );
    return true;
  } catch (error) {
    console.warn("Could not save order history:", error);
    return false;
  }
}

export function forgetCustomerOrderNumber(orderNumber: string) {
  const orders = getCustomerOrderNumbers();
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(orders.filter((item) => item !== orderNumber))
  );
}
