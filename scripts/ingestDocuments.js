import { readdir, readFile } from 'fs/promises'
import { join, extname } from 'path'
import { SupabaseVectorStore } from '@langchain/community/vectorstores/supabase'
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters'
import { createClient } from '@supabase/supabase-js'
import { HuggingFaceEmbeddings } from '../src/lib/index.js'

// Load environment variables from env.json
const envConfig = JSON.parse(await readFile('./config/env.json', 'utf-8'))
Object.assign(process.env, envConfig)

/**
 * Document Ingestion Script
 * Processes .txt files from the documents folder and stores them in Supabase
 */

const DOCUMENTS_DIR = './docs'
const CHUNK_SIZE = 500
const CHUNK_OVERLAP = 50

async function ingestDocuments() {
    try {
        console.log('🚀 Starting document ingestion...')

        // Initialize embeddings (same as your retriever)
        const embeddings = new HuggingFaceEmbeddings({
            model: 'intfloat/e5-large-v2'
        })

        // Initialize Supabase client
        const sbApiKey = process.env.SUPABASE_API_KEY
        const sbUrl = process.env.SUPABASE_URL_LC_CHATBOT
        const client = createClient(sbUrl, sbApiKey)

        // Initialize text splitter
        const textSplitter = new RecursiveCharacterTextSplitter({
            chunkSize: CHUNK_SIZE,
            chunkOverlap: CHUNK_OVERLAP,
        })

        // Read all files from documents directory
        const files = await readdir(DOCUMENTS_DIR)
        const textFiles = files.filter(file => 
            extname(file).toLowerCase() === '.txt' || 
            extname(file).toLowerCase() === '.md'
        )

        if (textFiles.length === 0) {
            console.log('❌ No .txt or .md files found in documents folder')
            console.log('💡 Add some .txt files to the documents folder first!')
            return
        }

        console.log(`📄 Found ${textFiles.length} file(s): ${textFiles.join(', ')}`)

        // Process each file
        for (const filename of textFiles) {
            console.log(`\n📖 Processing: ${filename}`)
            
            const filePath = join(DOCUMENTS_DIR, filename)
            const content = await readFile(filePath, 'utf-8')
            
            if (!content.trim()) {
                console.log(`⚠️  Skipping empty file: ${filename}`)
                continue
            }

            // Split the document into chunks
            const docs = await textSplitter.createDocuments([content], [{
                source: filename,
                filename: filename
            }])

            console.log(`✂️  Split into ${docs.length} chunks`)

            // Create vector store and add documents
            const vectorStore = new SupabaseVectorStore(embeddings, {
                client,
                tableName: 'documents',
                queryName: 'match_documents'
            })

            // Add documents to vector store
            console.log('💾 Storing in Supabase...')
            await vectorStore.addDocuments(docs)
            
            console.log(`✅ Successfully processed: ${filename}`)
        }

        console.log('\n🎉 Document ingestion completed!')
        console.log('🤖 Your chatbot is now ready with the new knowledge!')

    } catch (error) {
        console.error('❌ Error during ingestion:', error)
        process.exit(1)
    }
}

// Run the ingestion
ingestDocuments()
