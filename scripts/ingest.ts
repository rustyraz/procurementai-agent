import { GoogleGenAI } from '@google/genai';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type Supplier = {
    company_name: string;
    location: string;
    processes: string[];
    materials: string[];
    max_parts_length_mm: number;
    iso_certified: boolean;
    capability_description: string;
};

export const sampleSuppliers: Supplier[] = [
  {
    company_name: 'PrecisionCNC Berlin GmbH',
    location: 'Berlin, Germany',
    processes: ['Milling', 'Anodizing', '5-Axis CNC'],
    materials: ['Aluminum 7075', 'Stainless Steel 316L'],
    max_parts_length_mm: 1200,
    iso_certified: true,
    capability_description: 'High-precision aerospace component milling specializing in lightweight structural parts with hard anodizing surface finish.'
  },
  {
    company_name: 'Stuttgart MetalFab Solutions',
    location: 'Stuttgart, Germany',
    processes: ['Laser Cutting', 'Bending', 'Welding', 'Powder Coating'],
    materials: ['Stainless Steel 304', 'Mild Steel S235', 'Aluminum 6061'],
    max_parts_length_mm: 3000,
    iso_certified: true,
    capability_description: 'Industrial sheet metal fabrication equipped with fiber laser cutting and multi-axis CNC press brakes for heavy enclosures and machine guards.'
  },
  {
    company_name: 'Rhein-Main Additive GmbH',
    location: 'Frankfurt, Germany',
    processes: ['Selective Laser Melting (SLM)', 'Direct Metal Laser Sintering (DMLS)', 'Polishing'],
    materials: ['Titanium Ti6Al4V', 'Inconel 718', 'Tool Steel 1.2709'],
    max_parts_length_mm: 400,
    iso_certified: true,
    capability_description: 'Metal additive manufacturing for complex internal cooling channels, lightweight topological optimized structures, and rapid prototyping.'
  },
  {
    company_name: 'Bavaria Heavy Machining Center',
    location: 'Munich, Germany',
    processes: ['Large Format CNC Milling', 'Boring', 'Deep Hole Drilling'],
    materials: ['Structural Steel S355', 'Cast Iron GGG40', 'Structural Steel S690'],
    max_parts_length_mm: 6000,
    iso_certified: false,
    capability_description: 'Heavy industrial machining specializing in large structural frames, turbine housings, and heavy machinery chassis components.'
  },
  {
    company_name: 'Saxony Precision Turning Hub',
    location: 'Dresden, Germany',
    processes: ['Swiss Turning', 'CNC Turning', 'Thread Rolling', 'Passivation'],
    materials: ['Brass CW614N', 'Stainless Steel 303', 'PEEK', 'POM (Acetal)'],
    max_parts_length_mm: 300,
    iso_certified: true,
    capability_description: 'High-volume high-precision small diameter turning for medical devices, connectors, and fluid power valves with micron-level tolerances.'
  },
  {
    company_name: 'Ruhr Valley Plastics & Tooling',
    location: 'Dortmund, Germany',
    processes: ['Injection Molding', 'CNC Milling', 'EDM Wire Cutting'],
    materials: ['ABS', 'Polycarbonate (PC)', 'Polyamide (PA66-GF30)', 'Tool Steel P20'],
    max_parts_length_mm: 800,
    iso_certified: true,
    capability_description: 'Contract plastic injection molding and rapid aluminum toolmaking for automotive interior components and electronic housings.'
  }
];

async function seed() {
    for (const supplier of sampleSuppliers) {
        // Generate embedding using Gemini API
        const response = await ai.models.embedContent({
            model: 'gemini-embedding-001',
            contents: `${supplier.company_name} ${supplier.capability_description}, Location: ${supplier.location}, Materials: ${supplier.materials.join(', ')}`,
        });

        const vectorArray = response.embeddings?.[0]?.values;

        if (!vectorArray || vectorArray.length === 0) {
            console.error(`Failed to generate embedding for ${supplier.company_name}`);
            continue;
        }

        // 3. Convert float array to JSON string for PostgreSQL vector insertion
        const vectorSqlString = JSON.stringify(vectorArray);

        await pool.query(
            `INSERT INTO suppliers(company_name, location, processes, materials, max_part_length_mm, iso_certified, capability_description, embedding)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8:: vector)`,
            [
                supplier.company_name,
                supplier.location,
                supplier.processes,
                supplier.materials,
                supplier.max_parts_length_mm,
                supplier.iso_certified,
                supplier.capability_description,
                vectorSqlString
            ]
        );
    }
    console.log('Ingestion complete');
    process.exit(0);
}

seed();