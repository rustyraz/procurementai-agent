FACTUREE (The Online Manufacturer) acts as a single-contractor B2B procurement platform. Instead of owning factories directly, they operate a network of 2,000+ audited manufacturing partners with over 15,000 available machines across Europe.

Clients (engineers, buyers in aerospace, medical, robotics) submit custom CAD files or engineering specs. FACTUREE’s platform uses AI-driven supplier matching to analyze material requirements (300+ metals and plastics), manufacturing processes (5-axis CNC, sheet metal laser cutting, 3D printing, injection molding), surface finishes, tolerances, and batch sizes—then matches the job with the manufacturer that has the exact open machine capacity, ISO certifications, and best pricing.

Proposed Project: "ProcureAI – Smart Manufacturing Partner & Material Assistant"
Let's build a mini AI Procurement Engine using Node.js, TypeScript, PostgreSQL, pgvector, and Docker. This simulates how FACTUREE ingests complex engineering queries and uses RAG + AI Tool Calling to select the best manufacturing process and supplier from a database.

## Data Schema (PostgreSQL + pgvector)
Create a SQL migration defining your suppliers table with both relational filters (pricing, max dimensions, ISO certs) and vector embeddings (unstructured supplier descriptions and specialty processes).

-- Enable the vector extension
CREATE EXTENSION IF NOT EXISTS vector;
-- Example
CREATE TABLE suppliers (
  id SERIAL PRIMARY KEY,
  company_name VARCHAR(255) NOT NULL,
  location VARCHAR(100) NOT NULL,
  processes TEXT[] NOT NULL,               -- e.g., ['5-axis CNC', 'Laser Cutting', 'Anodizing']
  materials TEXT[] NOT NULL,               -- e.g., ['Aluminum 7075', 'Stainless Steel 316L', 'PEEK']
  max_part_length_mm INT NOT NULL,         -- Relational metric
  iso_certified BOOLEAN DEFAULT TRUE,
  capability_description TEXT NOT NULL,
  embedding vector(1536)                   -- OpenAI / Cohere Embedding Vector
);

-- Index for fast cosine similarity vector search
CREATE INDEX ON suppliers USING hnsw (embedding vector_cosine_ops);

## Step-by-Step System Architecture
1. Supplier Ingestion & Embedding Pipeline

Write a TypeScript script (npm run seed) that reads 15 mock suppliers with varied capabilities (e.g., "Specializes in ultra-precise medical-grade titanium 5-axis CNC milling with ISO 13485 certification").

Generate 1536-dimensional embeddings using OpenAI (text-embedding-3-small) and insert them into PostgreSQL alongside structured metadata.

2. RAG & Agent Tool Execution Engine
Build an AI Agent using tool-calling (function calling) that can decide whether to run a vector semantic query or a structured SQL filter:

3. Containerized Environment (docker-compose.yml)
Run the PostgreSQL DB with pre-installed pgvector alongside your Node.js app:

4. Express API & Gemini Agent with Vector Tool Search

Build an Express server where the Gemini AI model uses tool calling to run cosine distance vector queries against PostgreSQL before generating a recommendation.