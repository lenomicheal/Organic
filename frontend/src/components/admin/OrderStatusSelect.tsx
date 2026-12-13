import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "../../types/order";

interface OrderStatusSelectProps {
  id?: string;
  value: OrderStatus;
  disabled?: boolean;
  onChange: (status: OrderStatus) => void;
}

export function OrderStatusSelect({
  id,
  value,
  disabled = false,
  onChange,
}: OrderStatusSelectProps) {
  return (
    <select
      id={id}
      className="form-control"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as OrderStatus)}
    >
      {ORDER_STATUSES.map((status) => (
        <option key={status} value={status}>
          {ORDER_STATUS_LABELS[status]}
        </option>
      ))}
    </select>
  );
}
