"""
Duplicate Detection — sentence-embedding similarity
Checks whether a new report's description is semantically similar
to any nearby reports (pre-filtered by geo-radius in the Next.js route).
"""
import logging
import asyncio
from pathlib import Path

import numpy as np

logger = logging.getLogger("civicmind.duplicate")

SIMILARITY_THRESHOLD = 0.78  # Cosine similarity cutoff for "duplicate"


class DuplicateChecker:
    def __init__(self):
        self.encoder = None
        self.loaded  = False
        self._load_model()

    def _load_model(self):
        try:
            from sentence_transformers import SentenceTransformer
            # 'all-MiniLM-L6-v2' is small (80MB), fast, and good for short sentences
            self.encoder = SentenceTransformer("all-MiniLM-L6-v2")
            self.loaded  = True
            logger.info("Loaded sentence-transformer: all-MiniLM-L6-v2")
        except Exception as e:
            logger.error(f"Failed to load sentence-transformer: {e}")

    async def check(
        self,
        description: str,
        category:    str,
        nearby_ids:  list[str],
    ) -> dict:
        """
        Compares the new report against nearby report descriptions.
        Fetches descriptions from Supabase, encodes, and computes cosine similarity.

        NOTE: In production, cache embeddings on the report record
              (e.g., a VECTOR column via pgvector) to avoid re-encoding every time.

        Returns:
          { is_duplicate: bool, duplicate_of: str|None, similarity: float|None }
        """
        if not self.loaded or not description.strip() or not nearby_ids:
            return {"is_duplicate": False}

        # Fetch nearby descriptions from Supabase
        nearby_descriptions = await self._fetch_descriptions(nearby_ids)
        if not nearby_descriptions:
            return {"is_duplicate": False}

        try:
            # Encode in executor to avoid blocking
            loop = asyncio.get_event_loop()

            all_texts = [description] + [d["description"] for d in nearby_descriptions]
            embeddings = await loop.run_in_executor(
                None, lambda: self.encoder.encode(all_texts, normalize_embeddings=True)
            )

            query_emb   = embeddings[0]
            corpus_embs = embeddings[1:]

            # Cosine similarity (embeddings are L2-normalized → dot product = cosine)
            similarities = corpus_embs @ query_emb

            best_idx  = int(np.argmax(similarities))
            best_sim  = float(similarities[best_idx])

            if best_sim >= SIMILARITY_THRESHOLD:
                dup_id = nearby_descriptions[best_idx]["id"]
                logger.info(f"Duplicate detected: similarity={best_sim:.3f} → {dup_id}")
                return {
                    "is_duplicate": True,
                    "duplicate_of": dup_id,
                    "similarity":   round(best_sim, 4),
                }

            return {"is_duplicate": False, "similarity": round(best_sim, 4)}

        except Exception as e:
            logger.error(f"Similarity check failed: {e}")
            return {"is_duplicate": False}

    async def _fetch_descriptions(self, report_ids: list[str]) -> list[dict]:
        """Fetch report descriptions from SQLite for the given IDs."""
        import sqlite3
        from pathlib import Path
        try:
            db_path = Path(__file__).parent.parent.parent.parent / "database" / "civicmind.db"
            if not db_path.exists():
                logger.error(f"SQLite DB not found at {db_path}")
                return []
            
            conn = sqlite3.connect(str(db_path))
            cursor = conn.cursor()
            
            placeholders = ",".join("?" for _ in report_ids)
            query = f"SELECT id, description FROM reports WHERE id IN ({placeholders})"
            cursor.execute(query, report_ids)
            rows = cursor.fetchall()
            conn.close()
            
            return [{"id": r[0], "description": r[1]} for r in rows if r[1]]
        except Exception as e:
            logger.error(f"Failed to fetch descriptions from SQLite: {e}")
            return []
