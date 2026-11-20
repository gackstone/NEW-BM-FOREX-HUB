const fs = require('fs');
const content = fs.readFileSync('arcadefx/admin/index.html', 'utf8');
const sectionMap = {
  'dashboard':          'sectionDashboard',
  'users':              'sectionUsers',
  'payments':           'sectionPayments',
  'elite-subscriptions':'sectionEliteSubscriptions',
  'copy-traders':       'sectionCopyTraders',
  'kyc-verifications':  'sectionKycVerifications',
  'market-overview':    'sectionMarketOverview',
  'articles':           'sectionArticles',
  'videos':             'sectionVideos',
  'promotions':         'sectionPromotions',
  'featured-signals':   'sectionFeaturedSignals',
  'announcements':      'sectionAnnouncements',
  'live-classes':       'sectionLiveClasses',
  'bulk-notifications': 'sectionBulkNotifications',
  'registered-contacts':'sectionRegisteredContacts',
  'ai-knowledge':       'sectionAiKnowledge',
  'ai-settings':        'sectionAiSettings',
  'ai-conversations':   'sectionAiConversations',
  'content':            'sectionContent'
};

let allOk = true;
for (const [name, secId] of Object.entries(sectionMap)) {
  const hasSec = content.includes('id="' + secId + '"');
  const hasLink = content.includes('data-section="' + name + '"');
  if (!hasSec || !hasLink) allOk = false;
  console.log(`${name.padEnd(22)} secId=${secId.padEnd(26)} DOM=${hasSec ? 'OK' : 'MISSING'} Link=${hasLink ? 'OK' : 'MISSING'}`);
}
console.log('All sections and links present in index.html:', allOk);
