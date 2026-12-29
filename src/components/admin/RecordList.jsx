import ActionButton from '../ActionButton'
import DataForm from '../DataForm'
import { deleteRecord, saveRecord } from '@/app/admin/actions'

const summaryClass = 'cursor-pointer p-4 font-medium'

// parentId: the destination or route that new rows belong to. id: set it when a page lists one table twice.
// addIntro: help above the form for a new row, which is then shown as a button. addOpen: start with that form open.
// confirmName(row): the name in the question before deleting, when it is not the label.
// rowActions(row): more buttons for a row. Without addLabel, rows cannot be added.
// Lists the rows of a simple table. Each row opens into a form, and the last one adds a new row.
export default function RecordList({ table, title, rows, fields, label, addLabel, newValues, parentId = null, id = table, center, intro, rowActions, addIntro, addOpen = false, confirmName = label }) {
  const mapCenter = center && { latitude: center.latitude, longitude: center.longitude }
  return (
    <section id={id} className={title ? 'mt-10' : 'mt-4'}>
      {title && <h2 className="mb-3 text-2xl font-bold">{title}</h2>}
      {intro}
      <div className="divide-y divide-brand-100 card">
        {rows.map((row) => (
          <details key={row.id}>
            <summary className={summaryClass}>{label(row)}</summary>
            <div className="space-y-4 px-4 pb-4">
              <DataForm action={saveRecord.bind(null, table, row.id, parentId)} fields={fields} center={mapCenter} values={row} idPrefix={`${id}-${row.id}`} />
              <div className="flex flex-wrap gap-2">
                {rowActions?.(row)}
                <ActionButton danger action={deleteRecord.bind(null, table, row.id)} confirm={`Delete "${confirmName(row)}"?`}>Delete</ActionButton>
              </div>
            </div>
          </details>
        ))}
        {addLabel && <details open={addOpen}>
          <summary className={`${summaryClass} text-brand-800`}>{addIntro ? <span className="btn btn-primary ml-1">{addLabel}</span> : addLabel}</summary>
          <div className="px-4 pb-4">
            {addIntro}
            <DataForm action={saveRecord.bind(null, table, null, parentId)} fields={fields} center={mapCenter} values={newValues} idPrefix={`${id}-new`} submitLabel="Add" />
          </div>
        </details>}
      </div>
    </section>
  )
}
