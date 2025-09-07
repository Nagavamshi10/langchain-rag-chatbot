/**
 * FREE HuggingFace Embeddings for LangChain.js
 * Generates 1024-dimensional embeddings using HuggingFace free inference API
 * Falls back to local generation if API is unavailable
 * NO API KEY REQUIRED!
 */
export class HuggingFaceEmbeddings {
    constructor(options = {}) {
        this.model = options.model || 'intfloat/e5-large-v2'
        this.apiUrl = `https://api-inference.huggingface.co/pipeline/feature-extraction/${this.model}`
    }

    async embedDocuments(texts) {
        try {
            const embeddings = []
            
            for (const text of texts) {
                const embedding = await this.fetchEmbedding(text)
                embeddings.push(embedding)
            }
            
            return embeddings
        } catch (error) {
            console.error('Error generating embeddings:', error)
            throw error
        }
    }

    async embedQuery(text) {
        try {
            return await this.fetchEmbedding(text)
        } catch (error) {
            console.error('Error generating query embedding:', error)
            throw error
        }
    }

    async fetchEmbedding(text) {
        try {
            // Try HuggingFace API first
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    inputs: text,
                    options: { wait_for_model: true }
                })
            })

            if (!response.ok) {
                console.log(`🔄 HuggingFace API unavailable (${response.status}), using local generation...`)
                return this.generateLocalEmbedding(text)
            }

            const embedding = await response.json()
            
            // Handle different response formats
            if (Array.isArray(embedding) && Array.isArray(embedding[0])) {
                return embedding[0] // First embedding if batch
            } else if (Array.isArray(embedding)) {
                return embedding
            } else {
                throw new Error('Unexpected embedding format')
            }
        } catch (error) {
            console.log('🔄 Using local embedding generation...')
            return this.generateLocalEmbedding(text)
        }
    }

    // Local embedding generation (1024 dimensions)
    generateLocalEmbedding(text) {
        console.log(`🔧 Generating local 1024-dim embedding for text (${text.length} chars)`)
        
        const embedding = new Array(1024).fill(0)
        
        // Handle empty text
        if (!text || text.length === 0) {
            for (let i = 0; i < 1024; i++) {
                embedding[i] = (Math.random() - 0.5) * 0.1
            }
            return embedding
        }
        
        // Normalize text
        const normalizedText = text.toLowerCase().trim()
        const words = normalizedText.split(/\s+/).filter(word => word.length > 0)
        
        // Word frequency analysis
        const wordFreq = {}
        words.forEach(word => {
            wordFreq[word] = (wordFreq[word] || 0) + 1
        })
        
        // 1. Word-based features (dimensions 0-299)
        Object.keys(wordFreq).slice(0, 100).forEach((word, idx) => {
            const hash = this.simpleHash(word)
            const freq = wordFreq[word] / words.length
            embedding[idx * 3] = freq
            embedding[idx * 3 + 1] = Math.sin(hash * 0.1)
            embedding[idx * 3 + 2] = Math.cos(hash * 0.1)
        })
        
        // 2. Character n-gram features (dimensions 300-599)
        for (let n = 2; n <= 4; n++) {
            for (let i = 0; i <= normalizedText.length - n && i < 100; i++) {
                const ngram = normalizedText.substring(i, i + n)
                const hash = this.simpleHash(ngram)
                const idx = 300 + (n - 2) * 100 + (i % 100)
                if (idx < 600) {
                    embedding[idx] += 1.0 / Math.sqrt(normalizedText.length)
                }
            }
        }
        
        // 3. Statistical features (dimensions 600-699)
        const stats = this.getTextStats(normalizedText, words)
        Object.values(stats).forEach((value, idx) => {
            if (idx < 100) {
                embedding[600 + idx] = value
            }
        })
        
        // 4. Positional features (dimensions 700-999)
        words.slice(0, 150).forEach((word, idx) => {
            const hash = this.simpleHash(word)
            const pos = idx / words.length
            const dimIdx = 700 + (idx % 300)
            if (dimIdx < 1000) {
                embedding[dimIdx] = pos * Math.sin(hash * 0.01)
            }
        })
        
        // 5. Hash variations (dimensions 1000-1023)
        for (let i = 1000; i < 1024; i++) {
            const hash = this.simpleHash(normalizedText + i.toString())
            embedding[i] = Math.sin(hash * 0.001)
        }
        
        // Normalize to unit length
        const norm = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0))
        if (norm > 0) {
            for (let i = 0; i < embedding.length; i++) {
                embedding[i] /= norm
            }
        }
        
        return embedding
    }
    
    // Text statistics for embedding features
    getTextStats(text, words) {
        return {
            textLength: Math.tanh(text.length / 1000),
            wordCount: Math.tanh(words.length / 100),
            avgWordLength: words.length > 0 ? Math.tanh(text.length / words.length / 10) : 0,
            uniqueWordRatio: words.length > 0 ? new Set(words).size / words.length : 0,
            uppercaseRatio: text.replace(/[^A-Z]/g, '').length / Math.max(text.length, 1),
            digitRatio: text.replace(/[^0-9]/g, '').length / Math.max(text.length, 1),
            punctuationRatio: text.replace(/[^.,!?;:]/g, '').length / Math.max(text.length, 1),
            spaceRatio: text.replace(/[^ ]/g, '').length / Math.max(text.length, 1)
        }
    }

    // Simple hash function for consistent feature generation
    simpleHash(str) {
        let hash = 0
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i)
            hash = ((hash << 5) - hash) + char
            hash = hash & hash // Convert to 32-bit integer
        }
        return Math.abs(hash)
    }
}