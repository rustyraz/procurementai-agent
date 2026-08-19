import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { initDB, pool } from './db';

const app = express();
app.use(express.json());

// Run DB set app on server
initDB();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Define the vector search function tool for Gemini
async function searchVectorSuppliers(userQuery: string) {
    const embeddingRes = await ai.models.embedContent({
        model: 'gemini-embedding-001',
        contents: userQuery
    });

    const vectorArray = embeddingRes.embeddings?.[0]?.values;

    if (!vectorArray || vectorArray?.length === 0) {
        console.error('Failed to generate query embedding for query:', userQuery);
        return [];
    }

    const vectorString = JSON.stringify(vectorArray);

    const { rows } = await pool.query(
        `SELECT company_name, location, processes, materials, capability_description,
            1 - (embedding <=> $1::vector) AS similarity_score 
        FROM suppliers
        WHERE 1 - (embedding <=> $1::vector) > 0.4
        ORDER BY similarity_score DESC 
        LIMIT 3`,
        [vectorString]
    );
    console.log('Matched suppliers from DB:', rows);
    return rows;
}

app.post('/api/procure', async(req, res) => {
    const { prompt } = req.body;

    try {
        // Let Gemini 3.6 Flash reason with tool-calling capabilities
        const chat = ai.chats.create({
            model: 'gemini-3.6-flash',
            config: {
                systemInstruction: 'You are Future Procurement AI. Match engineering requests to vetted partners by querying the database using vector search.',
                tools:[{
                    functionDeclarations: [{
                        name: 'searchVectorSuppliers',
                        description: 'Performs semantic vector search across manufacturing suppliers using material specs, processes, or quality requirements.',
                        parameters: {
                            type: Type.OBJECT,
                            properties: { userQuery: { type: Type.STRING, description: 'Engineering requirement text' } },
                            required: ['userQuery']
                        }
                    }]
                }]
            }
        });

        const response = await chat.sendMessage({ message: prompt });

        // check if Gemini requested function execution
        const functionCall = response.functionCalls?.[0];
        if (functionCall && functionCall.name === 'searchVectorSuppliers') {
            const suppliers = await searchVectorSuppliers(functionCall.args?.userQuery as string);
            const finalResponse = await chat.sendMessage({
                message: {
                    functionResponse: { name: 'searchVectorSuppliers', response: { suppliers } }
                }
            });
            return res.json({ result: finalResponse.text, matches: suppliers });
        }

        res.json({ result: response.text });
    } catch (error) {
        console.error('API Execution Error:', error);
        res.status(500).json({ error: 'Failed to process procurement query' });
    }

    
});

app.get('/', (req, res) =>{
    res.send('Welcome to ProcumentAI');
})

app.get('/health', (req, res) => {
    res.json({ status: 'Up and running.' });
});

app.listen(3000, () => console.log('ProcurementAI API is running on port 3000'));
