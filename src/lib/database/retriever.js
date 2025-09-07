import { SupabaseVectorStore } from '@langchain/community/vectorstores/supabase'
import { createClient } from '@supabase/supabase-js'
import { HuggingFaceEmbeddings } from '../embeddings/huggingfaceEmbeddings.js'

// Using FREE HuggingFace embeddings (NO API KEY NEEDED!)
// Generates 1024 dimensions - make sure your Supabase is configured for 1024 dimensions
const embeddings = new HuggingFaceEmbeddings({
    model: 'intfloat/e5-large-v2' // 1024 dimensions
})

// Get credentials from environment variables (Vite automatically injects VITE_ prefixed vars)
const sbApiKey = import.meta.env.VITE_SUPABASE_API_KEY
const sbUrl = import.meta.env.VITE_SUPABASE_URL_LC_CHATBOT

// Check if credentials are available
if (!sbApiKey || !sbUrl) {
    throw new Error('Missing Supabase credentials. Please check your .env file for VITE_SUPABASE_API_KEY and VITE_SUPABASE_URL_LC_CHATBOT')
}

const client = createClient(sbUrl, sbApiKey)

const vectorStore = new SupabaseVectorStore(embeddings, {
    client,
    tableName: 'documents',
    queryName: 'match_documents'
})

const retriever = vectorStore.asRetriever()

export { retriever }