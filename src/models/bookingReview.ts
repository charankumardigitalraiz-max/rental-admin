import mongoose, { Schema, Document } from "mongoose";

export interface BookingReviewInterface extends Document {
    bookingId: mongoose.Types.ObjectId;
    bookingCode?: string;
    reviewerRole: "driver" | "user";
    driverId?: mongoose.Types.ObjectId | null;
    userId?: mongoose.Types.ObjectId | null;
    rating: number;
    comment: string;
    tags: string[];
    createdAt: Date;
    updatedAt: Date;
}

const bookingReviewSchema: Schema = new Schema(
    {
        bookingId: {
            type: Schema.Types.ObjectId,
            ref: "DriverBooking",
            required: true,
            index: true,
        },
        bookingCode: {
            type: String,
            trim: true,
            default: "",
        },
        reviewerRole: {
            type: String,
            enum: ["driver", "user"],
            default: "driver",
            required: true,
        },
        driverId: {
            type: Schema.Types.ObjectId,
            ref: "Driver",
            default: null,
            index: true,
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: "Customer",
            default: null,
        },
        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
        },
        comment: {
            type: String,
            trim: true,
            default: "",
            maxlength: 1000,
        },
        tags: {
            type: [String],
            default: [],
        },
    },
    {
        timestamps: true,
    }
);

bookingReviewSchema.index({ bookingId: 1, reviewerRole: 1 }, { unique: true });

if (mongoose.models && mongoose.models.BookingReview) {
    delete (mongoose.models as any).BookingReview;
}

const BookingReview = mongoose.model<BookingReviewInterface>("BookingReview", bookingReviewSchema);
export default BookingReview;
