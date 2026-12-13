const STORAGE_KEY = "organic-store-order-history";

export interface CustomerOrderRecord {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
}

export function getCustomerOrderRecords(): CustomerOrderRecord[] {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return [];

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) {
    throw new Error("Saved order history has an invalid format");
  }

  const records = parsed.flatMap((value): CustomerOrderRecord[] => {
    if (typeof value === "string" && value.trim()) {
      return [{
        orderNumber: value,
        customerName: "",
        customerPhone: "",
        customerAddress: "",
      }];
    }

    if (
      typeof value === "object" &&
      value !== null &&
      "orderNumber" in value &&
      typeof value.orderNumber === "string" &&
      value.orderNumber.trim()
    ) {
      return [{
        orderNumber: value.orderNumber,
        customerName:
          "customerName" in value && typeof value.customerName === "string"
            ? value.customerName
            : "",
        customerPhone:
          "customerPhone" in value && typeof value.customerPhone === "string"
            ? value.customerPhone
            : "",
        customerAddress:
          "customerAddress" in value && typeof value.customerAddress === "string"
            ? value.customerAddress
            : "",
      }];
    }

    return [];
  });

  return Array.from(
    new Map(records.map((record) => [record.orderNumber, record])).values()
  );
}

export function saveCustomerOrder(record: CustomerOrderRecord) {
  try {
    const orders = getCustomerOrderRecords();
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        record,
        ...orders.filter((item) => item.orderNumber !== record.orderNumber),
      ])
    );
    return true;
  } catch (error) {
    console.warn("Could not save order history:", error);
    return false;
  }
}

export function forgetCustomerOrderNumber(orderNumber: string) {
  const orders = getCustomerOrderRecords();
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(orders.filter((item) => item.orderNumber !== orderNumber))
  );
}
