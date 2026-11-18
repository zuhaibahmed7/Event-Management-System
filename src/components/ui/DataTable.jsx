import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { EmptyState } from './FeedbackStates.jsx';

export function DataTable({
  columns = [],
  rows = [],
  keyField = 'id',
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items matching your current view.',
  emptyAction,
  initialSortKey = null,
  initialSortDir = 'asc',
}) {
  const [sortKey, setSortKey] = useState(initialSortKey);
  const [sortDir, setSortDir] = useState(initialSortDir);

  const handleSort = (col) => {
    if (!col.sortable) return;
    if (sortKey === col.key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(col.key);
      setSortDir('asc');
    }
  };

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return rows;
    return [...rows].sort((a, b) => {
      const va = col.sortValue ? col.sortValue(a) : a[sortKey];
      const vb = col.sortValue ? col.sortValue(b) : b[sortKey];
      if (va === vb) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      const cmp =
        typeof va === 'number' && typeof vb === 'number'
          ? va - vb
          : String(va).localeCompare(String(vb));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rows, columns, sortKey, sortDir]);

  if (!rows.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return (
    <>
      {/* Desktop / Tablet Table */}
      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} style={col.align === 'right' ? { textAlign: 'right' } : undefined}>
                  {col.sortable ? (
                    <button
                      type="button"
                      className="sort-btn"
                      onClick={() => handleSort(col)}
                      aria-label={`Sort by ${col.label}`}
                    >
                      <span>{col.label}</span>
                      {sortKey === col.key ? (
                        sortDir === 'asc' ? (
                          <ArrowUp size={13} aria-hidden="true" />
                        ) : (
                          <ArrowDown size={13} aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown size={13} style={{ opacity: 0.45 }} aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row, idx) => (
              <tr key={row[keyField] ?? idx}>
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={col.numeric ? 'tabular-nums' : undefined}
                    style={col.align === 'right' ? { textAlign: 'right' } : undefined}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Card Reflow (< 640px) */}
      <div className="data-table-cards" aria-label="Records list">
        {sortedRows.map((row, idx) => (
          <div key={row[keyField] ?? idx} className="data-mobile-card">
            {columns.map((col) => (
              <div key={col.key} className="data-mobile-row">
                <span className="data-mobile-label">{col.label}</span>
                <div
                  className={col.numeric ? 'tabular-nums' : undefined}
                  style={{ textAlign: 'right', maxWidth: '65%' }}
                >
                  {col.render ? col.render(row) : row[col.key]}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
