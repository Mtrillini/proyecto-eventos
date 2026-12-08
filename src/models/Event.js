import mongoose from 'mongoose';

export const EVENT_STATUS = Object.freeze({
  PUBLISHED: 'published',
  CANCELLED: 'cancelled',
});

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    date: { type: Date, required: true },
    location: { type: String, trim: true },
    capacity: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: Object.values(EVENT_STATUS),
      default: EVENT_STATUS.PUBLISHED,
    },
    // Dueño del evento: se toma de req.user, nunca del body.
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Event', eventSchema);
