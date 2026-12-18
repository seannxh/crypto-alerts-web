import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Alert } from './api'
import { formatPrice, formatTime } from './format'

export function AlertTable({
  alerts,
  onDelete,
  deletingId,
}: {
  alerts: Alert[]
  onDelete: (id: string) => void
  deletingId?: string
}) {
  if (alerts.length === 0) {
    return <p className="muted">No alerts yet. Create one to get started.</p>
  }
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">Coin</th>
            <th scope="col">Condition</th>
            <th scope="col">Status</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {alerts.map((a) => (
            <tr key={a.id}>
              <th scope="row">{a.coin}</th>
              <td>
                {a.direction === 'ABOVE' ? 'Above' : 'Below'} {formatPrice(a.targetPrice)}
              </td>
              <td>
                {a.status === 'TRIGGERED' ? (
                  <>
                    <span className="badge fired">Fired</span>{' '}
                    <span className="muted small">
                      at {a.triggeredPrice != null ? formatPrice(a.triggeredPrice) : '?'}
                      {a.triggeredAt && <>, {formatTime(a.triggeredAt)}</>}
                    </span>
                  </>
                ) : (
                  <span className="badge active">Active</span>
                )}
              </td>
              <td>
                <button
                  type="button"
                  className="danger"
                  disabled={deletingId === a.id}
                  onClick={() => onDelete(a.id)}
                  aria-label={`Delete ${a.coin} alert`}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function AlertList() {
  const queryClient = useQueryClient()
  // Refresh every 10 s so a fired alert shows up without reloading.
  const alerts = useQuery({ queryKey: ['alerts'], queryFn: api.listAlerts, refetchInterval: 10_000 })
  const remove = useMutation({
    mutationFn: api.deleteAlert,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] })
      queryClient.invalidateQueries({ queryKey: ['prices'] })
    },
  })

  if (alerts.isPending) return <p className="muted">Loading alerts…</p>
  if (alerts.isError) return <p role="alert" className="error">{alerts.error.message}</p>

  const sorted = [...alerts.data].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return (
    <>
      {remove.isError && (
        <p role="alert" className="error">
          {remove.error.message}
        </p>
      )}
      <AlertTable
        alerts={sorted}
        onDelete={(id) => remove.mutate(id)}
        deletingId={remove.isPending ? remove.variables : undefined}
      />
    </>
  )
}
