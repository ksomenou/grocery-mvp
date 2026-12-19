const storeClock = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago",
  weekday: "long",
  hour: "numeric",
  hourCycle: "h23"
})

export const businessHours = [
  { label: "Monday-Saturday", hours: "10:00 AM – 9:00 PM" },
  { label: "Sunday", hours: "12:00 PM – 9:00 PM" }
]

function storeTime(date: Date) {
  const parts = storeClock.formatToParts(date)
  const isSunday = parts.find((part) => part.type === "weekday")?.value === "Sunday"
  const hour = Number(parts.find((part) => part.type === "hour")?.value)

  return { hour, isSunday }
}

export function todaysBusinessHours(date = new Date()) {
  return businessHours[storeTime(date).isSunday ? 1 : 0].hours
}

export function isStoreOpen(date = new Date()) {
  const { hour, isSunday } = storeTime(date)
  return hour >= (isSunday ? 12 : 10) && hour < 21
}
