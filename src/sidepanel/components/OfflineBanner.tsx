export function OfflineBanner({ online, error }: { online: boolean; error: string | null }) {
  if (online && !error) return null
  return (
    <div className="bg-red-50 border-b border-red-200 px-3 py-2 text-sm text-red-700">
      {!online && <span>Offline — changes will sync when reconnected</span>}
      {error && <span>Sync error: {error}</span>}
    </div>
  )
}
