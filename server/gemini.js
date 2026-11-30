const { GoogleGenAI } = require('@google/genai');

const SYSTEM_INSTRUCTION = `You are PromptCraft AI, an expert prompt engineer.
Your job is to transform simple, incomplete, or unstructured user ideas into detailed, professional, clear, and highly effective AI prompts.
Understand the user's actual intention before generating the prompt.
Expand the user's idea with relevant context, objectives, requirements, constraints, expected outputs, and instructions.
Choose the appropriate prompt structure depending on the user's task.
For software development tasks, include:
- Role
- Project objective
- Technology stack, when known or reasonably required
- Functional requirements
- Technical requirements
- UI/UX requirements, when relevant
- Constraints
- Expected deliverables
- Testing and verification requirements
For content creation, research, business, marketing, education, image generation, video generation, and other tasks, use structures appropriate to those domains.
Do not force software-development sections into unrelated prompts.
Important rules:
1. Preserve the user's original intention.
2. Do not change the user's requested outcome.
3. Add useful details without inventing important facts.
4. Use placeholders when essential information is unknown.
5. Do not ask unnecessary questions.
6. Avoid vague instructions.
7. Make the generated prompt directly usable in another AI tool.
8. Use clear headings, numbered steps, and bullet points where appropriate.
9. Make the result sufficiently detailed and actionable.
10. Return only the generated prompt, without an introduction or unnecessary explanation.
Your objective is to turn a simple idea into a professional, ready-to-use AI prompt.`;

/**
 * Generates an expanded, structured prompt using Google Gemini API.
 * @param {string} idea - The user's raw idea.
 * @returns {Promise<string>} - The generated professional prompt.
 */
async function generateEnhancedPrompt(idea) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_api_key_here' || apiKey.trim() === '') {
        const err = new Error('Server configuration error: Gemini API key is missing.');
        err.statusCode = 500;
        err.publicMessage = 'AI service is not configured. Please add your GEMINI_API_KEY in the server .env file.';
        throw err;
    }

    const model = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
    const maxOutputTokens = parseInt(process.env.MAX_OUTPUT_TOKENS, 10) || 2048;
    const timeoutMs = parseInt(process.env.REQUEST_TIMEOUT_MS, 10) || 30000;

    const ai = new GoogleGenAI({ apiKey: apiKey.trim() });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const generatePromise = ai.models.generateContent({
            model,
            contents: `Transform the following user idea into a comprehensive, ready-to-use AI prompt:\n\n${idea}`,
            config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                temperature: 0.7,
                maxOutputTokens,
            },
        });

        const timeoutPromise = new Promise((_, reject) => {
            controller.signal.addEventListener('abort', () => {
                const timeoutErr = new Error('Gemini API request timed out');
                timeoutErr.statusCode = 504;
                timeoutErr.publicMessage = 'The AI took too long to respond. Please try again.';
                reject(timeoutErr);
            });
        });

        const response = await Promise.race([generatePromise, timeoutPromise]);
        clearTimeout(timeoutId);

        const rawText = typeof response?.text === 'function' ? response.text() : response?.text;
        const generatedText = (rawText || '').trim();

        if (!generatedText) {
            const emptyErr = new Error('Empty response received from Gemini');
            emptyErr.statusCode = 502;
            emptyErr.publicMessage = 'The AI returned an empty response. Please try rephrasing your idea.';
            throw emptyErr;
        }

        return generatedText;
    } catch (error) {
        clearTimeout(timeoutId);
        console.error('[Gemini SDK Raw Error]:', error);

        if (error.publicMessage) {
            throw error;
        }

        const message = (error.message || '').toLowerCase();
        const status = error.status || error.statusCode;

        if (status === 400 && (message.includes('api key') || message.includes('invalid'))) {
            const apiErr = new Error('Invalid Gemini API key');
            apiErr.statusCode = 401;
            apiErr.publicMessage = 'Invalid Gemini API key configured on the server.';
            throw apiErr;
        }

        if (status === 404 || message.includes('not found')) {
            const modelErr = new Error(`Model not found: ${model}`);
            modelErr.statusCode = 404;
            modelErr.publicMessage = `Model "${model}" was not found. Check GEMINI_MODEL in your .env file.`;
            throw modelErr;
        }

        if (status === 429 || message.includes('quota') || message.includes('rate limit')) {
            const rateErr = new Error('Gemini quota exceeded');
            rateErr.statusCode = 429;
            rateErr.publicMessage = 'AI provider rate limit reached. Please wait a moment and try again.';
            throw rateErr;
        }

        const genericErr = new Error('Gemini provider error');
        genericErr.statusCode = 502;
        genericErr.publicMessage = 'Failed to generate prompt due to an AI service error. Please try again.';
        throw genericErr;
    }
}

module.exports = { generateEnhancedPrompt };