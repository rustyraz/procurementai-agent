import { Pool } from "pg";

export const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

export async function initDB() {
    const client = await pool.connect();
    try {
        await client.query('CREATE EXTENSION IF NOT EXISTS vector;');

        await client.query(`
            CREATE TABLE IF NOT EXISTS suppliers (
                id SERIAL PRIMARY KEY,
                company_name VARCHAR(255) NOT NULL,
                location VARCHAR(100) NOT NULL,
                processes TEXT[] NOT NULL,
                materials TEXT[] NOT NULL,
                max_part_length_mm INT NOT NULL,
                iso_certified BOOLEAN DEFAULT TRUE,
                capability_description TEXT NOT NULL,
                embedding vector(3072)
            );
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS suppliers_embedding_idx 
            ON suppliers USING hnsw (embedding vector_cosine_ops);
        `);

        console.log('Database and pgvector schema initialized successfully');
    } catch (error) {
        console.log('Failed to initialize database schema:', error);
    } finally {
        client.release();
    }
}