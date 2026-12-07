const carNumbers = [1, 2, 3, 4, 5, 6, 7, 8];

export function getAvailableCarNumbers(drivers, excludedDriverId) {
  const taken = new Set(
    drivers
      .filter((driver) => driver.id !== excludedDriverId)
      .map((driver) => driver.carNumber),
  );
  return carNumbers.filter((number) => !taken.has(number));
}
