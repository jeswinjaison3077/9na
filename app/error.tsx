"use client";
export default function Error({ reset }: { reset: () => void }) {
  return <div className="wrap py-24"><h1>Something went wrong</h1><button className="btn mt-4" onClick={reset}>Try again</button></div>;
}
