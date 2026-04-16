import logging
from typing import Dict, Any, Optional
from app.services.llm.llm_client import llm_client
from app.services.vector.retrieval_service import retrieval_service

logger = logging.getLogger(__name__)

INSUFFICIENT = "insufficient legal authority"


# ─── RETRIEVAL AGENT ─────────────────────────────────────────────────────────

class RetrievalAgent:
    """Fetches relevant legal context from the vector store."""

    def run(self, query: str, tenant_id: str) -> Dict[str, Any]:
        results = retrieval_service.search_similar(query, top_k=5, tenant_id=tenant_id)
        context = retrieval_service.build_context(results)
        citations = retrieval_service.get_citations(results)
        return {
            "context": context,
            "citations": citations,
            "sources": results,
            "found": len(results) > 0,
        }


# ─── ARGUMENT AGENT ──────────────────────────────────────────────────────────

class ArgumentAgent:
    """Generates IRAC-structured legal arguments from retrieved context."""

    SYSTEM = """You are a senior appellate attorney with 20+ years of experience.
You analyze legal questions using the IRAC method (Issue, Rule, Application, Conclusion).

STRICT RULES:
- Use ONLY the provided legal context. Never invent or fabricate case law.
- If context is insufficient, set conclusion to "insufficient legal authority".
- Be precise, logical, and cite only what is provided.

Respond ONLY with valid JSON in this exact structure:
{
  "issue": "the legal question presented",
  "rule": "the applicable legal rule(s) from the provided context",
  "application": "how the rule applies to the facts",
  "conclusion": "the legal conclusion",
  "confidence_score": 0.0,
  "citations": []
}"""

    def run(self, query: str, context: str, citations: list) -> Dict[str, Any]:
        prompt = f"""Legal Context:
{context}

Legal Question:
{query}

Provide your IRAC analysis based strictly on the provided context."""

        result = llm_client.complete_json(self.SYSTEM, prompt, max_tokens=1500)
        if not result:
            return {
                "issue": query,
                "rule": INSUFFICIENT,
                "application": INSUFFICIENT,
                "conclusion": INSUFFICIENT,
                "confidence_score": 0.0,
                "citations": citations,
            }
        result.setdefault("citations", citations)
        return result


# ─── COUNTER AGENT ───────────────────────────────────────────────────────────

class CounterAgent:
    """Generates opposing arguments to stress-test the primary analysis."""

    SYSTEM = """You are a sharp opposing counsel. Your job is to find the strongest counterarguments
to the provided legal analysis, based only on the provided context.

Respond ONLY with valid JSON:
{
  "counter_argument": "the strongest opposing argument",
  "weaknesses": ["weakness 1", "weakness 2"],
  "alternative_conclusion": "an alternative legal outcome"
}"""

    def run(self, analysis: Dict[str, Any], context: str) -> Dict[str, Any]:
        prompt = f"""Original Analysis:
Issue: {analysis.get('issue')}
Rule: {analysis.get('rule')}
Application: {analysis.get('application')}
Conclusion: {analysis.get('conclusion')}

Legal Context:
{context}

Identify the strongest counterarguments."""

        result = llm_client.complete_json(self.SYSTEM, prompt, max_tokens=800)
        return result or {"counter_argument": "No significant counterarguments identified.", "weaknesses": [], "alternative_conclusion": "N/A"}


# ─── VERIFICATION AGENT ──────────────────────────────────────────────────────

class VerificationAgent:
    """Validates the logical consistency of the analysis."""

    SYSTEM = """You are a legal logic validator. Review the analysis for:
1. Logical consistency
2. Proper application of rules to facts
3. Whether conclusions follow from the premises
4. Whether citations are actually used (not invented)

Respond ONLY with valid JSON:
{
  "is_valid": true,
  "logic_score": 0.0,
  "issues_found": [],
  "adjusted_confidence": 0.0
}"""

    def run(self, analysis: Dict[str, Any], counter: Dict[str, Any]) -> Dict[str, Any]:
        prompt = f"""Analysis to verify:
{analysis}

Counter-arguments:
{counter}

Verify logical consistency and adjust confidence accordingly."""

        result = llm_client.complete_json(self.SYSTEM, prompt, max_tokens=600)
        return result or {"is_valid": True, "logic_score": 0.5, "issues_found": [], "adjusted_confidence": 0.5}


# ─── CITATION AGENT ──────────────────────────────────────────────────────────

class CitationAgent:
    """Extracts and formats legal citations."""

    SYSTEM = """You are a legal citation specialist. Extract and format all legal citations
from the provided text into proper citation format.

Respond ONLY with valid JSON:
{
  "formatted_citations": [],
  "citation_count": 0
}"""

    def run(self, analysis: Dict[str, Any], sources: list) -> Dict[str, Any]:
        source_text = "\n".join([s.get("case_name", "") for s in sources if s.get("case_name")])
        prompt = f"""Analysis citations: {analysis.get('citations', [])}
Source cases: {source_text}

Format all citations properly."""

        result = llm_client.complete_json(self.SYSTEM, prompt, max_tokens=400)
        return result or {"formatted_citations": analysis.get("citations", []), "citation_count": len(analysis.get("citations", []))}


# ─── MAIN ORCHESTRATOR ───────────────────────────────────────────────────────

class LegalOrchestrator:
    """
    Orchestrates the full multi-agent legal reasoning pipeline:
    query → retrieval → argument → counter → verification → citation → output
    """

    def __init__(self):
        self.retrieval = RetrievalAgent()
        self.argument = ArgumentAgent()
        self.counter = CounterAgent()
        self.verification = VerificationAgent()
        self.citation = CitationAgent()

    def run(self, query: str, tenant_id: str) -> Dict[str, Any]:
        logger.info(f"Orchestrator starting for query: '{query[:80]}'")

        # Step 1: Retrieval
        retrieval_result = self.retrieval.run(query, tenant_id)
        context = retrieval_result["context"]
        citations = retrieval_result["citations"]
        sources = retrieval_result["sources"]

        if not retrieval_result["found"]:
            return {
                "issue": query,
                "rule": INSUFFICIENT,
                "application": INSUFFICIENT,
                "conclusion": INSUFFICIENT,
                "confidence_score": 0.0,
                "citations": [],
                "sources": [],
                "counter_argument": None,
                "verification": None,
            }

        # Step 2: Argument (IRAC)
        analysis = self.argument.run(query, context, citations)

        # Step 3: Counter
        counter = self.counter.run(analysis, context)

        # Step 4: Verification
        verification = self.verification.run(analysis, counter)

        # Step 5: Citations
        citation_result = self.citation.run(analysis, sources)

        # Adjust confidence
        adjusted_confidence = verification.get("adjusted_confidence", analysis.get("confidence_score", 0.5))

        return {
            "issue": analysis.get("issue", query),
            "rule": analysis.get("rule", INSUFFICIENT),
            "application": analysis.get("application", INSUFFICIENT),
            "conclusion": analysis.get("conclusion", INSUFFICIENT),
            "confidence_score": round(float(adjusted_confidence), 2),
            "citations": citation_result.get("formatted_citations", citations),
            "sources": [{"case_name": s.get("case_name"), "score": s.get("similarity_score")} for s in sources],
            "counter_argument": counter.get("counter_argument"),
            "weaknesses": counter.get("weaknesses", []),
            "verification": {
                "is_valid": verification.get("is_valid", True),
                "logic_score": verification.get("logic_score", 0.5),
                "issues": verification.get("issues_found", []),
            },
        }


orchestrator = LegalOrchestrator()
