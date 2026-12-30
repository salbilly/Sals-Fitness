export type GymClass = {
  id: number;
  name: string;
  category: string;
  time: string;
  spotsLeft: number;
};

type Props = {
  gymClass: GymClass;
  bookingId?: number;
  onBook: () => void;
  onCancel: (bookingId: number) => void;
};

export default function ClassCard({
  gymClass,
  bookingId,
  onBook,
  onCancel,
}: Props) {
  const isFull = gymClass.spotsLeft === 0;

  return (
    <section>
      <h2>{gymClass.name}</h2>
      <p>
        {gymClass.time} · {gymClass.spotsLeft} spots left
      </p>
      {bookingId !== undefined ? (
        <button className="undo" onClick={() => onCancel(bookingId)}>
          Booked ✓ Undo
        </button>
      ) : (
        <button disabled={isFull} onClick={onBook}>
          {isFull ? "Full" : "Book"}
        </button>
      )}
    </section>
  );
}