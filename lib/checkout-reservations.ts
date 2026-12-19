import { logError } from "@/lib/log"
import { markOrderPaidAndReduceStockByPaymentIntent, markOrderPaymentFailedByPaymentIntent } from "@/lib/orders"
import { prisma } from "@/lib/prisma"
import { getStripe } from "@/lib/stripe"

const reservationLifetimeMs = 30 * 60 * 1000

export async function reconcileExpiredCheckoutReservations() {
  const orders = await prisma.order.findMany({
    where: {
      createdAt: { lte: new Date(Date.now() - reservationLifetimeMs) },
      paymentStatus: "PENDING",
      stockReduced: true,
      stripePaymentIntentId: { not: null }
    },
    orderBy: { createdAt: "asc" },
    take: 20,
    select: { id: true, stripePaymentIntentId: true }
  })

  const stripe = getStripe()
  const results = await Promise.allSettled(orders.map(async (order) => {
    if (!order.stripePaymentIntentId) return

    let intent = await stripe.paymentIntents.retrieve(order.stripePaymentIntentId)
    if (intent.status === "requires_payment_method" || intent.status === "requires_confirmation" || intent.status === "requires_action") {
      try {
        intent = await stripe.paymentIntents.cancel(intent.id, { cancellation_reason: "abandoned" }, {
          idempotencyKey: `expire-checkout-${order.id}`
        })
      } catch {
        // Confirmation can win the race against cancellation. Use Stripe's current state.
        intent = await stripe.paymentIntents.retrieve(intent.id)
        if (intent.status !== "succeeded" && intent.status !== "processing" && intent.status !== "canceled") {
          throw new Error("Checkout reservation could not be canceled.")
        }
      }
    }

    if (intent.status === "succeeded") {
      await markOrderPaidAndReduceStockByPaymentIntent(order.id, intent.id)
    } else if (intent.status === "canceled") {
      await markOrderPaymentFailedByPaymentIntent(intent.id, true)
    }
  }))

  let failures = 0
  for (const [index, result] of results.entries()) {
    if (result.status === "rejected") {
      failures++
      logError("Checkout reservation reconciliation failed.", result.reason, { orderId: orders[index].id })
    }
  }
  return failures
}
