const { initDatabase, getDatabase } = require('../../arcadefx/backend/dist/db/db');
const { EconomicCalendarService } = require('../../arcadefx/backend/dist/services/economic.service');
const { ForexFactoryProvider } = require('../../arcadefx/backend/dist/services/providers/forexFactory.provider');

async function testSync() {
  console.log('--- Initializing database ---');
  await initDatabase();

  console.log('--- Testing ForexFactoryProvider.fetchEvents() ---');
  const providerRes = await ForexFactoryProvider.fetchEvents(false);
  console.log('ForexFactoryProvider result:', {
    success: providerRes.success,
    count: providerRes.events.length,
    source: providerRes.source,
    isCached: providerRes.isCached,
    error: providerRes.error
  });

  console.log('--- Testing EconomicCalendarService.synchronize() ---');
  const syncRes = await EconomicCalendarService.synchronize(false);
  console.log('EconomicCalendarService sync result:', syncRes);

  console.log('--- Querying events for Africa/Nairobi timezone ---');
  const calendarPayload = await EconomicCalendarService.getEvents({
    timezone: 'Africa/Nairobi',
    timeframe: 'all',
    limit: 10
  });

  console.log('Calendar summary:', {
    success: calendarPayload.success,
    total: calendarPayload.total,
    sourceProvider: calendarPayload.sourceProvider,
    dataFreshness: calendarPayload.dataFreshness,
    configuredTimezone: calendarPayload.configuredTimezone
  });

  if (calendarPayload.events.length > 0) {
    console.log('Sample event [0]:', {
      id: calendarPayload.events[0].id,
      title: calendarPayload.events[0].title,
      country: calendarPayload.events[0].country,
      currency: calendarPayload.events[0].currency,
      impact: calendarPayload.events[0].impact,
      eventTimeUtc: calendarPayload.events[0].eventTime,
      localEventTime: calendarPayload.events[0].localEventTime,
      dayHeader: calendarPayload.events[0].dayHeader,
      forecast: calendarPayload.events[0].forecastValue,
      previous: calendarPayload.events[0].previousValue,
      sourceProvider: calendarPayload.events[0].sourceProvider
    });
  }
}

testSync().then(() => {
  console.log('Test completed successfully.');
  process.exit(0);
}).catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
