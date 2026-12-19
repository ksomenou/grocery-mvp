import { isStoreOpen } from "@/lib/business-hours"

type DeliveryStatus = {
  deliveryLabel: string
  pickupLabel: string
}

export function deliveryStatusForDate(date = new Date()): DeliveryStatus {
  const isOpen = isStoreOpen(date)

  return {
    deliveryLabel: isOpen ? "Delivery today" : "Delivery tomorrow",
    pickupLabel: isOpen ? "Pickup available today" : "Pickup available tomorrow"
  }
}

export function deliveryAvailabilityMessage(zipCode: string) {
  const normalized = zipCode.trim()
  const { deliveryLabel } = deliveryStatusForDate()

  if (!normalized) {
    return "Enter ZIP for local delivery"
  }

  if (/^\d{5}$/.test(normalized)) {
    return deliveryLabel === "Delivery today" ? "Delivery available today" : "Delivery available tomorrow"
  }

  return "Enter a valid 5-digit ZIP"
}
