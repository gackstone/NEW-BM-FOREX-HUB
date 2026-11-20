const fs = require('fs');
const content = fs.readFileSync('arcadefx/admin/index.html', 'utf8');
console.log('index.html has sidebarPinBtn:', content.includes('id="sidebarPinBtn"'));
console.log('index.html has sidebarToggle:', content.includes('id="sidebarToggle"'));
console.log('index.html has drawerCloseBtn:', content.includes('id="drawerCloseBtn"'));
console.log('index.html has sidebarOverlay:', content.includes('id="sidebarOverlay"'));
console.log('index.html has pageTitle:', content.includes('id="pageTitle"'));
