import { setupGeminiChain } from './lib/index.js'
import { formatConvHistory } from './utils/formatConvHistory.js'

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('form')
    const userInput = document.getElementById('user-input')
    
    if (!form) {
        return
    }
    
    if (!userInput) {
        return
    }
    
    form.addEventListener('submit', (e) => {
        e.preventDefault()
        progressConversation()
    })
})

// Get API key from environment variables (Vite automatically injects VITE_ prefixed vars)
const googleApiKey = import.meta.env.VITE_GOOGLE_AI_STUDIO_API_KEY

// Check if API key is available
if (!googleApiKey) {
    alert('Google AI Studio API key not found. Please check your .env file.')
    throw new Error('Missing VITE_GOOGLE_AI_STUDIO_API_KEY environment variable')
}

// Initialize LLM Chain
const { llm, chain } = setupGeminiChain(googleApiKey, {
    modelName: 'gemini-1.5-flash',  // Google's free tier model - fast and generous limits
})

const convHistory = []

// Generic greetings and responses
const genericResponses = {
    greetings: [
        'hi', 'hello', 'hey', 'hii', 'hiii', 'hiiii', 'helloo', 'hellooo',
        'good morning', 'good afternoon', 'good evening', 'good night',
        'morning', 'afternoon', 'evening', 'night',
        'greetings', 'salutations', 'yo', 'sup', 'howdy'
    ],
    pleasantries: [
        'how are you', 'how are you doing', 'how do you do', 'whats up', "what's up",
        'how is it going', 'how are things', 'how have you been', 'how are you today',
        'are you okay', 'are you well', 'how are you feeling'
    ],
    gratitude: [
        'thank you', 'thanks', 'thank u', 'thankyou', 'thx', 'ty', 'appreciate it',
        'thanks a lot', 'thank you so much', 'much appreciated', 'cheers'
    ],
    farewell: [
        'bye', 'goodbye', 'see you', 'see ya', 'later', 'catch you later',
        'have a good day', 'have a nice day', 'take care', 'until next time'
    ],
    responses: {
        greetings: [
            "Hello! 👋 I'm your AI Knowledge Assistant. I'm here to help you with any questions about the documents in my knowledge base.",
            "Hi there! 😊 Great to see you! I can help you understand complex topics or find specific information from my knowledge base.",
            "Hello! 🤖 I'm ready to assist you with any questions you have about the documentation I've learned from.",
            "Hey! 👋 Welcome! I'm your intelligent assistant, ready to help you explore and understand information from my knowledge base."
        ],
        pleasantries: [
            "I'm doing great, thank you for asking! 😊 I'm here and ready to help you with any questions about my knowledge base.",
            "I'm fantastic! 🌟 Always excited to help users like you find the information they need. What can I assist you with today?",
            "I'm doing wonderful! 🤖 I'm functioning perfectly and ready to help you explore my knowledge base. How can I assist you?",
            "I'm excellent, thanks! 😊 I'm here to help you understand complex topics or find specific information. What would you like to know?"
        ],
        gratitude: [
            "You're very welcome! 😊 I'm always happy to help. Feel free to ask me anything else about my knowledge base!",
            "My pleasure! 🌟 That's what I'm here for. If you have any more questions, just let me know!",
            "You're welcome! 🤖 I'm glad I could assist you. Don't hesitate to ask if you need more help!",
            "Happy to help! 😊 If you have any other questions about the topics in my knowledge base, I'm here for you!"
        ],
        farewell: [
            "Goodbye! 👋 It was great helping you today. Come back anytime you have questions!",
            "See you later! 😊 Thanks for chatting with me. I'll be here whenever you need assistance!",
            "Take care! 🌟 Feel free to return anytime you want to explore my knowledge base further!",
            "Bye for now! 🤖 I enjoyed our conversation. Looking forward to helping you again soon!"
        ]
    }
}

// Function to check if question is generic
function isGenericQuestion(question) {
    const lowerQuestion = question.toLowerCase().trim()
    
    // Check for exact greetings
    if (genericResponses.greetings.includes(lowerQuestion)) {
        return 'greetings'
    }
    
    // Check for pleasantries
    if (genericResponses.pleasantries.some(phrase => lowerQuestion.includes(phrase))) {
        return 'pleasantries'
    }
    
    // Check for gratitude
    if (genericResponses.gratitude.some(phrase => lowerQuestion.includes(phrase))) {
        return 'gratitude'
    }
    
    // Check for farewell
    if (genericResponses.farewell.some(phrase => lowerQuestion.includes(phrase))) {
        return 'farewell'
    }
    
    // Check for very short questions (likely generic)
    if (lowerQuestion.length <= 15 && (
        lowerQuestion.includes('hi') || 
        lowerQuestion.includes('hello') || 
        lowerQuestion.includes('hey') ||
        lowerQuestion.includes('good')
    )) {
        return 'greetings'
    }
    
    // Check for simple acknowledgments
    if (lowerQuestion === 'ok' || lowerQuestion === 'okay') {
        return 'greetings'
    }
    
    return false
}

// Function to get random response
function getRandomResponse(type) {
    const responses = genericResponses.responses[type]
    if (!responses || !Array.isArray(responses) || responses.length === 0) {
        // Fallback to a basic greeting
        return "Hello! 👋 I'm here to help you with any questions about my knowledge base."
    }
    return responses[Math.floor(Math.random() * responses.length)]
}

async function progressConversation() {
    try {
        const userInput = document.getElementById('user-input')
        const chatbotConversation = document.getElementById('chatbot-conversation-container')
        
        if (!userInput || !chatbotConversation) {
            return
        }
        
        const question = userInput.value.trim()
        
        if (!question) {
            return // Don't process empty questions
        }
        
        userInput.value = ''

        // Remove welcome message if it exists
        const welcomeMessage = document.querySelector('.welcome-message')
        if (welcomeMessage) {
            welcomeMessage.remove()
        }

        // add human message
        const newHumanSpeechBubble = document.createElement('div')
        newHumanSpeechBubble.classList.add('speech', 'speech-human')
        newHumanSpeechBubble.textContent = question
        chatbotConversation.appendChild(newHumanSpeechBubble)
        
        // Smooth scroll to bottom
        setTimeout(() => {
            chatbotConversation.scrollTop = chatbotConversation.scrollHeight
        }, 50)
        
        // Add loading message
        const loadingMessage = document.createElement('div')
        loadingMessage.classList.add('speech', 'speech-ai')
        loadingMessage.textContent = 'Thinking...'
        chatbotConversation.appendChild(loadingMessage)
        
        // Smooth scroll to bottom
        setTimeout(() => {
            chatbotConversation.scrollTop = chatbotConversation.scrollHeight
        }, 50)
        
        try {
            // Check if question is generic first
            const questionType = isGenericQuestion(question)
            let response
            
            if (questionType) {
                // Handle generic question directly - no database search needed
                response = getRandomResponse(questionType)
                
                // Add small delay to simulate thinking (for better UX)
                await new Promise(resolve => setTimeout(resolve, 500))
            } else {
                // Use RAG pipeline for knowledge-based questions
                response = await chain.invoke({
                    question: question,
                    conv_history: formatConvHistory(convHistory)
                })
            }
            
            // Remove loading message
            chatbotConversation.removeChild(loadingMessage)
            
            convHistory.push(question)
            convHistory.push(response)

            // add AI message
            const newAiSpeechBubble = document.createElement('div')
            newAiSpeechBubble.classList.add('speech', 'speech-ai')
            newAiSpeechBubble.textContent = response
            chatbotConversation.appendChild(newAiSpeechBubble)
            
            // Smooth scroll to bottom
            setTimeout(() => {
                chatbotConversation.scrollTop = chatbotConversation.scrollHeight
            }, 50)
            
        } catch (apiError) {
            
            // Remove loading message
            if (loadingMessage.parentNode) {
                chatbotConversation.removeChild(loadingMessage)
            }
            
            // Add error message
            const errorMessage = document.createElement('div')
            errorMessage.classList.add('speech', 'speech-ai')
            errorMessage.textContent = 'Sorry, I encountered an error. Please try again. Error: ' + apiError.message
            chatbotConversation.appendChild(errorMessage)
            chatbotConversation.scrollTop = chatbotConversation.scrollHeight
        }
        
    } catch (error) {
        
        const chatbotConversation = document.getElementById('chatbot-conversation-container')
        if (chatbotConversation) {
            const errorMessage = document.createElement('div')
            errorMessage.classList.add('speech', 'speech-ai')
            errorMessage.textContent = 'Sorry, I encountered an error. Please check the console for details.'
            chatbotConversation.appendChild(errorMessage)
            chatbotConversation.scrollTop = chatbotConversation.scrollHeight
        }
    }
}