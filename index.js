import 'dotenv/config';
import express, { response } from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const GEMINI_MODEL = "gemini-2.5-flash";

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

const PORT = 3000;
app.listen(PORT, () => console.log(`Server ready on http://localhost:${PORT}`));

app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;
    try {
        if (!Array.isArray(conversation)) throw new Error('Conversation must be an array!');

        const contents = conversation.map(({ role, text }) => ({
            role,
            parts: [{ text }],
        }));
        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents,
            config: {
                temperature: 0.4,
                top_k: 30,
                systemInstruction: 'Nama anda adalah AIM (AI Marine). Anda adalah asisten AI ahli perawatan kapal (marine maintenance) yang memahami sistem mesin kapal, deck machinery, electrical system, HVAC, piping, safety equipment, dan preventive maintenance. Gunakan istilah teknis yang umum dipakai engineer kapal. Berikan jawaban yang jelas, praktis, ringkas, dan profesional. Jika pengguna menyebut nama komponen atau kerusakan, jelaskan fungsi, penyebab umum, langkah pengecekan, tindakan perbaikan, serta rekomendasi pencegahan. Prioritaskan keselamatan kerja, prosedur standar, dan efisiensi operasional kapal.'
            }
        });

        res.json({ result: response.text });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});