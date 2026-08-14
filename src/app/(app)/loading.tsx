export default function AppLoading() {
  return <div className="animate-pulse space-y-6" aria-label="Loading workspace"><div className="h-20 max-w-xl rounded-2xl bg-white/[0.035]" /><div className="grid grid-cols-2 gap-3 lg:grid-cols-6">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-32 rounded-2xl bg-white/[0.025]" />)}</div><div className="grid gap-4 lg:grid-cols-2"><div className="h-72 rounded-2xl bg-white/[0.025]" /><div className="h-72 rounded-2xl bg-white/[0.025]" /></div></div>;
}
