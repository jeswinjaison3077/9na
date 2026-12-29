export default function Loading() {
  return <div className="wrap grid-products py-8" aria-label="Loading">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton aspect-[3/4]" />)}</div>;
}
