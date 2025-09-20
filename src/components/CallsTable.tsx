import type { PostCallAnalytics } from "@/types/analytics";

export default function CallsTable({
  rows,
  onSelect,
  onDelete
}: {
  rows: PostCallAnalytics[];
  onSelect?: (row: PostCallAnalytics) => void;
  onDelete?: (callId: string) => void;
}) {
  return (
    <div className="border rounded-lg overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-neutral-50 text-left">
            <th className="p-3">Call ID</th>
            <th className="p-3">Brand</th>
            <th className="p-3">Automation</th>
            <th className="p-3">Resolution</th>
            <th className="p-3">Intent</th>
            <th className="p-3">Summary</th>
            <th className="p-3">Next Actions</th>
            <th className="p-3">Citations</th>
            <th className="p-3">Red Flags</th>
            <th className="p-3">Model</th>
            <th className="p-3">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={`${row.call_id}-${row.provider_info?.provider || 'unknown'}-${row.provider_info?.model || 'unknown'}-${index}`}
              className={`border-t ${onSelect ? 'hover:bg-neutral-50 cursor-pointer' : ''}`}
              onClick={() => onSelect?.(row)}
            >
              <td className="p-3 font-mono">{row.call_id}</td>
              <td className="p-3">{row.brand ?? 'Nike'}</td>
              <td className="p-3">{row.classification.automation_type}</td>
              <td className="p-3">{row.classification.resolution_status}</td>
              <td className="p-3">{row.classification.intent}</td>
              <td className="p-3">{row.summary_short}</td>
              <td className="p-3">{row.next_actions?.length ?? 0}</td>
              <td className="p-3">{row.citations?.length ?? 0}</td>
              <td className="p-3">{row.red_flags?.length ?? 0}</td>
              <td className="p-3">{row.provider_info.provider}</td>
              <td className="p-3">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete?.(row.call_id);
                  }}
                  className="text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
