import crypto from "node:crypto";
import type { PoolClient } from "pg";
import type {
  CartLineType,
  CartValidationIssue,
  CheckoutRequest,
  CheckoutResponse,
  CheckoutShippingAddress,
  DemoOrder,
  DemoOrderItem,
  DemoSubscription,
  SubscriptionAction,
  SubscriptionStatus,
} from "@/lib/contracts";
import { getPaymentGateway } from "./payment-gateway";
import { query, withTransaction } from "./pool";
import { isUuid, validateCartLines } from "./validation";

export class CheckoutValidationError extends Error {
  readonly issues: CartValidationIssue[];
  readonly statusCode: number;

  constructor(message: string, issues: CartValidationIssue[], statusCode = 422) {
    super(message);
    this.name = "CheckoutValidationError";
    this.issues = issues;
    this.statusCode = statusCode;
  }
}

export class SubscriptionActionError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "SubscriptionActionError";
    this.statusCode = statusCode;
  }
}

interface OrderRow {
  id: string;
  order_number: string;
  idempotency_key: string;
  status: "confirmed";
  is_demo: boolean;
  payment_provider: string;
  customer_email: string;
  customer_name: string;
  shipping_address_json: CheckoutShippingAddress;
  one_time_subtotal_cents: number;
  subscription_due_today_cents: number;
  due_today_cents: number;
  recurring_quarterly_cents: number;
  created_at: Date;
}

interface OrderItemRow {
  id: string;
  order_id: string;
  line_type: CartLineType;
  title: string;
  subtitle: string;
  quantity: number;
  unit_price_cents: number;
  line_total_cents: number;
  is_recurring: boolean;
  variant_id: string | null;
  subscription_id: string | null;
}

interface SubscriptionRow {
  id: string;
  subscription_number: string;
  order_id: string | null;
  plan_id: string;
  plan_name: string;
  customer_email: string;
  customer_name: string;
  insert_variant_id: string;
  insert_size_label: string | null;
  covers_per_shipment: number;
  price_cents_per_quarter: number;
  status: SubscriptionStatus;
  next_shipment_window: string;
  next_billing_date: Date;
  skipped_shipment_count: number;
  last_action_note: string | null;
  external_subscription_id: string | null;
  created_at: Date;
  updated_at: Date;
}

function mapSubscriptionRow(row: SubscriptionRow): DemoSubscription {
  return {
    id: row.id,
    subscriptionNumber: row.subscription_number,
    planId: row.plan_id,
    planName: row.plan_name,
    customerEmail: row.customer_email,
    customerName: row.customer_name,
    insertVariantId: row.insert_variant_id,
    insertSizeLabel: row.insert_size_label || "",
    coversPerShipment: row.covers_per_shipment,
    priceCentsPerQuarter: row.price_cents_per_quarter,
    status: row.status,
    nextShipmentWindow: row.next_shipment_window,
    nextBillingDate: row.next_billing_date.toISOString(),
    skippedShipmentCount: row.skipped_shipment_count,
    lastActionNote: row.last_action_note,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

function mapOrderItemRow(row: OrderItemRow): DemoOrderItem {
  return {
    id: row.id,
    lineType: row.line_type,
    title: row.title,
    subtitle: row.subtitle,
    quantity: row.quantity,
    unitPriceCents: row.unit_price_cents,
    lineTotalCents: row.line_total_cents,
    isRecurring: row.is_recurring,
    variantId: row.variant_id,
    subscriptionId: row.subscription_id,
  };
}

async function hydrateOrders(
  orderRows: OrderRow[],
  client?: PoolClient
): Promise<DemoOrder[]> {
  if (orderRows.length === 0) return [];
  const orderIds = orderRows.map((o) => o.id);

  const [itemsRes, subsRes] = await Promise.all([
    query<OrderItemRow>(
      `
      SELECT
        id, order_id, line_type, title, subtitle, quantity,
        unit_price_cents, line_total_cents, is_recurring, variant_id, subscription_id
      FROM order_items
      WHERE order_id = ANY($1::uuid[])
      ORDER BY id ASC
      `,
      [orderIds],
      client
    ),
    query<SubscriptionRow>(
      `
      SELECT
        s.id,
        s.subscription_number,
        s.order_id,
        s.plan_id,
        sp.name AS plan_name,
        s.customer_email,
        s.customer_name,
        s.insert_variant_id,
        pv.size_label AS insert_size_label,
        s.covers_per_shipment,
        s.price_cents_per_quarter,
        s.status,
        s.next_shipment_window,
        s.next_billing_date,
        s.skipped_shipment_count,
        s.last_action_note,
        s.external_subscription_id,
        s.created_at,
        s.updated_at
      FROM subscriptions s
      INNER JOIN subscription_plans sp ON sp.id = s.plan_id
      INNER JOIN product_variants pv ON pv.id = s.insert_variant_id
      WHERE s.order_id = ANY($1::uuid[])
      ORDER BY s.created_at ASC
      `,
      [orderIds],
      client
    ),
  ]);

  const itemsByOrder = new Map<string, DemoOrderItem[]>();
  for (const row of itemsRes.rows) {
    const list = itemsByOrder.get(row.order_id) ?? [];
    list.push(mapOrderItemRow(row));
    itemsByOrder.set(row.order_id, list);
  }

  const subsByOrder = new Map<string, DemoSubscription[]>();
  for (const row of subsRes.rows) {
    if (!row.order_id) continue;
    const list = subsByOrder.get(row.order_id) ?? [];
    list.push(mapSubscriptionRow(row));
    subsByOrder.set(row.order_id, list);
  }

  return orderRows.map((o) => ({
    id: o.id,
    orderNumber: o.order_number,
    idempotencyKey: o.idempotency_key,
    status: o.status,
    isDemo: true,
    paymentProvider: o.payment_provider,
    customerEmail: o.customer_email,
    customerName: o.customer_name,
    shippingAddress: o.shipping_address_json,
    oneTimeSubtotalCents: o.one_time_subtotal_cents,
    subscriptionDueTodayCents: o.subscription_due_today_cents,
    dueTodayCents: o.due_today_cents,
    recurringQuarterlyCents: o.recurring_quarterly_cents,
    items: itemsByOrder.get(o.id) ?? [],
    subscriptions: subsByOrder.get(o.id) ?? [],
    createdAt: o.created_at.toISOString(),
  }));
}

async function getOrderByIdempotencyKey(
  idempotencyKey: string,
  client?: PoolClient
): Promise<DemoOrder | null> {
  const res = await query<OrderRow>(
    `SELECT * FROM orders WHERE idempotency_key = $1 LIMIT 1`,
    [idempotencyKey],
    client
  );
  if (res.rows.length === 0) return null;
  const hydrated = await hydrateOrders(res.rows, client);
  return hydrated[0] ?? null;
}

export async function getOrderByNumber(orderNumber: string): Promise<DemoOrder | null> {
  const res = await query<OrderRow>(
    `SELECT * FROM orders WHERE order_number = $1 LIMIT 1`,
    [orderNumber.trim()]
  );
  if (res.rows.length === 0) return null;
  const hydrated = await hydrateOrders(res.rows);
  return hydrated[0] ?? null;
}

export async function listOrders(): Promise<DemoOrder[]> {
  const res = await query<OrderRow>(
    `SELECT * FROM orders ORDER BY created_at DESC LIMIT 100`
  );
  return hydrateOrders(res.rows);
}

export async function listSubscriptions(filters?: {
  email?: string;
  number?: string;
}): Promise<DemoSubscription[]> {
  const params: unknown[] = [];
  const clauses: string[] = [];

  if (filters?.email && filters.email.trim()) {
    params.push(filters.email.trim().toLowerCase());
    clauses.push(`LOWER(s.customer_email) = $${params.length}`);
  }
  if (filters?.number && filters.number.trim()) {
    params.push(filters.number.trim().toUpperCase());
    clauses.push(`UPPER(s.subscription_number) = $${params.length}`);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const res = await query<SubscriptionRow>(
    `
    SELECT
      s.id,
      s.subscription_number,
      s.order_id,
      s.plan_id,
      sp.name AS plan_name,
      s.customer_email,
      s.customer_name,
      s.insert_variant_id,
      pv.size_label AS insert_size_label,
      s.covers_per_shipment,
      s.price_cents_per_quarter,
      s.status,
      s.next_shipment_window,
      s.next_billing_date,
      s.skipped_shipment_count,
      s.last_action_note,
      s.external_subscription_id,
      s.created_at,
      s.updated_at
    FROM subscriptions s
    INNER JOIN subscription_plans sp ON sp.id = s.plan_id
    INNER JOIN product_variants pv ON pv.id = s.insert_variant_id
    ${whereSql}
    ORDER BY s.created_at DESC
    LIMIT 100
    `,
    params
  );

  return res.rows.map(mapSubscriptionRow);
}

function generateOrderNumber(): string {
  const year = new Date().getUTCFullYear();
  const token = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `CP-${year}-${token}`;
}

function generateSubscriptionNumber(): string {
  const year = new Date().getUTCFullYear();
  const token = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `SUB-${year}-${token}`;
}

function computeNextSeasonalWindow(date: Date): string {
  const month = date.getUTCMonth(); // 0..11
  const year = date.getUTCFullYear();
  if (month >= 2 && month <= 4) return `Spring ${year} (Ships mid-March)`;
  if (month >= 5 && month <= 7) return `Summer ${year} (Ships mid-June)`;
  if (month >= 8 && month <= 10) return `Fall ${year} (Ships mid-September)`;
  const winterYear = month === 11 ? year : year;
  return `Winter ${winterYear} (Ships early December)`;
}

export async function processCheckout(req: CheckoutRequest): Promise<CheckoutResponse> {
  if (!req.lines || req.lines.length === 0) {
    throw new CheckoutValidationError(
      "Your cart is empty.",
      [
        {
          lineId: "cart",
          code: "INVALID_QUANTITY",
          message: "Add at least one insert, cover, or subscription before checking out.",
        },
      ],
      400
    );
  }

  const idempotencyKey = req.idempotencyKey.trim();
  const paymentGateway = getPaymentGateway();

  try {
    return await withTransaction<CheckoutResponse>(async (client) => {
      // 1. Check idempotency key first
      const existing = await getOrderByIdempotencyKey(idempotencyKey, client);
      if (existing) {
        return { order: existing, deduplicated: true };
      }

      // 2. Lock all referenced product_variants rows in deterministic UUID order
      const variantIdsToLock = Array.from(
        new Set(
          req.lines
            .filter(
              (l): l is Extract<typeof l, { type: "insert" | "cover" }> =>
                (l.type === "insert" || l.type === "cover") && isUuid(l.variantId)
            )
            .map((l) => l.variantId)
        )
      ).sort();

      if (variantIdsToLock.length > 0) {
        await query(
          `SELECT id FROM product_variants WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE`,
          [variantIdsToLock],
          client
        );
      }

      // 3. Authoritative server-side validation of prices, stock, and explicit fit rules
      const validation = await validateCartLines(req.lines, client);
      if (!validation.valid) {
        throw new CheckoutValidationError(
          "One or more cart items could not be validated.",
          validation.issues,
          422
        );
      }

      // 4. Charge via PaymentGateway interface
      const chargeResult = await paymentGateway.chargeOneTime({
        idempotencyKey,
        amountCents: validation.summary.dueTodayCents,
        currency: "USD",
        customerEmail: req.customer.email.trim().toLowerCase(),
        customerName: req.customer.fullName.trim(),
        description: `Case & Pillow Order (${validation.summary.itemCount} items)`,
      });

      if (chargeResult.status !== "succeeded") {
        throw new Error(chargeResult.errorMessage || "Payment authorization failed.");
      }

      // 5. Insert Order
      const shippingAddress: CheckoutShippingAddress = {
        addressLine1: req.customer.addressLine1.trim(),
        addressLine2: req.customer.addressLine2?.trim() || undefined,
        city: req.customer.city.trim(),
        state: req.customer.state.trim(),
        postalCode: req.customer.postalCode.trim(),
      };

      const orderNumber = generateOrderNumber();
      const orderInsertRes = await query<OrderRow>(
        `
        INSERT INTO orders (
          order_number,
          idempotency_key,
          status,
          is_demo,
          payment_provider,
          payment_reference,
          customer_email,
          customer_name,
          shipping_address_json,
          one_time_subtotal_cents,
          subscription_due_today_cents,
          due_today_cents,
          recurring_quarterly_cents
        )
        VALUES ($1, $2, 'confirmed', $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12)
        RETURNING *
        `,
        [
          orderNumber,
          idempotencyKey,
          paymentGateway.isDemo,
          chargeResult.provider,
          chargeResult.transactionId,
          req.customer.email.trim().toLowerCase(),
          req.customer.fullName.trim(),
          JSON.stringify(shippingAddress),
          validation.summary.oneTimeSubtotalCents,
          validation.summary.subscriptionDueTodayCents,
          validation.summary.dueTodayCents,
          validation.summary.recurringQuarterlyCents,
        ],
        client
      );
      const createdOrder = orderInsertRes.rows[0];

      // 6. Decrement stock & insert order_items / subscriptions
      for (const line of validation.lines) {
        if (line.type === "insert" || line.type === "cover") {
          const decRes = await query<{ id: string }>(
            `
            UPDATE product_variants
            SET stock_quantity = stock_quantity - $2, updated_at = NOW()
            WHERE id = $1::uuid AND stock_quantity >= $2
            RETURNING id
            `,
            [line.variantId, line.quantity],
            client
          );

          if (decRes.rows.length === 0) {
            throw new CheckoutValidationError(
              "Stock changed while checking out.",
              [
                {
                  lineId: line.id,
                  code: "INSUFFICIENT_STOCK",
                  message: `${line.title} no longer has ${line.quantity} units in stock.`,
                },
              ],
              422
            );
          }

          await query(
            `
            INSERT INTO order_items (
              order_id, line_type, title, subtitle, quantity,
              unit_price_cents, line_total_cents, is_recurring, variant_id, subscription_id
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, FALSE, $8, NULL)
            `,
            [
              createdOrder.id,
              line.type,
              line.title,
              line.subtitle,
              line.quantity,
              line.unitPriceCents,
              line.lineTotalCents,
              line.variantId,
            ],
            client
          );
        } else if (line.type === "subscription") {
          const planRes = await query<{
            first_shipment_window: string;
            next_billing_date: Date;
            billing_interval_months: number;
          }>(
            `
            SELECT first_shipment_window, next_billing_date, billing_interval_months
            FROM subscription_plans
            WHERE id = $1::uuid
            LIMIT 1
            `,
            [line.planId],
            client
          );
          const planInfo = planRes.rows[0];

          for (let unitIdx = 0; unitIdx < line.quantity; unitIdx += 1) {
            const subCharge = await paymentGateway.createSubscription({
              idempotencyKey: `${idempotencyKey}:${line.id}:${unitIdx}`,
              customerEmail: req.customer.email.trim().toLowerCase(),
              customerName: req.customer.fullName.trim(),
              planId: line.planId,
              amountCentsPerInterval: line.unitPriceCents,
              billingIntervalMonths: planInfo?.billing_interval_months ?? 3,
              currency: "USD",
              metadata: {
                orderNumber,
                insertVariantId: line.insertVariantId,
                coversPerShipment: String(line.coversPerShipment),
              },
            });

            if (subCharge.status !== "active") {
              throw new Error(
                subCharge.errorMessage || "Recurring subscription setup failed."
              );
            }

            const subNumber = generateSubscriptionNumber();
            const nextBillingIso =
              planInfo?.next_billing_date?.toISOString() ?? subCharge.nextBillingDateIso;
            const nextWindow =
              planInfo?.first_shipment_window ??
              computeNextSeasonalWindow(new Date(nextBillingIso));

            const subInsertRes = await query<{ id: string }>(
              `
              INSERT INTO subscriptions (
                subscription_number,
                order_id,
                plan_id,
                insert_variant_id,
                customer_email,
                customer_name,
                covers_per_shipment,
                price_cents_per_quarter,
                status,
                next_shipment_window,
                next_billing_date,
                skipped_shipment_count,
                last_action_note,
                payment_provider,
                external_subscription_id
              )
              VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, 'active', $9, $10, 0,
                'Subscription activated via demo checkout', $11, $12
              )
              RETURNING id
              `,
              [
                subNumber,
                createdOrder.id,
                line.planId,
                line.insertVariantId,
                req.customer.email.trim().toLowerCase(),
                req.customer.fullName.trim(),
                line.coversPerShipment,
                line.unitPriceCents,
                nextWindow,
                nextBillingIso,
                subCharge.provider,
                subCharge.externalSubscriptionId,
              ],
              client
            );

            const createdSubId = subInsertRes.rows[0].id;

            await query(
              `
              INSERT INTO order_items (
                order_id, line_type, title, subtitle, quantity,
                unit_price_cents, line_total_cents, is_recurring, variant_id, subscription_id
              )
              VALUES ($1, 'subscription', $2, $3, 1, $4, $4, TRUE, $5, $6)
              `,
              [
                createdOrder.id,
                line.title,
                line.subtitle,
                line.unitPriceCents,
                line.insertVariantId,
                createdSubId,
              ],
              client
            );
          }
        }
      }

      const [hydratedOrder] = await hydrateOrders([createdOrder], client);
      return { order: hydratedOrder, deduplicated: false };
    });
  } catch (err: unknown) {
    // Handle concurrent duplicate idempotency_key race gracefully
    const pgErr = err as { code?: string; constraint?: string };
    if (
      pgErr?.code === "23505" &&
      (pgErr.constraint?.includes("idempotency_key") ||
        String(err).includes("idempotency_key"))
    ) {
      const existing = await getOrderByIdempotencyKey(idempotencyKey);
      if (existing) {
        return { order: existing, deduplicated: true };
      }
    }
    throw err;
  }
}

export async function applySubscriptionAction(
  subscriptionId: string,
  action: SubscriptionAction,
  note?: string
): Promise<DemoSubscription | null> {
  if (!isUuid(subscriptionId)) {
    return null;
  }

  const existingRes = await query<SubscriptionRow>(
    `
    SELECT
      s.id,
      s.subscription_number,
      s.order_id,
      s.plan_id,
      sp.name AS plan_name,
      s.customer_email,
      s.customer_name,
      s.insert_variant_id,
      pv.size_label AS insert_size_label,
      s.covers_per_shipment,
      s.price_cents_per_quarter,
      s.status,
      s.next_shipment_window,
      s.next_billing_date,
      s.skipped_shipment_count,
      s.last_action_note,
      s.external_subscription_id,
      s.created_at,
      s.updated_at
    FROM subscriptions s
    INNER JOIN subscription_plans sp ON sp.id = s.plan_id
    INNER JOIN product_variants pv ON pv.id = s.insert_variant_id
    WHERE s.id = $1::uuid
    LIMIT 1
    `,
    [subscriptionId]
  );

  const sub = existingRes.rows[0];
  if (!sub) return null;

  let nextStatus: SubscriptionStatus = sub.status;
  let nextSkippedCount = sub.skipped_shipment_count;
  const nextBillingDate = new Date(sub.next_billing_date);
  let nextShipmentWindow = sub.next_shipment_window;
  let actionNote = note?.trim() || "";

  switch (action) {
    case "skip": {
      if (sub.status !== "active") {
        throw new SubscriptionActionError(
          `Cannot skip shipment while subscription is ${sub.status}.`,
          400
        );
      }
      nextSkippedCount += 1;
      nextBillingDate.setUTCMonth(nextBillingDate.getUTCMonth() + 3);
      nextShipmentWindow = computeNextSeasonalWindow(nextBillingDate);
      if (!actionNote) {
        actionNote = `Skipped upcoming seasonal shipment (total skipped: ${nextSkippedCount})`;
      }
      break;
    }
    case "pause": {
      if (sub.status === "canceled") {
        throw new SubscriptionActionError(
          "Cannot pause a canceled subscription.",
          400
        );
      }
      nextStatus = "paused";
      if (!actionNote) {
        actionNote = "Subscription paused by member";
      }
      break;
    }
    case "resume": {
      if (sub.status === "canceled") {
        throw new SubscriptionActionError(
          "Canceled subscriptions cannot be resumed; start a new subscription instead.",
          400
        );
      }
      nextStatus = "active";
      if (!actionNote) {
        actionNote = "Subscription resumed";
      }
      break;
    }
    case "cancel": {
      if (sub.status !== "canceled") {
        const gateway = getPaymentGateway();
        await gateway.cancelSubscription(sub.external_subscription_id || sub.id);
      }
      nextStatus = "canceled";
      if (!actionNote) {
        actionNote = "Subscription canceled";
      }
      break;
    }
  }

  const updateRes = await query<SubscriptionRow>(
    `
    UPDATE subscriptions
    SET
      status = $2,
      skipped_shipment_count = $3,
      next_billing_date = $4,
      next_shipment_window = $5,
      last_action_note = $6,
      updated_at = NOW()
    WHERE id = $1::uuid
    RETURNING
      id,
      subscription_number,
      order_id,
      plan_id,
      $7::text AS plan_name,
      customer_email,
      customer_name,
      insert_variant_id,
      $8::text AS insert_size_label,
      covers_per_shipment,
      price_cents_per_quarter,
      status,
      next_shipment_window,
      next_billing_date,
      skipped_shipment_count,
      last_action_note,
      external_subscription_id,
      created_at,
      updated_at
    `,
    [
      subscriptionId,
      nextStatus,
      nextSkippedCount,
      nextBillingDate.toISOString(),
      nextShipmentWindow,
      actionNote,
      sub.plan_name,
      sub.insert_size_label,
    ]
  );

  return mapSubscriptionRow(updateRes.rows[0]);
}
