const { Client } = require('../../arcadefx/backend/node_modules/pg');
const fs = require('fs');
const path = require('path');
const { EventNormalizer } = require('../../arcadefx/backend/dist/services/calendar/eventNormalizer');
const { EventValidator } = require('../../arcadefx/backend/dist/services/calendar/eventValidator');

const client = new Client({
  connectionString: 'postgresql://postgres.rmnudqejyrrklltodiaf:%40Gackstone200@aws-1-eu-west-1.pooler.supabase.com:6543/postgres',
  ssl: { rejectUnauthorized: false }
});

async function syncToSupabase() {
  await client.connect();
  console.log('Connected to Supabase PostgreSQL');

  const cachePath = path.resolve(__dirname, '../../arcadefx/backend/storage/bm_news_cache.json');
  if (!fs.existsSync(cachePath)) {
    throw new Error('bm_news_cache.json not found');
  }

  const rawEvents = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
  console.log(`Loaded ${rawEvents.length} raw FairEconomy events from cache.`);

  const normalized = rawEvents.map(raw => EventNormalizer.normalize(raw, 'FOREX_FACTORY_FAIR_ECONOMY'));
  const validEvents = EventValidator.filterAndDeduplicate(normalized);
  console.log(`Validated and deduplicated into ${validEvents.length} canonical events.`);

  const nowIso = new Date().toISOString();
  let inserted = 0;

  for (const ev of validEvents) {
    const query = `
      INSERT INTO public.economic_calendar_events (
        id, external_id, title, country, currency, category, impact, event_time, status,
        forecast_value, previous_value, revised_previous_value, actual_value, unit,
        source_provider, source_url, published_at, retrieved_at, timezone
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
      ON CONFLICT(id) DO UPDATE SET
        status = EXCLUDED.status,
        forecast_value = EXCLUDED.forecast_value,
        previous_value = EXCLUDED.previous_value,
        revised_previous_value = EXCLUDED.revised_previous_value,
        actual_value = EXCLUDED.actual_value,
        published_at = EXCLUDED.published_at,
        retrieved_at = EXCLUDED.retrieved_at;
    `;

    const values = [
      ev.id,
      ev.externalId,
      ev.title,
      ev.country,
      ev.currency,
      ev.category,
      ev.impact,
      ev.eventTime,
      ev.status,
      ev.forecastValue,
      ev.previousValue,
      ev.revisedPreviousValue,
      ev.actualValue,
      ev.unit,
      ev.sourceProvider,
      ev.sourceUrl || null,
      ev.publishedAt || null,
      nowIso,
      'UTC'
    ];

    await client.query(query, values);
    inserted++;
  }

  console.log(`Successfully upserted ${inserted} Forex Factory events into Supabase PostgreSQL.`);

  const countRes = await client.query("SELECT count(*) FROM public.economic_calendar_events WHERE source_provider = 'FOREX_FACTORY_FAIR_ECONOMY';");
  console.log('Total Forex Factory events in Supabase:', countRes.rows[0].count);

  await client.end();
}

syncToSupabase().catch(err => {
  console.error('Sync error:', err);
  process.exit(1);
});
