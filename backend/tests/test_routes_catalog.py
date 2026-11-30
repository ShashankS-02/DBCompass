"""Tests for the public catalog and one-click sample endpoints."""

import pytest
from fastapi.testclient import TestClient

from app.knowledge.loader import get_samples


def test_catalog_lists_every_service_with_stats(client: TestClient) -> None:
    body = client.get("/api/catalog").json()

    assert body["stats"]["services"] == len(body["services"]) == 40
    assert body["stats"]["clouds"] == 3
    assert body["stats"]["prices"] > 0
    names = [service["name"] for service in body["services"]]
    assert "Amazon Aurora PostgreSQL-Compatible" in names
    assert "pricing_ref" not in body["services"][0]


def test_samples_are_listed(client: TestClient) -> None:
    samples = client.get("/api/samples").json()

    assert len(samples) >= 4
    assert len({sample["id"] for sample in samples}) == len(samples)


@pytest.mark.parametrize("sample", get_samples().samples, ids=lambda sample: sample.id)
def test_every_sample_runs_a_valid_assessment(client: TestClient, sample) -> None:
    body = {"mode": "expert", "migrating": sample.migrating, "answers": sample.answers, "priorities": sample.priorities}

    response = client.post("/api/assessments", json=body)

    assert response.status_code == 201, response.text
    assert response.json()["recommendations"], sample.id
