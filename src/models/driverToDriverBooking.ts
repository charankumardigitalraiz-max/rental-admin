/**
 * Consolidated into DriverBooking model.
 * Re-exporting DriverBooking as DriverToDriverBooking for backwards-compatibility.
 */
import DriverBooking, { DriverBookingInterface } from "./driverBooking";

export type DriverToDriverBookingInterface = DriverBookingInterface;
export const DriverToDriverBooking = DriverBooking;
export default DriverBooking;
