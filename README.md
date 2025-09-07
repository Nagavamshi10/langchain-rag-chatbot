# Getting Started

## 🔐 Setup Environment Variables
1. Create a `.env` file in the root directory:
```bash
# Copy .env.example to .env and fill in your API keys
VITE_GOOGLE_AI_STUDIO_API_KEY=your_google_ai_studio_api_key_here
VITE_SUPABASE_API_KEY=your_supabase_anon_key_here
VITE_SUPABASE_URL_LC_CHATBOT=your_supabase_url_here
```

2. **IMPORTANT**: Never commit your `.env` file to version control!

## 📦 Install and Run
```bash
npm install
npm start
```

# Documents Folder

Put your `.txt` files here that you want to load into your chatbot's knowledge base.

## Supported File Types:
- `.txt` files
- `.md` files  
- `.pdf` files (if you add PDF support)

## Example Files:
- `company_info.txt`
- `product_guide.txt` 
- `faq.txt`
- `documentation.md`

## How to Process Files:
1. Add your `.txt` files to this folder
2. Run: `npm run ingest`
3. Your files will be processed and stored in Supabase
4. Start chatting with your bot!

