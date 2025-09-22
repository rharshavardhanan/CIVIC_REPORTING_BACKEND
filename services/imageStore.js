const { storage } = require('../db');
const { v4: uuidv4 } = require('uuid');

async function saveImageFromBase64(base64Data, folder) {
  try {
    // Get Firebase storage bucket
    const bucket = storage.bucket();

    // Decode Base64 string
    const base64 = base64Data.split(';base64,').pop();
    const buffer = Buffer.from(base64, 'base64');

    // Generate file name
    const filename = `${folder}/${uuidv4()}.jpg`;
    const file = bucket.file(filename);

    // Upload file to Firebase Storage
    await file.save(buffer, {
      metadata: {
        contentType: 'image/jpeg',
        metadata: {
          firebaseStorageDownloadTokens: uuidv4(), // Required for public access
        },
      },
      resumable: false,
    });

    // Construct public URL
    const publicUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(filename)}?alt=media&token=${file.metadata.metadata.firebaseStorageDownloadTokens}`;
    return publicUrl;
  } catch (error) {
    console.error("🔥 Error uploading to Firebase Storage:", error);
    throw error;
  }
}

module.exports = { saveImageFromBase64 };
