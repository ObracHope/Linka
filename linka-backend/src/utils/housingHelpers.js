const monthsBetween = (checkIn, checkOut) => {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  return Math.max(1, Math.ceil((end - start) / (30 * 86400000)));
};

const eachDateInRange = (startDate, endDate) => {
  const dates = [];
  const cur = new Date(startDate);
  const end = new Date(endDate);
  while (cur < end) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
};

const generateBookingNumber = () => {
  const year = new Date().getFullYear();
  const seq = String(Date.now()).slice(-4);
  return `HB-${year}-${seq}`;
};

const roomIsAvailable = (room) => room.current_occupancy < room.capacity;

module.exports = { monthsBetween, eachDateInRange, generateBookingNumber, roomIsAvailable };
