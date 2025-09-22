const express = require('express');
const router = express.Router();
const axios = require('axios');
const { firestore, admin } = require('../db');
const { saveImageFromBase64 } = require('../services/imageStore');
const { analyzeIssueImage } = require('../services/geminiService');

const WHATSAPP_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const VERIFY_TOKEN = process.env.WEBHOOK_VERIFY_TOKEN;

const pending = new Map();

// Clean expired pending records
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of pending.entries()) {
    if (now - v.lastAt > 2 * 60 * 1000) pending.delete(k);
  }
}, 60 * 1000);

// GET /webhook (for WhatsApp verification)
router.get('/', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  console.log('Webhook verification attempt:', { mode, token });

  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('Webhook verified!');
    return res.status(200).send(challenge);
  } else {
    console.error('Verification failed!');
    return res.sendStatus(403);
  }
});

// POST /webhook (to receive messages)
router.post('/', async (req, res) => {
  try {
    const entry = req.body.entry?.[0];
    const change = entry?.changes?.[0];
    const value = change?.value;
    const message = value?.messages?.[0];
    if (!message) return res.sendStatus(200);

    const from = message.from;
    const type = message.type;

    if (!pending.has(from)) pending.set(from, { lastAt: Date.now() });
    const record = pending.get(from);
    record.lastAt = Date.now();

    if (type === 'image' && message.image?.id) {
      const mediaId = message.image.id;
      const mediaUrlInfo = await axios.get(`https://graph.facebook.com/v17.0/${mediaId}`, {
        params: { access_token: WHATSAPP_TOKEN }
      });
      const mediaUrl = mediaUrlInfo.data.url;
      const resImg = await axios.get(mediaUrl, {
        responseType: 'arraybuffer',
        headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}` }
      });
      const base64 = Buffer.from(resImg.data, 'binary').toString('base64');
      record.image = { base64, mimeType: message.image.mime_type || 'image/jpeg' };
    } else if (type === 'location' && message.location) {
      record.location = {
        latitude: message.location.latitude,
        longitude: message.location.longitude,
        name: message.location.name || ''
      };
    } else if (type === 'text') {
      record.text = message.text.body || '';
    }

    if (record.image && record.location) {
      const imageBase64 = `data:image/jpeg;base64,${record.image.base64}`;
      const imageUrl = await saveImageFromBase64(imageBase64, 'whatsapp');
      const aiRes = await analyzeIssueImage(record.image.base64, record.image.mimeType);

      const newReport = {
        source: 'WhatsApp',
        user: from,
        imageUrl,
        latitude: record.location.latitude,
        longitude: record.location.longitude,
        location: record.location.name || `Lat: ${record.location.latitude}, Lon: ${record.location.longitude}`,
        description: record.text || aiRes.description,
        category: aiRes.category,
        urgency: aiRes.urgency,
        status: 'Submitted',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      const docRef = await firestore.collection('reports').add(newReport);

      // Send confirmation to user
      if (WHATSAPP_TOKEN && PHONE_NUMBER_ID) {
        try {
          const sendUrl = `https://graph.facebook.com/v17.0/${PHONE_NUMBER_ID}/messages`;
          const payload = {
            messaging_product: "whatsapp",
            to: from,
            type: "text",
            text: { body: `✅ Complaint received. Ticket ID: ${docRef.id}` }
          };
          await axios.post(sendUrl, payload, {
            headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}` }
          });
        } catch (err) {
          console.error('Failed to send confirmation:', err.message);
        }
      }

      pending.delete(from);
    }

    res.sendStatus(200);
  } catch (err) {
    console.error('Webhook error:', err?.response?.data || err);
    res.sendStatus(500);
  }
});

module.exports = router;
