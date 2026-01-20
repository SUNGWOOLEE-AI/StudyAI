const ep = require('embedded-postgres');
console.log('Exports:', ep);
try {
    new ep.EmbeddedPostgres();
    console.log('Instance creation successful on ep.EmbeddedPostgres');
} catch (e) { console.log('Constructor failed on ep.EmbeddedPostgres'); }
try {
    new ep();
    console.log('Instance creation successful on ep()');
} catch (e) { console.log('Constructor failed on ep()'); }
