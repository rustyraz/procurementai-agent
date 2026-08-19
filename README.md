# procumentai

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.3.14. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.

## Drop the container
```
docker compose down -v
```

## Build the container app
```
docker compose up -d --build
```

## Seed the DB
```
docker compose exec app bun run seed
```


