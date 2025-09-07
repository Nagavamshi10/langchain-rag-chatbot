import { ChatGoogleGenerativeAI } from "@langchain/google-genai"
import { PromptTemplate } from "@langchain/core/prompts"
import { StringOutputParser } from "@langchain/core/output_parsers"
import { RunnablePassthrough, RunnableSequence } from "@langchain/core/runnables"
import { retriever } from '../database/retriever.js'
import { combineDocuments } from '../../utils/combineDocuments.js'

/**
 * Google Gemini LLM Chain Configuration
 * Handles AI model initialization, prompts, and chain orchestration
 */

// LLM Model Configuration
export function createGeminiModel(apiKey, options = {}) {
    return new ChatGoogleGenerativeAI({ 
        apiKey: apiKey,
        modelName: options.modelName || 'gemini-1.5-flash',
    })
}

// Prompt Templates
const standaloneQuestionTemplate = `Given some conversation history (if any) and a question, convert the question to a standalone question. 
conversation history: {conv_history}
question: {question} 
standalone question:`

const answerTemplate = `You are a helpful and enthusiastic support bot who can answer a given question about LangChain and Your code based on the context provided and the conversation history. Try to find the answer in the context. If the answer is not given in the context, find the answer in the conversation history if possible. If you really don't know the answer, say "I'm sorry, I don't know the answer to that." And direct the questioner to email battuvamshi08@gmail.com. Don't try to make up an answer. Always speak as if you were chatting to a friend.
context: {context}
conversation history: {conv_history}
question: {question}
answer: `

// Create LLM Chain
export function createLLMChain(llm) {
    const standaloneQuestionPrompt = PromptTemplate.fromTemplate(standaloneQuestionTemplate)
    const answerPrompt = PromptTemplate.fromTemplate(answerTemplate)

    const standaloneQuestionChain = standaloneQuestionPrompt
        .pipe(llm)
        .pipe(new StringOutputParser())

    const retrieverChain = RunnableSequence.from([
        prevResult => prevResult.standalone_question,
        retriever,
        combineDocuments
    ])

    const answerChain = answerPrompt
        .pipe(llm)
        .pipe(new StringOutputParser())

    const chain = RunnableSequence.from([
        {
            standalone_question: standaloneQuestionChain,
            original_input: new RunnablePassthrough()
        },
        {
            context: retrieverChain,
            question: ({ original_input }) => original_input.question,
            conv_history: ({ original_input }) => original_input.conv_history
        },
        answerChain
    ])

    return chain
}

// Complete LLM Setup (convenience function)
export function setupGeminiChain(apiKey, options = {}) {
    const llm = createGeminiModel(apiKey, options)
    const chain = createLLMChain(llm)
    return { llm, chain }
}
