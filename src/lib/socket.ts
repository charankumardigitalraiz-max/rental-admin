import { Server as SocketIOServer } from "socket.io";

declare global {
  var io: SocketIOServer | undefined;
}

/**
 * Emit event to all drivers listening for available rides
 */
export function emitNewAvailableRide(rideData: any) {
  if (global.io) {
    console.log(`📡 [Socket.io Emitted] Event: 'ride:new_available' to room 'available_rides' | BookingId: ${rideData?.bookingId || rideData?._id}`);
    if (rideData?.sourceDriverId) {
      global.io.to("available_rides").except(`driver:${rideData.sourceDriverId}`).emit("ride:new_available", rideData);
    } else {
      global.io.to("available_rides").emit("ride:new_available", rideData);
    }
    global.io.emit("admin:new_booking", rideData);
  } else {
    console.warn(`⚠️ [Socket.io] global.io is not initialized when emitting ride:new_available`);
  }
}

/**
 * Emit event to remove a ride that was accepted or cancelled
 */
export function emitRideTaken(bookingId: string, bookingMongoId?: string, extraData?: any) {
  if (global.io) {
    const payload = {
      bookingId,
      bookingMongoId,
      id: bookingMongoId,
      status: "driver_assigned",
      ...extraData,
    };
    console.log(`📡 [Socket.io Emitted] Event: 'ride:taken' to room 'available_rides' | BookingId: ${bookingId}`);
    global.io.to("available_rides").emit("ride:taken", payload);
    global.io.to("available_rides").emit("ride:new_available", payload);
    global.io.to("available_rides").emit("ride_taken", payload);
    global.io.to("available_rides").emit("ride:accepted", payload);
    global.io.emit("ride:taken", payload);
  } else {
    console.warn(`⚠️ [Socket.io] global.io is not initialized when emitting ride:taken`);
  }
}

/**
 * Emit update for a specific booking (e.g. driver assigned, arriving, trip started)
 */
export function emitBookingUpdate(bookingId: string, eventName: string, data: any) {
  if (global.io) {
    console.log(`📡 [Socket.io Emitted] Event: '${eventName}' to room 'booking:${bookingId}'`);
    global.io.to(`booking:${bookingId}`).emit(eventName, data);
  } else {
    console.warn(`⚠️ [Socket.io] global.io is not initialized when emitting ${eventName}`);
  }
}

/**
 * Emit booking status update event (e.g. driver_arrived, trip_started, trip_completed)
 * to booking rooms and connected clients
 */
export function emitTripStatusUpdate(
  bookingId: string,
  bookingMongoId: string | undefined,
  bookingStatus: "driver_arrived" | "trip_started" | "trip_completed" | string,
  extraData?: any
) {
  if (global.io) {
    const eventName = `booking:${bookingStatus}`;
    const payload = {
      bookingId,
      bookingMongoId,
      id: bookingMongoId,
      bookingStatus,
      status: bookingStatus,
      ...extraData,
    };
    console.log(`📡 [Socket.io Emitted] Event: '${eventName}' | BookingId: ${bookingId}`);
    if (bookingId) {
      global.io.to(`booking:${bookingId}`).emit(eventName, payload);
      global.io.to(`booking:${bookingId}`).emit("booking:status_updated", payload);
    }
    if (bookingMongoId && bookingMongoId !== bookingId) {
      global.io.to(`booking:${bookingMongoId}`).emit(eventName, payload);
      global.io.to(`booking:${bookingMongoId}`).emit("booking:status_updated", payload);
    }
    global.io.emit(eventName, payload);
    global.io.emit("booking:status_updated", payload);
    global.io.emit("admin:booking_updated", payload);
  } else {
    console.warn(`⚠️ [Socket.io] global.io is not initialized when emitting booking:${bookingStatus}`);
  }
}

/**
 * Emit trip completion event to booking rooms and connected clients
 */
export function emitTripCompleted(
  bookingId: string,
  bookingMongoId?: string,
  extraData?: any
) {
  emitTripStatusUpdate(bookingId, bookingMongoId, "trip_completed", extraData);
}

/**
 * Emit event when a new job is posted for drivers
 */
export function emitNewAvailableJob(jobData: any) {
  if (global.io) {
    console.log(`📡 [Socket.io Emitted] Event: 'job:new_available' | JobId: ${jobData?.jobId || jobData?._id}`);
    global.io.emit("job:new_available", jobData);
    global.io.to("available_jobs").emit("job:new_available", jobData);
  } else {
    console.warn(`⚠️ [Socket.io] global.io is not initialized when emitting job:new_available`);
  }
}

export function emitNewApiLog(logEntry: any) {
  if (global.io) {
    global.io.emit("new_api_log", logEntry);
  }
}

/**
 * Emit event when a job is accepted by a driver (so it immediately disappears for all other drivers)
 */
export function emitJobTaken(jobId: string, jobMongoId?: string, extraData?: any) {
  if (global.io) {
    const payload = {
      jobId,
      jobMongoId,
      id: jobMongoId,
      status: "assigned",
      ...extraData,
    };
    console.log(`📡 [Socket.io Emitted] Event: 'job:taken' | JobId: ${jobId}`);
    global.io.emit("job:taken", payload);
    global.io.to("available_jobs").emit("job:taken", payload);
    global.io.emit("job:accepted", payload);
  } else {
    console.warn(`⚠️ [Socket.io] global.io is not initialized when emitting job:taken`);
  }
}

/**
 * Emit event when a driver rejects a job (removes it locally for that driver while keeping it available for others)
 */
export function emitJobRejectedByDriver(jobId: string, driverId: string) {
  if (global.io) {
    console.log(`📡 [Socket.io Emitted] Event: 'job:rejected' for driver ${driverId} | JobId: ${jobId}`);
    global.io.to(`driver:${driverId}`).emit("job:rejected", { jobId, driverId });
  } else {
    console.warn(`⚠️ [Socket.io] global.io is not initialized when emitting job:rejected`);
  }
}

/**
 * Emit event when one or more admin login devices are kicked out or revoked
 * so the affected browser(s) immediately log out in real-time without needing a refresh.
 */
export function emitAdminDeviceRevoked(
  adminId: string,
  deviceIds: string[],
  reason = "You have been logged out from this device."
) {
  if (global.io && deviceIds.length > 0) {
    const payload = { adminId: String(adminId), deviceIds, reason };
    console.log(`📡 [Socket.io Emitted] Event: 'admin:device_revoked' for admin ${adminId} | Devices: ${deviceIds.join(", ")}`);
    global.io.emit("admin:device_revoked", payload);
  }
}
