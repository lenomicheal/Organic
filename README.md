# Organic Grocery Store

Organic is a grocery ordering website with a React storefront, an Express API, a PostgreSQL database, and Socket.IO for live updates.

For detailed installation, environment variables, database setup, and Railway/Vercel deployment instructions, see [DEV.md](./DEV.md).

## What the website does

### Customer experience

1. Browse products and search by product name or description.
2. Add in-stock products to the cart, review them in the header cart drawer or full cart page, and adjust quantities.
3. Enter a name, 10-digit phone number, and delivery address at checkout.
4. Choose cash on delivery or the online demo option, then confirm the order.
5. View the confirmation and follow the order status from the tracking page.
6. Revisit saved orders from **My orders** in the same browser.

The cart and customer order list are stored in that browser, so they are not shared across devices. The actual order and status are stored in PostgreSQL.

### Admin and staff

- Sign in at `/admin/login`.
- Staff and admins can view orders and update an order through: `placed` → `accepted` → `packed` → `out_for_delivery` → `delivered`.
- Admins can also open **Manage products** to add, edit, or delete products and update stock.
- Product images can be entered as URLs or uploaded to Cloudinary when its frontend environment variables are configured.

Admin and staff credentials are stored as password hashes in the database. The login session uses a signed token and expires after eight hours.

## Important behavior

- Order tracking is available from the confirmation page and **My orders**.
- Socket.IO provides live product and order updates; pages also refresh order status as a fallback.
- Order submission uses an idempotency key to help prevent duplicate orders when a request is retried.
- The online payment option is a demo only. The app does not charge cards or connect to a real payment provider.
- Products must be added by an admin before customers can shop.
- The backend does not create database tables at startup. Apply the SQL migration before using the API.

## Main pages

| Page | Path | Purpose |
| --- | --- | --- |
| Storefront | `/` | Introduction and links to shopping |
| Products | `/products` | Search and browse available products |
| Product details | `/products/:id` | View a product and add it to the cart |
| Cart | `/cart` | Review products, quantities, and totals |
| Checkout | `/checkout` | Enter delivery information and place an order |
| My orders | `/my-orders` | View orders saved in this browser |
| Order tracking | `/orders/:orderNumber` | Follow the order status |
| Admin sign-in | `/admin/login` | Sign in as an admin or staff member |
| Admin orders | `/admin/orders` | View and update orders |
| Admin products | `/admin/products` | Admin-only product and stock management |

## How the application fits together

```text
Browser (React/Vite)
  ├── REST requests ──────> Express API ──────> PostgreSQL
  └── Socket.IO connection <───────────────────┘
```

- `frontend/` contains the React application and customer/admin pages.
- `backend/` contains the Express API, authentication, and Socket.IO server.
- `backend/migrations/001-create-tables.sql` creates the database schema.
- The frontend reads the backend origin from `VITE_API_BASE_URL`.
- The backend reads its database URL and JWT secret from environment variables.

See [DEV.md](./DEV.md) for local setup, required environment variables, schema initialization, admin seeding, and step-by-step online hosting instructions.