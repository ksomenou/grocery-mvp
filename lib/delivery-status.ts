type DeliveryStatus = {
  deliveryLabel: string
  pickupLabel: string
}

function storeHoursForDate(date: Date) {
  const isSunday = date.getDay() === 0
  return {
    closeHour: 21,
    openHour: isSunday ? 12 : 10
  }
}

export function deliveryStatusForDate(date = new Date()): DeliveryStatus {
  const { closeHour, openHour } = storeHoursForDate(date)
  const hour = date.getHours() + date.getMinutes() / 60
  const isOpen = hour >= openHour && hour < closeHour

  return {
    deliveryLabel: isOpen ? "Delivery today" : "Delivery tomorrow",
    pickupLabel: isOpen ? "Pickup available today" : "Pickup available tomorrow"
  }
}

export function deliveryAvailabilityMessage(zipCode: string) {
  const normalized = zipCode.trim()

  if (!normalized) {
    return "Check delivery availability"
  }

  if (/^\d{5}$/.test(normalized)) {
    return "Delivery availability unconfirmed"
  }

  return "Enter a valid 5-digit ZIP"
}
