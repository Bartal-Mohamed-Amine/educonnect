import { translator, type Lang } from '@educonnect/core';
import { sql } from 'drizzle-orm';
import { db } from '../db';
import { notify } from '../lib/notify';

const STEPS = [14, 3, 0];
function message(lang: Lang, days: number) {
  const t = translator(lang);
  return days === 0 ? t`Date limite aujourd’hui.` : t`Date limite dans ${days} jours.`;
}

/** Rappels à J-14, J-3 et le jour même, pour les démarches à préparer et les fiches enregistrées. */
export async function sendDeadlineReminders(): Promise<number> {
  const { rows } = await db.execute<{ user_id: string; id: string; title: string; link: string; days: number; due: string; lang: Lang; title_local: string | null }>(sql`
    with today as (select (now() at time zone 'Europe/Paris')::date as d),
    due as (
      select a.user_id, o.id, o.title, '/demarche/' || a.id as link, a.due_on as due, 0 as priority
        from applications a join opportunities o on o.id = a.opportunity_id where a.status = 'a_faire' and a.due_on is not null
      union all
      select s.user_id, o.id, o.title, '/fiche/' || o.id, o.deadline, 1
        from saved_opportunities s join opportunities o on o.id = s.opportunity_id
        where o.deadline is not null and o.published
          and not exists (select 1 from applications a where a.user_id = s.user_id and a.opportunity_id = o.id)
    )
    select distinct on (due.user_id, due.id) due.user_id, due.id, due.title, due.link, due.due::text, u.lang, (select coalesce(o.i18n -> u.lang ->> 'title', o.en ->> 'title') from opportunities o where o.id = due.id) as title_local, (due.due - today.d) as days
      from due cross join today join users u on u.id = due.user_id
      where u.notify_deadlines and u.suspended_at is null and (due.due - today.d) = any(${sql.raw(`array[${STEPS.join(',')}]`)})
      order by due.user_id, due.id, due.priority`);
  let sent = 0;
  for (const r of rows) {
    const created = await notify({
      userId: r.user_id, type: 'deadline', title: (r.lang !== 'fr' && r.title_local) || r.title, body: message(r.lang, Number(r.days)), link: r.link,
      dedupeKey: `deadline:${r.user_id}:${r.id}:${r.due}:${r.days}`,
    });
    if (created) sent++;
  }
  return sent;
}
