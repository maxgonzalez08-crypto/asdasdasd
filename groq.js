// Groq client for Vercel - calls serverless function that uses environment variables

class GroqClient {
    constructor() {
        this.baseURL = window.location.origin;
        this.isAvailable = null;
        console.log('Groq client initialized for Vercel serverless functions');
        this.checkAvailability();
    }

    async checkAvailability() {
        try {
            // Test the serverless function endpoint
            const response = await fetch(`${this.baseURL}/api/ask-ai`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ question: 'test' })
            });
            
            // If we get any response (not 404), the endpoint exists
            this.isAvailable = response.status !== 404;
            
            if (this.isAvailable) {
                console.log('AI service is available via Vercel serverless function');
            } else {
                console.warn('AI service is not available - serverless function not found');
            }
        } catch (error) {
            console.error('Failed to check AI service availability:', error);
            this.isAvailable = false;
        }
        
        return this.isAvailable;
    }

    async isConfigured() {
        if (this.isAvailable === null) {
            await this.checkAvailability();
        }
        return this.isAvailable === true;
    }

    setApiKey(apiKey) {
        console.log('API key is managed via Vercel environment variables');
    }

    async chat(messages, options = {}) {
        try {
            // Extract the user question from messages array
            const userMessage = messages.find(msg => msg.role === 'user');
            if (!userMessage) {
                throw new Error('No user message found in the request');
            }

            console.log('Calling Vercel serverless function...');
            
            const response = await fetch(`${this.baseURL}/api/ask-ai`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    question: userMessage.content
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                
                // Handle specific HTTP status codes
                switch (response.status) {
                    case 400:
                        throw new Error(errorData.error || 'Invalid question format');
                    case 401:
                        throw new Error('AI service authentication failed. Please check your API key.');
                    case 429:
                        throw new Error('Too many requests. Please wait a moment and try again.');
                    case 503:
                        throw new Error('AI service is not configured. Please add GROQ_API_KEY to Vercel environment variables.');
                    default:
                        throw new Error(errorData.error || `AI service error (${response.status})`);
                }
            }

            const data = await response.json();
            
            if (!data.answer) {
                throw new Error('Invalid response from AI service');
            }

            console.log('AI Response received successfully from Vercel serverless function');
            return data.answer;

        } catch (error) {
            console.error('Vercel serverless AI service error:', error);
            
            // Check if it's a network error
            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                throw new Error('Unable to connect to AI service. Please check your connection.');
            }
            
            // Re-throw other errors as they already have user-friendly messages
            throw error;
        }
    }

    // Simplified method for direct question/answer
    async askAI(question) {
        try {
            console.log('Asking AI question via Vercel...');
            
            const response = await fetch(`${this.baseURL}/api/ask-ai`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ question })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `Serverless function error (${response.status})`);
            }

            const data = await response.json();
            return data.answer;

        } catch (error) {
            console.error('AI service error:', error);
            
            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                throw new Error('Unable to connect to AI service. Please check your connection.');
            }
            
            throw error;
        }
    }

    promptForApiKey() {
        console.log('API key is managed via Vercel environment variables');
        return true;
    }
}

// Create and export a singleton instance
export const groqClient = new GroqClient();