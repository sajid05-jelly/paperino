export default function Loading() {
  return (
    <div className="flex min-h-[50vh] w-full flex-col items-center justify-center text-center bg-transparent">
      <div className="mb-4 h-11 w-11 animate-spin rounded-full border-2 border-[#1E3A2F] border-t-transparent" />
      <h2 className="font-serif text-2xl text-[#111827]">Loading Santa&apos;s Sleigh Flight...</h2>
      <p className="mt-1.5 text-sm text-[#52525B]">Preparing the 5-Gate Sprint</p>
    </div>
  );
}