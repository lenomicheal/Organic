import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import { sequelize } from "../config/database";

export type OrderStatus =
  | "placed"
  | "accepted"
  | "packed"
  | "out_for_delivery"
  | "delivered";

export const ORDER_STATUSES: OrderStatus[] = [
  "placed",
  "accepted",
  "packed",
  "out_for_delivery",
  "delivered",
];

export class Order extends Model<
  InferAttributes<Order>,
  InferCreationAttributes<Order>
> {
  declare id: CreationOptional<number>;
  declare orderNumber: string;
  declare customerName: string;
  declare customerPhone: string;
  declare customerAddress: string;
  declare paymentMode: "COD" | "ONLINE_DUMMY" | "UPI";
  declare status: CreationOptional<OrderStatus>;
  declare total: string;
  declare estimatedDeliveryAt: CreationOptional<Date | null>;
  declare idempotencyKey: CreationOptional<string | null>;
  declare idempotencyFingerprint: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Order.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    orderNumber: { type: DataTypes.STRING(40), allowNull: false, unique: true },
    customerName: { type: DataTypes.STRING(120), allowNull: false },
    customerPhone: { type: DataTypes.STRING(30), allowNull: false },
    customerAddress: { type: DataTypes.TEXT, allowNull: false },
    paymentMode: { type: DataTypes.STRING(20), allowNull: false },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "placed" },
    total: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    estimatedDeliveryAt: { type: DataTypes.DATE, allowNull: true },
    idempotencyKey: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: "orders_idempotency_key_unique",
    },
    idempotencyFingerprint: { type: DataTypes.STRING(64), allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: "orders",
    underscored: true,
    timestamps: true,
  }
);

export class OrderItem extends Model<
  InferAttributes<OrderItem>,
  InferCreationAttributes<OrderItem>
> {
  declare id: CreationOptional<number>;
  declare orderId: number;
  declare productId: CreationOptional<number | null>;
  declare productName: string;
  declare productImageUrl: CreationOptional<string | null>;
  declare unitPrice: string;
  declare quantity: number;
  declare lineTotal: string;
}

OrderItem.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    orderId: { type: DataTypes.INTEGER, allowNull: false },
    productId: { type: DataTypes.INTEGER, allowNull: true },
    productName: { type: DataTypes.STRING(120), allowNull: false },
    productImageUrl: { type: DataTypes.TEXT, allowNull: true },
    unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    lineTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  },
  {
    sequelize,
    tableName: "order_items",
    underscored: true,
    timestamps: false,
  }
);

export class OrderStatusHistory extends Model<
  InferAttributes<OrderStatusHistory>,
  InferCreationAttributes<OrderStatusHistory>
> {
  declare id: CreationOptional<number>;
  declare orderId: number;
  declare status: OrderStatus;
  declare changedBy: CreationOptional<number | null>;
}

OrderStatusHistory.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    orderId: { type: DataTypes.INTEGER, allowNull: false },
    status: { type: DataTypes.STRING(30), allowNull: false },
    changedBy: { type: DataTypes.INTEGER, allowNull: true },
  },
  {
    sequelize,
    tableName: "order_status_history",
    underscored: true,
    timestamps: false,
  }
);

Order.hasMany(OrderItem, { as: "items", foreignKey: "orderId" });
OrderItem.belongsTo(Order, { foreignKey: "orderId" });

Order.hasMany(OrderStatusHistory, {
  as: "statusHistory",
  foreignKey: "orderId",
});
OrderStatusHistory.belongsTo(Order, { foreignKey: "orderId" });