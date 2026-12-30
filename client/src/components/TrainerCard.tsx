export type Trainer = {
  id: number;
  name: string;
  specialty: string;
  bio: string;
  slots: { id: number; time: string; booked: boolean }[];
};

type Props = {
  trainer: Trainer;
  bookings: { id: number; slotId: number | null }[];
  onBook: (slotId: number) => void;
  onCancel: (bookingId: number) => void;
};

export default function TrainerCard({
  trainer,
  bookings,
  onBook,
  onCancel,
}: Props) {
  return (
    <section>
      <div className="avatar">{trainer.name.charAt(0)}</div>
      <h2>{trainer.name}</h2>
      <p>
        <strong>{trainer.specialty}</strong>
      </p>
      <p>{trainer.bio}</p>
      <div className="slots">
        {trainer.slots.map((slot) => {
          const mine = bookings.find((b) => b.slotId === slot.id);

          if (mine) {
            return (
              <button
                key={slot.id}
                className="undo"
                onClick={() => onCancel(mine.id)}
              >
                {slot.time} ✓ Undo
              </button>
            );
          }
          return (
            <button
              key={slot.id}
              disabled={slot.booked}
              onClick={() => onBook(slot.id)}
            >
              {slot.booked ? `${slot.time} (taken)` : `Book ${slot.time}`}
            </button>
          );
        })}
      </div>
    </section>
  );
}