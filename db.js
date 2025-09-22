const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    storageBucket: "civicreportingapp-9cc0e.appspot.com"
  });
}

const firestore = admin.firestore();
const storage = admin.storage();

module.exports = { firestore, admin, storage };
