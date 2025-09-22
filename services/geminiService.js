const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function analyzeIssueImage(base64, mimeType) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      console.warn('No Gemini API key provided, using fallback');
      return {
        description: "Issue reported via WhatsApp",
        category: "General",
        urgency: "Medium"
      };
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    
    const prompt = `Analyze this image of a civic issue. Identify the main problem and provide a brief description and an urgency level.
Return the result as a JSON object with three keys:
1. "category": A concise category for the issue (e.g., "Pothole", "Graffiti", "Garbage Overflow").
2. "description": A short, one-sentence description of what is visible in the image.
3. "urgency": An estimated urgency level. Must be one of the following strings: "Low", "Medium", or "High". Consider factors like public safety, potential for damage, and severity. For example, a downed power line is "High" urgency, while minor graffiti might be "Low".`;

    const response = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [
            { inlineData: { data: base64, mimeType } },
            { text: prompt },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'object',
          properties: {
            category: { type: 'string' },
            description: { type: 'string' },
            urgency: { type: 'string', enum: ['Low', 'Medium', 'High'] },
          },
          required: ['category', 'description', 'urgency'],
        },
      },
    });

    const jsonString = response.response.text().trim();
    const result = JSON.parse(jsonString);

    const validUrgencies = ['Low', 'Medium', 'High'];
    if (
      result &&
      typeof result.category === 'string' &&
      typeof result.description === 'string' &&
      typeof result.urgency === 'string' &&
      validUrgencies.includes(result.urgency)
    ) {
      return result;
    } else {
      console.warn("Invalid response from Gemini, using fallback:", result);
      return {
        description: result.description || "Issue reported via WhatsApp",
        category: result.category || "General",
        urgency: 'Medium',
      };
    }
  } catch (error) {
    console.error('Error analyzing image with Gemini:', error);
    return {
      description: "Issue reported via WhatsApp",
      category: "General",
      urgency: "Medium"
    };
  }
}

module.exports = { analyzeIssueImage };
