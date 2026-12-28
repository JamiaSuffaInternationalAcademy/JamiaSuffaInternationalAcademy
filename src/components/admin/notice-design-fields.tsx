'use client';

import { Plus, X } from 'lucide-react';
import ImageUploadField from '@/components/admin/image-upload-field';
import { MAX_NOTICE_LINES, colorPresets, contrast, noticeColors, noticeIcons, type NoticeColors, type NoticeDesign, type NoticeIcon } from '@/lib/notice-design';

type Props = { design: NoticeDesign; onChange: (values: Partial<NoticeDesign>) => void };

export function NoticeColorFields({ design, onChange }: Props) {
  const keys = Object.keys(noticeColors) as (keyof NoticeColors)[];
  return <div className="notice-colors">
    <div className="notice-presets" role="group" aria-label="Ready colour sets">{colorPresets.map((preset) => <button type="button" key={preset.name} aria-pressed={keys.every((key) => design[key].toLowerCase() === preset.colors[key])} onClick={() => onChange(preset.colors)}><span aria-hidden="true"><i style={{ background: preset.colors.primary }}/><i style={{ background: preset.colors.accent }}/><i style={{ background: preset.colors.highlight }}/></span>{preset.name}</button>)}</div>
    <div className="notice-pickers">{keys.map((key) => <label key={key}><input type="color" value={design[key]} onChange={(event) => onChange({ [key]: event.target.value })}/><span>{noticeColors[key]}</span></label>)}</div>
    {contrast(design.primary, design.paper) < 4.5 && <p className="notice-hint" role="status">The main colour is hard to read on this background. Pick a darker main colour or a lighter background.</p>}
  </div>;
}

function IconPicker({ value, label, onChange }: { value: NoticeIcon; label: string; onChange: (icon: NoticeIcon) => void }) {
  return <select value={value} aria-label={label} onChange={(event) => onChange(event.target.value as NoticeIcon)}>{(Object.entries(noticeIcons) as [NoticeIcon, string][]).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select>;
}

export function NoticeLineFields({ design, onChange }: Props) {
  const { rows, points } = design;
  const setRow = (index: number, values: Partial<NoticeDesign['rows'][number]>) => onChange({ rows: rows.map((row, at) => at === index ? { ...row, ...values } : row) });
  const setPoint = (index: number, values: Partial<NoticeDesign['points'][number]>) => onChange({ points: points.map((point, at) => at === index ? { ...point, ...values } : point) });

  return <>
    <fieldset className="notice-lines">
      <legend>Dates and details</legend>
      {rows.map((row, index) => <div className="admin-field is-row" key={index}>
        <IconPicker value={row.icon} label={`Icon for detail ${index + 1}`} onChange={(icon) => setRow(index, { icon })}/>
        <input value={row.label} maxLength={60} aria-label={`Label ${index + 1}`} placeholder="e.g. Holiday Begins:" onChange={(event) => setRow(index, { label: event.target.value })}/>
        <input value={row.value} maxLength={120} aria-label={`Date or detail ${index + 1}`} placeholder="e.g. Wednesday, 13 January 2027 at 2:00 PM" onChange={(event) => setRow(index, { value: event.target.value })}/>
        <button type="button" className="admin-icon-btn" aria-label={`Remove detail ${index + 1}`} onClick={() => onChange({ rows: rows.filter((_, at) => at !== index) })}><X size={17}/></button>
      </div>)}
      {rows.length < MAX_NOTICE_LINES && <button type="button" className="admin-btn admin-btn-outline" onClick={() => onChange({ rows: [...rows, { icon: 'calendar', label: '', value: '' }] })}><Plus size={16}/>Add detail</button>}
    </fieldset>
    <fieldset className="notice-lines">
      <legend>Instructions</legend>
      {points.map((point, index) => <div className="admin-field is-point" key={index}>
        <IconPicker value={point.icon} label={`Icon for instruction ${index + 1}`} onChange={(icon) => setPoint(index, { icon })}/>
        <textarea rows={2} value={point.text} maxLength={300} aria-label={`Instruction ${index + 1}`} onChange={(event) => setPoint(index, { text: event.target.value })}/>
        <button type="button" className="admin-icon-btn" aria-label={`Remove instruction ${index + 1}`} onClick={() => onChange({ points: points.filter((_, at) => at !== index) })}><X size={17}/></button>
      </div>)}
      {points.length < MAX_NOTICE_LINES && <button type="button" className="admin-btn admin-btn-outline" onClick={() => onChange({ points: [...points, { icon: 'info', text: '' }] })}><Plus size={16}/>Add instruction</button>}
    </fieldset>
  </>;
}

const textFields = [
  ['prepared_name', 'Prepared by', 'Name'], ['prepared_role', 'Their designation', 'e.g. Office Manager'],
  ['approved_name', 'Approved by', 'Name'], ['approved_role', 'Their designation', 'e.g. Director'],
  ['issued_on', 'Notice date', 'e.g. 5 January 2027'],
] as const;

const signatureFields = [['prepared_signature', 'Prepared by signature'], ['approved_signature', 'Approved by signature']] as const;

export function NoticeSignFields({ design, onChange }: Props) {
  return <fieldset className="notice-lines" aria-label="Signatures"><label className="admin-check"><input type="checkbox" checked={design.show_signs} onChange={(event) => onChange({ show_signs: event.target.checked })}/><span>Show the Prepared By and Approved By boxes. Anything left empty shows a blank line.</span></label>{design.show_signs && <div className="notice-fields">{textFields.map(([key, label, placeholder]) => <label className="admin-field" key={key}><span className="admin-field-label">{label}</span><input maxLength={80} value={design[key]} placeholder={placeholder} onChange={(event) => onChange({ [key]: event.target.value })}/></label>)}</div>}
    {design.show_signs && <div className="notice-fields notice-signatures">{signatureFields.map(([key, label]) => <ImageUploadField key={key} label={label} value={design[key] ?? ''} onChange={(value) => onChange({ [key]: value })} accept="image/jpeg,image/png,image/webp" compact helper="Upload a signature without a background (transparent PNG)."/>)}</div>}
    {design.show_signs && <p className="admin-field-hint">No transparent PNG? Sign on plain white paper, take a clear photo and crop it close to the signature. Anyone who opens the notice can copy it, so leave it empty if you prefer.</p>}
  </fieldset>;
}
