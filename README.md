# Civic Issue Backend

WhatsApp webhook backend for civic issue reporting system.

## Environment Variables

Set these in Railway:

- `WHATSAPP_ACCESS_TOKEN` - Your WhatsApp Business API token
- `WHATSAPP_PHONE_NUMBER_ID` - Your WhatsApp phone number ID
- `WEBHOOK_VERIFY_TOKEN` - Token for webhook verification
- `GEMINI_API_KEY` - Google Gemini API key for image analysis
- `GOOGLE_APPLICATION_CREDENTIALS` - Firebase service account JSON (or use Application Default Credentials)

## Firebase Setup

1. Enable Cloud Storage in Firebase Console
2. Set up Firebase Admin SDK credentials
3. Ensure your project ID is `civicreportingapp-9cc0e`

## Deployment

1. Push to GitHub
2. Connect to Railway
3. Set environment variables
4. Deploy

## Webhook URL

After deployment, your webhook URL will be:
`https://your-app.railway.app/webhook`

Use this URL in WhatsApp Business API configuration.
