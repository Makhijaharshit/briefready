import { useState } from "react";

const KINDS = [["requirement", "Requirement"], ["constraint", "Constraint, such as a deadline or budget"], ["decision", "Decision"]];
const STATUSES = [["confirmed", "Confirmed"], ["unclear", "Unclear"], ["missing", "Missing"]];

const BLANK = { title: "", description: "", kind: "requirement", status: "confirmed" };

// Used to add an item (no `item` given) and to edit one. onSave gets only the fields that changed.
export default function ItemForm({ item = BLANK, onSave, onCancel }) {
  const [values, setValues] = useState({
    title: item.title,
    description: item.description,
    kind: item.kind,
    status: item.status,
  });
  const set = (name) => (e) => setValues({ ...values, [name]: e.target.value });

  function save(event) {
    event.preventDefault();
    const cleaned = { ...values, title: values.title.trim(), description: values.description.trim() };
    onSave(Object.fromEntries(Object.entries(cleaned).filter(([name, value]) => value !== item[name])));
  }

  return (
    <form onSubmit={save} className="space-y-3 rounded border border-gray-400 bg-gray-50 p-4">
      <label className="block text-sm font-semibold">
        Title
        <input autoFocus required value={values.title} onChange={set("title")} className="field font-normal" />
      </label>
      <label className="block text-sm font-semibold">
        Explanation
        <textarea rows={2} value={values.description} onChange={set("description")} className="field font-normal" />
      </label>
      <label className="block text-sm font-semibold">
        Status
        <Select value={values.status} onChange={set("status")} options={STATUSES} />
      </label>
      <label className="block text-sm font-semibold">
        Type
        <Select value={values.kind} onChange={set("kind")} options={KINDS} />
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={!values.title.trim()} className="btn bg-white">Save</button>
        <button type="button" onClick={onCancel} className="btn bg-white">Cancel</button>
      </div>
    </form>
  );
}

function Select({ options, ...props }) {
  return (
    <select {...props} className="field font-normal">
      {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
  );
}
