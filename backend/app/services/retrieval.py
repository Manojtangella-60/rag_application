import re
from collections import Counter

from app.models.document_chunk import DocumentChunk

_STOP_WORDS = {
    "about",
    "after",
    "all",
    "and",
    "are",
    "can",
    "for",
    "from",
    "how",
    "into",
    "its",
    "our",
    "that",
    "the",
    "their",
    "there",
    "this",
    "what",
    "when",
    "where",
    "which",
    "who",
    "why",
    "with",
    "you",
    "your",
}


def retrieve_chunks(
    question: str,
    chunks: list[DocumentChunk],
    limit: int = 5,
) -> list[DocumentChunk]:
    terms = {
        term
        for term in re.findall(r"[a-z0-9]{2,}", question.casefold())
        if term not in _STOP_WORDS
    }
    if not terms:
        return chunks[:limit]

    scored = []
    for chunk in chunks:
        word_counts = Counter(re.findall(r"[a-z0-9]{2,}", chunk.content.casefold()))
        score = sum(min(word_counts[term], 3) for term in terms)
        if score:
            scored.append((score, chunk.chunk_index, chunk))

    if not scored:
        return chunks[:limit]
    scored.sort(key=lambda result: (-result[0], result[1]))
    return [chunk for _, _, chunk in scored[:limit]]
