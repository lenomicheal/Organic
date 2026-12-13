import { useCart, type CartLine } from "../../context/cart";
import { formatMoney } from "../../utils/format";

export function CartItem({ line }: { line: CartLine }) {
  const { setQuantity, removeItem } = useCart();

  return (
    <article className="cart-item">
      <div className="cart-item-image">
        {line.product.imageUrl ? (
          <img src={line.product.imageUrl} alt="" />
        ) : (
          <span>Fresh</span>
        )}
      </div>
      <div className="cart-item-info">
        <strong>{line.product.name}</strong>
        <span>{formatMoney(line.product.price)} each</span>
        <button
          className="text-button"
          type="button"
          onClick={() => removeItem(line.product.id)}
        >
          Remove
        </button>
      </div>
      <div className="quantity-control" aria-label={`Quantity for ${line.product.name}`}>
        <button
          type="button"
          aria-label="Decrease quantity"
          onClick={() => setQuantity(line.product.id, line.quantity - 1)}
        >
          -
        </button>
        <span>{line.quantity}</span>
        <button
          type="button"
          aria-label="Increase quantity"
          disabled={line.quantity >= line.product.stockQuantity}
          onClick={() => setQuantity(line.product.id, line.quantity + 1)}
        >
          +
        </button>
      </div>
      <strong className="cart-line-total">
        {formatMoney(Number(line.product.price) * line.quantity)}
      </strong>
    </article>
  );
}
