import { requireAdminApi } from '@/lib/admin-auth';
import { displayOptions, frequencyOptions, isSafeLink, pageOptions, sizeOptions, startedFilter } from '@/lib/notices';
import { HEX_COLOR, MAX_NOTICE_LINES, noticeIcons, type NoticeDesign, type NoticeIcon } from '@/lib/notice-design';
import { jsonError, readBoolean, readInteger, readRecord, readText, readUuid } from '@/lib/validation';

const noStore = { 'Cache-Control': 'no-store' };
const unauthorized = () => Response.json({ error: 'Unauthorized' }, { status: 401, headers: noStore });

function readOption(value: unknown, field: string, options: Record<string, string>) {
  if (typeof value !== 'string' || !Object.hasOwn(options, value)) throw new Error(`Choose a valid option for ${field}.`);
  return value;
}

function readLink(value: unknown, field: string) {
  const link = readText(value, field, 1000, false);
  if (link && !isSafeLink(link)) throw new Error(`${field} must start with https:// or /.`);
  return link;
}

function readDate(value: unknown, field: string) {
  const text = readText(value, field, 40, false);
  if (!text) return null;
  const time = Date.parse(text);
  if (Number.isNaN(time)) throw new Error(`${field} is not a valid date.`);
  return new Date(time).toISOString();
}

function readLines(value: unknown, field: string) {
  if (!Array.isArray(value) || value.length > MAX_NOTICE_LINES) throw new Error(`${field}: use at most ${MAX_NOTICE_LINES}.`);
  return value.map((item) => {
    const line = readRecord(item, field);
    return { line, icon: readOption(line.icon, `${field} icon`, noticeIcons) as NoticeIcon };
  });
}

/** Builds the design from known fields only, so nothing unexpected is stored or styled. */
function readDesign(value: unknown): NoticeDesign | null {
  if (value === null || value === undefined) return null;
  const design = readRecord(value, 'Design');
  const color = (key: string) => {
    const hex = design[key];
    if (typeof hex !== 'string' || !HEX_COLOR.test(hex)) throw new Error('Choose valid colours.');
    return hex.toLowerCase();
  };
  const text = (key: string, field: string, max = 80) => readText(design[key], field, max, false) ?? '';
  return {
    primary: color('primary'), accent: color('accent'), highlight: color('highlight'), paper: color('paper'),
    heading: text('heading', 'Heading', 40),
    tagline: text('tagline', 'Line under the academy name'),
    greeting: text('greeting', 'Greeting', 120),
    rows: readLines(design.rows, 'Details').map(({ line, icon }) => ({ icon, label: readText(line.label, 'Detail label', 60) ?? '', value: readText(line.value, 'Date or detail', 120) ?? '' })),
    points: readLines(design.points, 'Instructions').map(({ line, icon }) => ({ icon, text: readText(line.text, 'Instruction', 300) ?? '' })),
    show_signs: design.show_signs === true,
    prepared_name: text('prepared_name', 'Prepared by'), prepared_role: text('prepared_role', 'Designation'),
    approved_name: text('approved_name', 'Approved by'), approved_role: text('approved_role', 'Designation'),
    prepared_signature: readLink(design.prepared_signature, 'Prepared by signature') ?? '',
    approved_signature: readLink(design.approved_signature, 'Approved by signature') ?? '',
    issued_on: text('issued_on', 'Notice date'),
    footer: text('footer', 'Line at the bottom'),
  };
}

function readNotice(body: Record<string, unknown>) {
  const starts_at = readDate(body.starts_at, 'Start time');
  const ends_at = readDate(body.ends_at, 'End time');
  if (starts_at && ends_at && ends_at <= starts_at) throw new Error('The end time must be after the start time.');
  const image_url = readLink(body.image_url, 'Image');
  return {
    title: readText(body.title, 'Title', 120),
    message: readText(body.message, 'Message', 1000, false) ?? '',
    image_url,
    image_file_id: image_url ? readText(body.image_file_id, 'Image file', 300, false) : null,
    // Without an image the text is all there is to show.
    show_text: image_url ? readBoolean(body.show_text, 'Show text') : true,
    link_url: readLink(body.link_url, 'Button link'),
    link_label: readText(body.link_label, 'Button text', 40, false),
    pages: readOption(body.pages, 'pages', pageOptions),
    frequency: readOption(body.frequency, 'how often', frequencyOptions),
    display: readOption(body.display, 'style', displayOptions),
    size: readOption(body.size, 'size', sizeOptions),
    delay_seconds: readInteger(body.delay_seconds, 'Delay', 0, 60),
    design: readDesign(body.design),
    auto_close_seconds: readInteger(body.auto_close_seconds, 'Auto close', 0, 120),
    is_active: readBoolean(body.is_active, 'Show as popup'),
    is_published: readBoolean(body.is_published, 'Show on the Notices page'),
    starts_at,
    ends_at,
  };
}

function databaseError(action: string, error: { code?: string; message: string }) {
  console.error(`Unable to ${action} notice:`, error.code, error.message);
  return jsonError(new Error(`The notice could not be ${action === 'load' ? 'loaded' : action === 'delete' ? 'deleted' : 'saved'}. Please try again.`), 500);
}

export async function GET() {
  const context = await requireAdminApi();
  if (!context) return unauthorized();
  const { data, error } = await context.supabase.from('site_notices').select('*').order('created_at', { ascending: false }).limit(200);
  if (error) return databaseError('load', error);
  return Response.json({ notices: data ?? [] }, { headers: noStore });
}

export async function POST(request: Request) {
  const context = await requireAdminApi();
  if (!context) return unauthorized();
  try {
    const values = readNotice(await request.json() as Record<string, unknown>);
    const { error } = await context.supabase.from('site_notices').insert({ ...values, updated_by: context.user.id });
    if (error) return databaseError('create', error);
    return Response.json({ ok: true }, { status: 201, headers: noStore });
  } catch (error) { return jsonError(error); }
}

type AdminContext = NonNullable<Awaited<ReturnType<typeof requireAdminApi>>>;

/** Makes one notice, old or new, the popup and stops the popups that are open to visitors now. */
async function makePopup({ supabase, user }: AdminContext, id: string) {
  const now = new Date().toISOString();
  const { data: notice, error } = await supabase.from('site_notices').select('starts_at,ends_at').eq('id', id).maybeSingle();
  if (error) return databaseError('update', error);
  if (!notice) return jsonError(new Error('This notice no longer exists.'), 404);
  // Dates that would keep it hidden are cleared. A new updated_at shows it again to people who closed it before.
  const started = await supabase.from('site_notices').update({
    is_active: true,
    starts_at: notice.starts_at && Date.parse(notice.starts_at) > Date.parse(now) ? null : notice.starts_at,
    ends_at: notice.ends_at && Date.parse(notice.ends_at) <= Date.parse(now) ? null : notice.ends_at,
    updated_at: now,
    updated_by: user.id,
  }).eq('id', id);
  if (started.error) return databaseError('update', started.error);
  // Popups scheduled for later are left alone.
  const stopped = await supabase.from('site_notices').update({ is_active: false, updated_by: user.id }).eq('is_active', true).neq('id', id).or(startedFilter(now));
  if (stopped.error) {
    databaseError('update', stopped.error);
    return jsonError(new Error('This notice is now a popup, but the earlier popup could not be stopped. Please stop it from the list.'), 500);
  }
  return Response.json({ ok: true }, { headers: noStore });
}

export async function PATCH(request: Request) {
  const context = await requireAdminApi();
  if (!context) return unauthorized();
  try {
    const body = await request.json() as Record<string, unknown>;
    const id = readUuid(body.id, 'Notice id');
    if (body.action === 'popup') return await makePopup(context, id);
    const values = body.action === 'stop' ? { is_active: false }
      : body.action === 'publish' ? { is_published: readBoolean(body.is_published, 'Show on the Notices page') }
      : { ...readNotice(body), updated_at: new Date().toISOString() };
    const { data, error } = await context.supabase.from('site_notices').update({ ...values, updated_by: context.user.id }).eq('id', id).select('id').maybeSingle();
    if (error) return databaseError('update', error);
    if (!data) return jsonError(new Error('This notice no longer exists.'), 404);
    return Response.json({ ok: true }, { headers: noStore });
  } catch (error) { return jsonError(error); }
}

export async function DELETE(request: Request) {
  const context = await requireAdminApi();
  if (!context) return unauthorized();
  try {
    const id = readUuid(new URL(request.url).searchParams.get('id'), 'Notice id');
    const { error } = await context.supabase.from('site_notices').delete().eq('id', id);
    if (error) return databaseError('delete', error);
    return Response.json({ ok: true }, { headers: noStore });
  } catch (error) { return jsonError(error); }
}
