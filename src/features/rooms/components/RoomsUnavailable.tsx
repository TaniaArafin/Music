export function RoomsUnavailable() {
  return (
    <div role="status" className="rounded-3xl bg-white p-8 text-center shadow-xl">
      <h2 className="font-serif text-2xl font-semibold text-eggplant-950">Listen Together isn’t set up yet</h2>
      <p className="mt-3 text-eggplant-700">
        Rooms need a free Ably key. Add <code className="rounded bg-eggplant-50 px-1.5 py-0.5 text-sm">ABLY_API_KEY</code> to
        your environment and restart the app to listen with friends.
      </p>
    </div>
  );
}
